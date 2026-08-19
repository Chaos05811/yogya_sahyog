const { getUser } = require('./usersStore');
const { getFieldWeather } = require('./weather');
const { lookupPlace } = require('./geocode');
const {
  createConversation,
  nextMessageId,
  putMessage,
  touchConversation,
} = require('./convoStore');
const { chat, chatImage } = require('./ysClient');
const { getObjectBytes, moveToConvo } = require('./s3Store');
const { mapLlmMetadata, titleFromIntent } = require('./fusionMap');
const { nowIso } = require('./ids');
const { allow } = require('./rateLimit');
const { devError } = require('./devLog');

async function farmFields(uuid) {
  const user = await getUser(uuid);
  if (!user) {
    throw new Error('Farmer profile was not found. Please sign up again.');
  }
  const fields = {
    question: '',
    town: user.village || undefined,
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
      fields.rain = weather.c_rain;
      fields.state = place.state || undefined;
      fields.district = place.district || undefined;
      fields.town = place.city || user.village || undefined;
    } catch (error) {
      devError('chat', 'farm weather skipped', error);
    }
  }
  if (typeof user.area === 'number') {
    fields.acres = user.area;
  }
  return fields;
}

async function sendChat({ uuid, convoid, question, s3Key, intentHint }) {
  if (!allow(uuid)) {
    const error = new Error('Too many questions. Please wait a minute.');
    error.status = 429;
    throw error;
  }

  let convoId = convoid;
  let titleHint = '';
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

  const fields = await farmFields(uuid);
  fields.question = question || '';

  let ys;
  try {
    if (s3Key) {
      const bytes = await getObjectBytes(s3Key);
      ys = await chatImage(fields, bytes, s3Key.split('/').pop());
    } else {
      ys = await chat(fields);
    }
  } catch (error) {
    error.status = 502;
    error.convoid = convoId;
    if (s3Key) {
      error.s3_key = s3Key;
    }
    throw error;
  }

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

  titleHint = titleFromIntent(metadata.intent, question);
  await touchConversation(uuid, convoId, titleHint);

  return {
    convoid: convoId,
    title: titleHint,
    user_message: userItem,
    llm_message: llmItem,
    answer: llmItem.content,
    metadata,
  };
}

module.exports = { sendChat, farmFields };
