const { GetCommand, PutCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');
const { doc, PLAN_TABLE, mapAwsError } = require('./aws');
const { padId, nowIso } = require('./ids');
const { nextSeq, appendYogyaList } = require('./convoStore');
const { moveToPlan } = require('./s3Store');
const { devError, devLog } = require('./devLog');

async function createPlan({ uuid, convoid, crop, budget, stage, pendingKey }) {
  const seq = await nextSeq(uuid, 'plan_seq');
  const pid = padId('p', seq);
  const img = {};
  if (pendingKey) {
    const dest = await moveToPlan(uuid, pid, pendingKey);
    img['1'] = dest;
  }
  const item = {
    pid,
    convoid: convoid || '',
    crop: crop || '',
    budget: budget || '',
    stage: stage || 'draft',
    img,
    createdat: nowIso(),
    uuid,
  };
  try {
    await doc.send(
      new PutCommand({
        TableName: PLAN_TABLE,
        Item: item,
        ConditionExpression: 'attribute_not_exists(pid)',
      }),
    );
    await appendYogyaList(uuid, 'plan', pid);
    devLog('dynamodb', `createPlan ${pid}`);
    return item;
  } catch (error) {
    devError('dynamodb', 'createPlan failed', error);
    throw mapAwsError(error, 'Could not create plan.');
  }
}

async function getPlan(pid) {
  try {
    const result = await doc.send(
      new GetCommand({
        TableName: PLAN_TABLE,
        Key: { pid },
      }),
    );
    return result.Item || null;
  } catch (error) {
    devError('dynamodb', 'getPlan failed', error);
    throw mapAwsError(error, 'Could not load plan.');
  }
}

async function addPlanImage(uuid, pid, pendingKey) {
  const plan = await getPlan(pid);
  if (!plan) {
    throw new Error('Plan was not found.');
  }
  const dest = await moveToPlan(uuid, pid, pendingKey);
  const img = { ...(plan.img || {}) };
  const nextIndex = String(Object.keys(img).length + 1);
  img[nextIndex] = dest;
  try {
    await doc.send(
      new UpdateCommand({
        TableName: PLAN_TABLE,
        Key: { pid },
        UpdateExpression: 'SET img = :img',
        ExpressionAttributeValues: { ':img': img },
      }),
    );
    return { ...plan, img };
  } catch (error) {
    devError('dynamodb', 'addPlanImage failed', error);
    throw mapAwsError(error, 'Could not save plan photo.');
  }
}

module.exports = { createPlan, getPlan, addPlanImage };
