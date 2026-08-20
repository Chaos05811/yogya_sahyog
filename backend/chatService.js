const {
  createConversation,
  nextMessageId,
  putMessage,
  touchConversation,
  listMessages,
} = require('./convoStore');
const { chat, chatStream } = require('./ysClient');
const { getObjectBytes, moveToConvo } = require('./s3Store');
const { mapLlmMetadata, titleFromIntent } = require('./fusionMap');
const { nowIso } = require('./ids');
const { allow } = require('./rateLimit');
const { farmFields } = require('./farmContext');
const { devError } = require('./devLog');

const HISTORY_LIMIT = 8;

function mapHistoryRole(role) {
  if (role === 'llm' || role === 'assistant') {
    return 'assistant';
  }
  return 'user';
}

/**
 * Prior turns only (exclude the user message just persisted for this request).
 */
async function recentConversationHistory(convoId, excludeMessageId) {
  if (!convoId) {
    return [];
  }
  try {
    const items = await listMessages(convoId);
    const history = [];
    for (const item of items) {
      if (excludeMessageId && item.message_id === excludeMessageId) {
        continue;
      }
      const content = typeof item.content === 'string' ? item.content.trim() : '';
      if (!content) {
        continue;
      }
      history.push({
        role: mapHistoryRole(item.role),
        content: content.slice(0, 1200),
      });
    }
    return history.slice(-HISTORY_LIMIT);
  } catch (error) {
    devError('chat', 'history load failed', error);
    return [];
  }
}

async function llmPayload(uuid, question, s3Key, { conversationHistory, conversationId } = {}) {
  const fields = await farmFields(uuid);
  fields.question = question || '';
  if (conversationId) {
    fields.conversation_id = conversationId;
  }
  if (Array.isArray(conversationHistory) && conversationHistory.length) {
    fields.conversation_history = conversationHistory;
  }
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
  const conversationHistory = await recentConversationHistory(
    persisted.convoId,
    persisted.userItem.message_id,
  );
  const payload = await llmPayload(uuid, question, persisted.s3Key, {
    conversationHistory,
    conversationId: persisted.convoId,
  });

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
    const conversationHistory = await recentConversationHistory(
      persisted.convoId,
      persisted.userItem.message_id,
    );
    const payload = await llmPayload(uuid, question, persisted.s3Key, {
      conversationHistory,
      conversationId: persisted.convoId,
    });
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
    // Prefer streamed farmer text; never persist a raw fusion JSON blob as the chat answer.
    const streamed = (answer || '').trim();
    const chosen = (ys.answer || streamed || '').trim();
    if (
      streamed &&
      (!chosen || chosen.startsWith('{') || chosen.startsWith('[') || chosen.includes('"fusion_id"'))
    ) {
      ys.answer = streamed;
    } else if (chosen.startsWith('{') || chosen.startsWith('[') || chosen.includes('"fusion_id"')) {
      const canned = ys.fusion?.canned_reply || ys.canned_reply;
      ys.answer =
        typeof canned === 'string' && canned.trim() && !canned.trim().startsWith('{')
          ? canned.trim()
          : 'Welcome. I can help with crops, fertilizer, plant disease, farm weather, and government farm schemes. What would you like help with today?';
    } else {
      ys.answer = chosen;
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
