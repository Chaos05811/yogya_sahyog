const { GetCommand, PutCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');
const { doc, PLAN_TABLE, mapAwsError } = require('./aws');
const { padId, nowIso } = require('./ids');
const { nextSeq, appendYogyaList } = require('./convoStore');
const { getUser } = require('./usersStore');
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

function toFarmPlan(item) {
  if (!item) {
    return null;
  }
  const completed = item.status === 'completed' || item.stage === 'completed';
  return {
    id: item.pid,
    title: item.title || (item.crop ? `${item.crop} plan` : 'Crop plan'),
    cropName: item.crop || '',
    description: item.description || '',
    status: completed ? 'completed' : 'ongoing',
    createdAt: item.createdat || item.createdAt || new Date().toISOString(),
    season: item.season || '',
    pid: item.pid,
    uuid: item.uuid,
  };
}

async function listPlans(uuid) {
  const user = await getUser(uuid);
  if (!user) {
    const error = new Error('Farmer profile was not found. Please sign up again.');
    error.status = 404;
    throw error;
  }
  const ids = Array.isArray(user.plan) ? user.plan : [];
  const unique = [...new Set(ids.filter(Boolean))];
  const plans = [];
  for (const pid of unique) {
    const item = await getPlan(pid);
    if (item && (!item.uuid || item.uuid === uuid)) {
      plans.push(toFarmPlan(item));
    }
  }
  plans.sort((a, b) => {
    if (a.status === 'ongoing' && b.status !== 'ongoing') {
      return -1;
    }
    if (b.status === 'ongoing' && a.status !== 'ongoing') {
      return 1;
    }
    return String(b.createdAt).localeCompare(String(a.createdAt));
  });
  return plans;
}

module.exports = { createPlan, getPlan, addPlanImage, listPlans, toFarmPlan };
