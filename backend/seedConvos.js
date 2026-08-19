const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const { PutCommand, GetCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');
const { doc, CONVO_TABLE, MESSAGES_TABLE, TABLE, PK, ensureAppTables } = require('./aws');
const { appendYogyaList } = require('./convoStore');
const { padId } = require('./ids');
const { devError, devLog } = require('./devLog');

const SEED_UUID = '85c9fc35-8adb-416d-bffa-9bb58263702f';

const SEED = [
  {
    convoid: 'c_0000000000000001',
    title: 'Suitable crop for 2 acres',
    updatedOffsetMs: 0,
    messages: [
      { role: 'user', content: 'Which crop is suitable for my 2-acre farm?' },
      {
        role: 'llm',
        content:
          'For a 2-acre farm in Ahmedabad, the best crop depends on your soil, season, weather and budget.\n\nShare a few details and I’ll suggest the most suitable options and a practical crop plan for you.',
        metadata: { intent: 'best_crop', response_type: 'best_crop', model: 'seed', models_called: [], sources: [] },
      },
    ],
  },
  {
    convoid: 'c_0000000000000002',
    title: 'Fertilizer for rice',
    updatedOffsetMs: 86400000,
    messages: [
      { role: 'user', content: 'Which fertilizer should I use for my rice crop?' },
      {
        role: 'llm',
        content:
          'For rice during vegetative growth, balanced nitrogen is key. Apply urea in split doses along with zinc sulphate if soil test shows deficiency.',
        metadata: { intent: 'advisory', response_type: 'advisory', model: 'seed', models_called: [], sources: [] },
      },
    ],
  },
  {
    convoid: 'c_0000000000000003',
    title: 'Rain and irrigation',
    updatedOffsetMs: 86400000 * 3,
    messages: [
      { role: 'user', content: 'Will it rain tomorrow? Should I irrigate?' },
      {
        role: 'llm',
        content:
          'Delay irrigation if heavy rainfall is expected tomorrow in your district. Check local forecast before opening canal gates.',
        metadata: { intent: 'knowledge', response_type: 'knowledge', model: 'seed', models_called: [], sources: [] },
      },
    ],
  },
  {
    convoid: 'c_0000000000000004',
    title: 'Government farming schemes',
    updatedOffsetMs: 86400000 * 5,
    messages: [
      { role: 'user', content: 'Which government farming schemes are available for me?' },
      {
        role: 'llm',
        content:
          'These schemes may be available in Gujarat for subsidy: PM-KISAN, Subsidized Drip Irrigation Scheme, and Soil Health Card subsidies.',
        metadata: { intent: 'knowledge', response_type: 'knowledge', model: 'seed', models_called: [], sources: [] },
      },
    ],
  },
];

async function seedDummyConvos() {
  try {
    await ensureAppTables();
    await seedDummyConvosInner();
  } catch (error) {
    if (error.name === 'AccessDeniedException') {
      devError('seed', 'IAM missing CreateTable or item access on convo/plan/messages for user arya', error);
      return;
    }
    throw error;
  }
}

async function seedDummyConvosInner() {
  const user = await doc.send(
    new GetCommand({
      TableName: TABLE,
      Key: { [PK]: SEED_UUID },
    }),
  );
  if (!user.Item) {
    devLog('seed', `skip seed, no yogya user ${SEED_UUID}`);
    return;
  }
  if (Array.isArray(user.Item.conversation) && user.Item.conversation.length > 0) {
    devLog('seed', 'conversation list already present');
    return;
  }

  for (const convo of SEED) {
    const updated = new Date(Date.now() - convo.updatedOffsetMs).toISOString();
    const created = updated;
    try {
      await doc.send(
        new PutCommand({
          TableName: CONVO_TABLE,
          Item: {
            uuid: SEED_UUID,
            convoid: convo.convoid,
            createdat: created,
            updatedat: updated,
            title: convo.title,
            message_seq: convo.messages.length,
          },
          ConditionExpression: 'attribute_not_exists(convoid)',
        }),
      );
    } catch (error) {
      if (error.name !== 'ConditionalCheckFailedException') {
        throw error;
      }
    }

    let n = 0;
    for (const msg of convo.messages) {
      n += 1;
        const message_id = padId('m', n);
      const item = {
        conversation_id: convo.convoid,
        message_id,
        role: msg.role,
        content: msg.content,
        created_at: created,
      };
      if (msg.metadata) {
        item.metadata = msg.metadata;
      }
      try {
        await doc.send(
          new PutCommand({
            TableName: MESSAGES_TABLE,
            Item: item,
            ConditionExpression: 'attribute_not_exists(message_id)',
          }),
        );
      } catch (error) {
        if (error.name !== 'ConditionalCheckFailedException') {
          throw error;
        }
      }
    }

    await appendYogyaList(SEED_UUID, 'conversation', convo.convoid);
  }

  await doc.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: { [PK]: SEED_UUID },
      UpdateExpression: 'SET convo_seq = :n',
      ConditionExpression: 'attribute_not_exists(convo_seq) OR convo_seq < :n',
      ExpressionAttributeValues: { ':n': SEED.length },
    }),
  ).catch(() => undefined);

  devLog('seed', `seeded ${SEED.length} convos for ${SEED_UUID}`);
}

async function run() {
  try {
    await ensureAppTables();
    await seedDummyConvosInner();
  } catch (error) {
    devError('seed', 'seedDummyConvos failed', error);
    throw error;
  }
}

if (require.main === module) {
  run().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { seedDummyConvos, SEED_UUID };
