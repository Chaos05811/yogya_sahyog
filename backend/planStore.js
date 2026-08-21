const { GetCommand, PutCommand, UpdateCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
const { doc, PLAN_TABLE, mapAwsError } = require('./aws');
const { padId, nowIso } = require('./ids');
const { nextSeq, appendYogyaList, removeYogyaListItem } = require('./convoStore');
const { getUser } = require('./usersStore');
const { moveToPlan } = require('./s3Store');
const { devError, devLog } = require('./devLog');

async function createPlan({
  uuid,
  convoid,
  crop,
  budget,
  stage,
  pendingKey,
  title,
  description,
  season,
  status,
  acres,
  location,
  weather,
  advisory,
  best_crop: bestCrop,
  budget_estimate: budgetEstimate,
  cnn_health: cnnHealth,
  warnings,
  stage_progress: stageProgress,
}) {
  const shortUuid = uuid ? `${uuid.slice(0, 8)}…` : '(empty)';
  console.log(
    `[plans] createPlan start uuid=${shortUuid} convoid=${convoid || '(none)'} crop=${crop || '(none)'} pendingKey=${pendingKey ? 'yes' : 'no'}`,
  );

  const user = await getUser(uuid);
  if (!user) {
    console.error(
      `[plans] createPlan abort: farmer row missing uuid=${uuid} table lookup returned null`,
    );
    const missing = new Error('Farmer profile was not found. Please sign up again.');
    missing.status = 404;
    throw missing;
  }
  console.log(
    `[plans] createPlan farmer ok uuid=${shortUuid} plan_seq=${user.plan_seq ?? '(unset)'} plan_list=${Array.isArray(user.plan) ? user.plan.length : 0}`,
  );

  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const seq = await nextSeq(uuid, 'plan_seq');
    const pid = padId('p', seq);
    console.log(`[plans] createPlan attempt=${attempt + 1}/3 seq=${seq} pid=${pid}`);
    const img = {};
    if (pendingKey) {
      const dest = await moveToPlan(uuid, pid, pendingKey);
      img['1'] = dest;
      console.log(`[plans] createPlan moved pending image -> ${dest}`);
    }
    const item = {
      pid,
      convoid: convoid || '',
      crop: crop || '',
      budget: budget || '',
      stage: stage || (status === 'completed' ? 'completed' : 'draft'),
      status: status === 'completed' ? 'completed' : 'ongoing',
      title: title || (crop ? `${crop} plan` : 'Crop plan'),
      description: description || '',
      season: season || '',
      acres: acres ?? '',
      img,
      createdat: nowIso(),
      uuid,
    };
    if (location) {
      item.location = location;
    }
    if (weather) {
      item.weather = weather;
    }
    if (advisory) {
      item.advisory = advisory;
    }
    if (bestCrop) {
      item.best_crop = bestCrop;
    }
    if (budgetEstimate) {
      item.budget_estimate = budgetEstimate;
    }
    if (cnnHealth) {
      item.cnn_health = cnnHealth;
    }
    if (Array.isArray(warnings) && warnings.length) {
      item.warnings = warnings;
    }
    if (stageProgress) {
      item.stage_progress = stageProgress;
    }
    try {
      await doc.send(
        new PutCommand({
          TableName: PLAN_TABLE,
          Item: item,
          ConditionExpression: 'attribute_not_exists(pid)',
        }),
      );
      await appendYogyaList(uuid, 'plan', pid);
      console.log(`[plans] createPlan ok pid=${pid} title=${item.title}`);
      return item;
    } catch (error) {
      lastError = error;
      if (error.name === 'ConditionalCheckFailedException' && attempt < 2) {
        console.warn(
          `[plans] createPlan pid collision pid=${pid} (attribute_not_exists failed) — retrying`,
        );
        continue;
      }
      console.error(
        `[plans] createPlan put failed attempt=${attempt + 1} pid=${pid} name=${error.name || error.Code || '?'} msg=${error.message || error}`,
      );
      devError('dynamodb', 'createPlan failed', error);
      throw mapAwsError(error, 'Could not create plan.');
    }
  }
  console.error(`[plans] createPlan exhausted retries uuid=${uuid}`);
  throw mapAwsError(lastError, 'Could not create plan.');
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

async function addPlanImage(uuid, pid, pendingKey, stage) {
  const plan = await getPlan(pid);
  if (!plan) {
    throw new Error('Plan was not found.');
  }
  const dest = await moveToPlan(uuid, pid, pendingKey);
  const img = { ...(plan.img || {}) };
  const stageKey =
    typeof stage === 'string' && stage.trim()
      ? stage.trim().toLowerCase().replace(/\s+/g, '-')
      : '';
  const nextKey = stageKey || String(Object.keys(img).length + 1);
  img[nextKey] = dest;
  try {
    await doc.send(
      new UpdateCommand({
        TableName: PLAN_TABLE,
        Key: { pid },
        UpdateExpression: 'SET #img = :img',
        ExpressionAttributeNames: { '#img': 'img' },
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
  const progress = item.stage_progress || null;
  const photoStages = Array.isArray(progress?.photo_stages)
    ? progress.photo_stages
    : ['sowing', 'fertilizer', 'irrigation', 'weeding', 'pesticides'];
  return {
    id: item.pid,
    title: item.title || (item.crop ? `${item.crop} plan` : 'Crop plan'),
    cropName: item.crop || '',
    description: item.description || '',
    status: completed ? 'completed' : 'ongoing',
    createdAt: item.createdat || item.createdAt || new Date().toISOString(),
    season: item.season || '',
    budget: item.budget || '',
    acres: item.acres ?? null,
    location: item.location || null,
    weather: item.weather || null,
    advisory: item.advisory || null,
    best_crop: item.best_crop || null,
    budget_estimate: item.budget_estimate || null,
    cnn_health: item.cnn_health || null,
    warnings: item.warnings || null,
    stage_progress: progress,
    photo_stages: photoStages,
    img: item.img && typeof item.img === 'object' ? item.img : {},
    convoid: item.convoid || '',
    pid: item.pid,
    uuid: item.uuid,
  };
}

async function updatePlan(uuid, pid, patch = {}) {
  const plan = await getPlan(pid);
  if (!plan || (plan.uuid && plan.uuid !== uuid)) {
    const error = new Error('Plan was not found.');
    error.status = 404;
    throw error;
  }
  const setParts = [];
  const values = {};
  const nameMap = {};
  // Always alias attribute names — DynamoDB reserves words like `status`, `name`, `size`, `year`.
  // Nested fields inside document values (e.g. stage_progress.milestones[].status) are NOT
  // parsed as UpdateExpression tokens when the whole attribute is replaced as one value.
  const allowed = {
    title: 'title',
    description: 'description',
    crop: 'crop',
    budget: 'budget',
    season: 'season',
    status: 'status',
    stage: 'stage',
    stage_progress: 'stage_progress',
    notes: 'notes',
  };
  Object.entries(allowed).forEach(([key, attr]) => {
    if (patch[key] !== undefined) {
      // Unique placeholder per attr avoids collisions if keys ever overlap.
      const nameKey = `#p_${attr.replace(/[^a-z0-9_]/gi, '_')}`;
      const valueKey = `:p_${attr.replace(/[^a-z0-9_]/gi, '_')}`;
      nameMap[nameKey] = attr;
      values[valueKey] = patch[key];
      setParts.push(`${nameKey} = ${valueKey}`);
    }
  });
  if (!setParts.length) {
    return plan;
  }
  try {
    const params = {
      TableName: PLAN_TABLE,
      Key: { pid },
      UpdateExpression: `SET ${setParts.join(', ')}`,
      ExpressionAttributeNames: nameMap,
      ExpressionAttributeValues: values,
    };
    await doc.send(new UpdateCommand(params));
    const merged = { ...plan };
    Object.entries(nameMap).forEach(([nameKey, attr]) => {
      const valueKey = nameKey.replace(/^#/, ':');
      if (values[valueKey] !== undefined) {
        merged[attr] = values[valueKey];
      }
    });
    return merged;
  } catch (error) {
    devError('dynamodb', 'updatePlan failed', error);
    throw mapAwsError(error, 'Could not update plan.');
  }
}

async function deletePlan(uuid, pid) {
  const plan = await getPlan(pid);
  if (!plan || (plan.uuid && plan.uuid !== uuid)) {
    const error = new Error('Plan was not found.');
    error.status = 404;
    throw error;
  }
  try {
    await doc.send(
      new DeleteCommand({
        TableName: PLAN_TABLE,
        Key: { pid },
      }),
    );
    await removeYogyaListItem(uuid, 'plan', pid);
    devLog('dynamodb', `deletePlan ${pid}`);
    return { ok: true, pid };
  } catch (error) {
    if (error.status === 404) {
      throw error;
    }
    devError('dynamodb', 'deletePlan failed', error);
    throw mapAwsError(error, 'Could not delete plan.');
  }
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

async function upsertSeedPlan(uuid, seed) {
  const pid =
    seed.pid ||
    `p_seed_${String(uuid).replace(/-/g, '').slice(0, 8)}_${String(seed.crop || 'crop')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
      .slice(0, 16)}`;
  const item = {
    pid,
    convoid: seed.convoid || '',
    crop: seed.crop || '',
    budget: seed.budget || '',
    stage: seed.stage || (seed.status === 'completed' ? 'completed' : 'draft'),
    status: seed.status === 'completed' ? 'completed' : 'ongoing',
    title: seed.title || (seed.crop ? `${seed.crop} plan` : 'Crop plan'),
    description: seed.description || '',
    season: seed.season || '',
    acres: seed.acres ?? '',
    img: seed.img || {},
    createdat: seed.createdat || nowIso(),
    uuid,
  };
  for (const key of [
    'location',
    'weather',
    'advisory',
    'best_crop',
    'budget_estimate',
    'cnn_health',
    'warnings',
    'stage_progress',
  ]) {
    if (seed[key] != null) {
      item[key] = seed[key];
    }
  }
  try {
    await doc.send(
      new PutCommand({
        TableName: PLAN_TABLE,
        Item: item,
      }),
    );
    const user = await getUser(uuid);
    const linked = Array.isArray(user?.plan) ? user.plan : [];
    if (!linked.includes(pid)) {
      await appendYogyaList(uuid, 'plan', pid);
    }
    devLog('dynamodb', `upsertSeedPlan ${pid}`);
    return item;
  } catch (error) {
    devError('dynamodb', 'upsertSeedPlan failed', error);
    throw mapAwsError(error, 'Could not seed plan.');
  }
}

module.exports = {
  createPlan,
  getPlan,
  addPlanImage,
  listPlans,
  toFarmPlan,
  upsertSeedPlan,
  updatePlan,
  deletePlan,
};
