const { getUser } = require('./usersStore');
const { getFieldWeather } = require('./weather');
const { lookupPlace } = require('./geocode');
const {
  createConversation,
  nextMessageId,
  putMessage,
  touchConversation,
} = require('./convoStore');
const { chat, chatStream } = require('./ysClient');
const { getObjectBytes, moveToConvo } = require('./s3Store');
const { mapLlmMetadata, titleFromIntent } = require('./fusionMap');
const { nowIso } = require('./ids');
const { allow } = require('./rateLimit');
const { devError } = require('./devLog');

function currentSeason(date = new Date()) {
  const month = date.getMonth() + 1;
  if (month >= 6 && month <= 9) {
    return 'Kharif';
  }
  if (month >= 10 || month <= 3) {
    return 'Rabi';
  }
  return 'Zaid';
}

function rainMm(weather) {
  const hourly = weather?.hourly?.precipitation;
  if (Array.isArray(hourly) && hourly.length) {
    const today = hourly.slice(0, 24).reduce((sum, value) => sum + Number(value || 0), 0);
    if (Number.isFinite(today)) {
      return Math.round(today * 10) / 10;
    }
  }
  const fallback = Number(weather?.c_precipitation);
  return Number.isFinite(fallback) ? fallback : undefined;
}

async function farmFields(uuid) {
  const user = await getUser(uuid);
  if (!user) {
    throw new Error('Farmer profile was not found. Please sign up again.');
  }
  const fields = {
    question: '',
    town: user.village || undefined,
    acres: typeof user.area === 'number' ? user.area : undefined,
    crop: user.crop || undefined,
    season: currentSeason(),
    year: new Date().getFullYear(),
  };
  const lat = user.latitude ?? user.coordinate?.latitude;
  const lon = user.longitude ?? user.coordinate?.longitude;
  if (Number.isFinite(lat) && Number.isFinite(lon)) {
    try {
      const [weather, place] = await Promise.all([
        getFieldWeather(lat, lon),
        lookupPlace(lat, lon),
      ]);
      fields.temp = weather.c_temp;
      fields.humidity = weather.c_humidity;
      fields.rain = rainMm(weather);
      fields.state = place.state || undefined;
      fields.district = place.district || undefined;
      fields.town = place.city || user.village || undefined;
    } catch (error) {
      devError('chat', 'farm weather skipped', error);
    }
  }
  return fields;
}

async function llmPayload(uuid, question, s3Key) {
  const fields = await farmFields(uuid);
  fields.question = question || '';
  if (s3Key) {
    const bytes = await getObjectBytes(s3Key);
    fields.image_base64 = Buffer.from(bytes).toString('base64');
    fields.image_name = s3Key.split('/').pop() || 'leaf.jpg';
  }
  return fields;
}

async function persistUserTurn({ uuid, convoid, question, s3Key }) {
  const existing = typeof convoid === 'string' && convoid && !convoid.startsWith('draft-')
    ? convoid
    : '';
  let convoId = existing;
  if (!convoId) {
    const created = await createConversation(uuid, 'New conversation');
    convoId = created.convoid;
  }
  if (s3Key) {
    s3Key = await moveToConvo(uuid, convoId, s3Key);
  }
  const userMessageId = await nextMessageId(uuid, convoId);
  const userItem = {
    conversation_id: convoId,
    message_id: userMessageId,
    role: 'user',
    content: question || '',
    created_at: nowIso(),
  };
  if (s3Key) {
    userItem.s3_key = s3Key;
  }
  await putMessage(userItem);
  return { convoId, s3Key, userItem };
}

async function persistLlmTurn({ uuid, convoId, question, ys, intentHint }) {
  const metadata = mapLlmMetadata(ys);
  if (intentHint && !metadata.intent) {
    metadata.intent = intentHint;
  }
  const llmMessageId = await nextMessageId(uuid, convoId);
  const llmItem = {
    conversation_id: convoId,
    message_id: llmMessageId,
    role: 'llm',
    content: ys.answer || '',
    metadata,
    created_at: nowIso(),
  };
  await putMessage(llmItem);
  const titleHint = titleFromIntent(metadata.intent, question);
  await touchConversation(uuid, convoId, titleHint);
  return { llmItem, metadata, titleHint };
}

async function sendChat({ uuid, convoid, question, s3Key, intentHint }) {
  if (!allow(uuid)) {
    const error = new Error('Too many questions. Please wait a minute.');
    error.status = 429;
    throw error;
  }

  const persisted = await persistUserTurn({ uuid, convoid, question, s3Key });
  const payload = await llmPayload(uuid, question, persisted.s3Key);

  let ys;
  try {
    ys = await chat(payload);
  } catch (error) {
    error.status = 502;
    error.convoid = persisted.convoId;
    if (persisted.s3Key) {
      error.s3_key = persisted.s3Key;
    }
    throw error;
  }

  const saved = await persistLlmTurn({
    uuid,
    convoId: persisted.convoId,
    question,
    ys,
    intentHint,
  });

  return {
    convoid: persisted.convoId,
    title: saved.titleHint,
    user_message: persisted.userItem,
    llm_message: saved.llmItem,
    answer: saved.llmItem.content,
    metadata: saved.metadata,
  };
}

function writeSse(res, event, data) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  if (typeof res.flush === 'function') {
    res.flush();
  }
}

async function sendChatStream(res, { uuid, convoid, question, s3Key, intentHint }) {
  if (!allow(uuid)) {
    const error = new Error('Too many questions. Please wait a minute.');
    error.status = 429;
    throw error;
  }

  const persisted = await persistUserTurn({ uuid, convoid, question, s3Key });
  writeSse(res, 'start', {
    convoid: persisted.convoId,
    title: 'New conversation',
    user_message: persisted.userItem,
  });

  let ys;
  try {
    const payload = await llmPayload(uuid, question, persisted.s3Key);
    writeSse(res, 'status', { stage: 'calling_llm' });
    let answer = '';
    for await (const item of chatStream(payload)) {
      if (item.event === 'token' && item.data?.text) {
        answer += item.data.text;
        writeSse(res, 'token', { text: item.data.text });
      } else if (item.event === 'done') {
        ys = item.data;
      } else if (item.event === 'error') {
        throw new Error(item.data?.error || 'YS chat-stream failed');
      } else if (item.event === 'status') {
        writeSse(res, 'status', item.data || {});
      }
    }
    if (!ys) {
      ys = { answer };
    } else if (!ys.answer) {
      ys.answer = answer;
    }
  } catch (error) {
    error.status = 502;
    error.convoid = persisted.convoId;
    if (persisted.s3Key) {
      error.s3_key = persisted.s3Key;
    }
    writeSse(res, 'error', {
      error: error.message || 'Could not send message.',
      convoid: persisted.convoId,
      ...(persisted.s3Key ? { s3_key: persisted.s3Key } : {}),
    });
    return;
  }

  const saved = await persistLlmTurn({
    uuid,
    convoId: persisted.convoId,
    question,
    ys,
    intentHint,
  });

  writeSse(res, 'done', {
    convoid: persisted.convoId,
    title: saved.titleHint,
    user_message: persisted.userItem,
    llm_message: saved.llmItem,
    answer: saved.llmItem.content,
    metadata: saved.metadata,
  });
}

module.exports = { sendChat, sendChatStream, farmFields };
