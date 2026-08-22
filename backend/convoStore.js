const { DeleteCommand, GetCommand, PutCommand, QueryCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');
const { doc, TABLE, PK, CONVO_TABLE, MESSAGES_TABLE, mapAwsError } = require('./aws');
const { padId, nowIso } = require('./ids');
const { devError, devLog } = require('./devLog');

async function nextSeq(uuid, attr) {
  const shortUuid = uuid ? `${uuid.slice(0, 8)}…` : '(empty)';
  try {
    const result = await doc.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: { [PK]: uuid },
        UpdateExpression: 'ADD #seq :one',
        ExpressionAttributeNames: { '#seq': attr, '#pk': PK },
        ExpressionAttributeValues: { ':one': 1 },
        ConditionExpression: 'attribute_exists(#pk)',
        ReturnValues: 'UPDATED_NEW',
      }),
    );
    const value = Number(result.Attributes?.[attr] || 1);
    devLog('dynamodb', `nextSeq ok attr=${attr} uuid=${shortUuid} value=${value}`);
    return value;
  } catch (error) {
    if (error.name === 'ConditionalCheckFailedException') {
      devError(
        'dynamodb',
        `nextSeq missing farmer row table=${TABLE} attr=${attr} uuid=${uuid} (attribute_exists failed)`,
        error,
      );
      const missing = new Error('Farmer profile was not found. Please sign up again.');
      missing.status = 404;
      missing.cause = error;
      throw missing;
    }
    devError('dynamodb', `nextSeq failed attr=${attr} uuid=${uuid}`, error);
    throw mapAwsError(error, 'Could not allocate id.');
  }
}

async function removeYogyaListItem(uuid, listAttr, id) {
  try {
    const current = await doc.send(
      new GetCommand({
        TableName: TABLE,
        Key: { [PK]: uuid },
        ProjectionExpression: '#list',
        ExpressionAttributeNames: { '#list': listAttr },
      }),
    );
    const list = Array.isArray(current.Item?.[listAttr]) ? current.Item[listAttr] : [];
    const next = list.filter((value) => value !== id);
    await doc.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: { [PK]: uuid },
        UpdateExpression: 'SET #list = :next',
        ExpressionAttributeNames: { '#list': listAttr, '#pk': PK },
        ExpressionAttributeValues: { ':next': next },
        ConditionExpression: 'attribute_exists(#pk)',
      }),
    );
  } catch (error) {
    devError('dynamodb', `remove ${listAttr} failed`, error);
    throw mapAwsError(error, 'Could not update farmer lists.');
  }
}

async function appendYogyaList(uuid, listAttr, id) {
  try {
    await doc.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: { [PK]: uuid },
        UpdateExpression:
          'SET #list = list_append(if_not_exists(#list, :empty), :id)',
        ExpressionAttributeNames: { '#list': listAttr, '#pk': PK },
        ExpressionAttributeValues: {
          ':empty': [],
          ':id': [id],
        },
        ConditionExpression: 'attribute_exists(#pk)',
      }),
    );
  } catch (error) {
    devError('dynamodb', `append ${listAttr} failed`, error);
    throw mapAwsError(error, 'Could not update farmer lists.');
  }
}

async function createConversation(uuid, title) {
  const seq = await nextSeq(uuid, 'convo_seq');
  const convoid = padId('c', seq);
  const now = nowIso();
  const item = {
    uuid,
    convoid,
    createdat: now,
    updatedat: now,
    title: title || 'New conversation',
    message_seq: 0,
  };
  try {
    await doc.send(
      new PutCommand({
        TableName: CONVO_TABLE,
        Item: item,
        ConditionExpression: 'attribute_not_exists(convoid)',
      }),
    );
    await appendYogyaList(uuid, 'conversation', convoid);
    devLog('dynamodb', `createConversation ${convoid}`);
    return item;
  } catch (error) {
    if (error.name === 'ConditionalCheckFailedException') {
      return item;
    }
    devError('dynamodb', 'createConversation failed', error);
    throw mapAwsError(error, 'Could not create conversation.');
  }
}

async function listConversations(uuid) {
  try {
    const result = await doc.send(
      new QueryCommand({
        TableName: CONVO_TABLE,
        KeyConditionExpression: '#u = :uuid',
        ExpressionAttributeNames: { '#u': 'uuid' },
        ExpressionAttributeValues: { ':uuid': uuid },
      }),
    );
    const items = result.Items || [];
    items.sort((a, b) => String(b.updatedat || '').localeCompare(String(a.updatedat || '')));
    return items;
  } catch (error) {
    devError('dynamodb', 'listConversations failed', error);
    throw mapAwsError(error, 'Could not load conversations.');
  }
}

async function getConversation(uuid, convoid) {
  try {
    const result = await doc.send(
      new GetCommand({
        TableName: CONVO_TABLE,
        Key: { uuid, convoid },
      }),
    );
    return result.Item || null;
  } catch (error) {
    devError('dynamodb', 'getConversation failed', error);
    throw mapAwsError(error, 'Could not load conversation.');
  }
}

async function touchConversation(uuid, convoid, title) {
  const names = { '#updated': 'updatedat' };
  const values = { ':now': nowIso() };
  let expr = 'SET #updated = :now';
  if (title) {
    names['#title'] = 'title';
    values[':title'] = title;
    expr += ', #title = :title';
  }
  try {
    await doc.send(
      new UpdateCommand({
        TableName: CONVO_TABLE,
        Key: { uuid, convoid },
        UpdateExpression: expr,
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
      }),
    );
  } catch (error) {
    devError('dynamodb', 'touchConversation failed', error);
  }
}

async function nextMessageId(uuid, convoid) {
  try {
    const result = await doc.send(
      new UpdateCommand({
        TableName: CONVO_TABLE,
        Key: { uuid, convoid },
        UpdateExpression: 'ADD message_seq :one',
        ExpressionAttributeValues: { ':one': 1 },
        ReturnValues: 'UPDATED_NEW',
      }),
    );
    return padId('m', result.Attributes?.message_seq || 1);
  } catch (error) {
    devError('dynamodb', 'nextMessageId failed', error);
    throw mapAwsError(error, 'Could not allocate message id.');
  }
}

async function putMessage(item) {
  try {
    await doc.send(
      new PutCommand({
        TableName: MESSAGES_TABLE,
        Item: item,
        ConditionExpression: 'attribute_not_exists(message_id)',
      }),
    );
    devLog('dynamodb', `putMessage ${item.message_id}`);
    return item;
  } catch (error) {
    if (error.name === 'ConditionalCheckFailedException') {
      return item;
    }
    devError('dynamodb', 'putMessage failed', error);
    throw mapAwsError(error, 'Could not save message.');
  }
}

async function deleteAllMessages(conversation_id) {
  let startKey;
  do {
    const query = {
      TableName: MESSAGES_TABLE,
      KeyConditionExpression: 'conversation_id = :cid',
      ExpressionAttributeValues: { ':cid': conversation_id },
      ProjectionExpression: 'conversation_id, message_id',
    };
    if (startKey) {
      query.ExclusiveStartKey = startKey;
    }
    const result = await doc.send(new QueryCommand(query));
    for (const item of result.Items || []) {
      await doc.send(
        new DeleteCommand({
          TableName: MESSAGES_TABLE,
          Key: {
            conversation_id: item.conversation_id,
            message_id: item.message_id,
          },
        }),
      );
    }
    startKey = result.LastEvaluatedKey;
  } while (startKey);
}

async function deleteConversation(uuid, convoid) {
  const convo = await getConversation(uuid, convoid);
  if (!convo) {
    const error = new Error('Conversation was not found.');
    error.status = 404;
    throw error;
  }
  try {
    await deleteAllMessages(convoid);
    await doc.send(
      new DeleteCommand({
        TableName: CONVO_TABLE,
        Key: { uuid, convoid },
      }),
    );
    await removeYogyaListItem(uuid, 'conversation', convoid);
    devLog('dynamodb', `deleteConversation ${convoid}`);
  } catch (error) {
    if (error.status === 404) {
      throw error;
    }
    devError('dynamodb', 'deleteConversation failed', error);
    throw mapAwsError(error, 'Could not delete conversation.');
  }
}

async function listMessages(conversation_id) {
  try {
    const items = [];
    let startKey;
    do {
      const query = {
        TableName: MESSAGES_TABLE,
        KeyConditionExpression: 'conversation_id = :cid',
        ExpressionAttributeValues: { ':cid': conversation_id },
      };
      if (startKey) {
        query.ExclusiveStartKey = startKey;
      }
      const result = await doc.send(new QueryCommand(query));
      items.push(...(result.Items || []));
      startKey = result.LastEvaluatedKey;
    } while (startKey);
    // Chronological order: uploaded photos and replies follow created_at.
    items.sort((a, b) => {
      const ta = Date.parse(a.created_at) || 0;
      const tb = Date.parse(b.created_at) || 0;
      if (ta !== tb) {
        return ta - tb;
      }
      return String(a.message_id || '').localeCompare(String(b.message_id || ''));
    });
    return items;
  } catch (error) {
    devError('dynamodb', 'listMessages failed', error);
    throw mapAwsError(error, 'Could not load messages.');
  }
}

module.exports = {
  nextSeq,
  appendYogyaList,
  removeYogyaListItem,
  createConversation,
  deleteConversation,
  listConversations,
  getConversation,
  touchConversation,
  nextMessageId,
  putMessage,
  listMessages,
};
