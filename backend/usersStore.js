const crypto = require('crypto');
const {
  GetCommand,
  PutCommand,
  ScanCommand,
  UpdateCommand,
} = require('@aws-sdk/lib-dynamodb');
const { doc, TABLE, PK, REGION, mapAwsError, pingTables } = require('./aws');
const { devError, devLog } = require('./devLog');

async function pingDynamo() {
  return pingTables();
}

function shapeUser(item) {
  if (!item) {
    return null;
  }
  const coordinate = item.coordinate;
  return {
    ...item,
    village: item.village ?? '',
    city: item.city ?? '',
    district: item.district ?? '',
    state: item.state ?? '',
    caste: item.caste ?? '',
    latitude: coordinate?.latitude,
    longitude: coordinate?.longitude,
  };
}

async function getUser(uuid) {
  try {
    const result = await doc.send(
      new GetCommand({
        TableName: TABLE,
        Key: { [PK]: uuid },
      }),
    );
    const user = shapeUser(result.Item);
    if (user) {
      const planSeq = user.plan_seq ?? '(unset)';
      const convoSeq = user.convo_seq ?? '(unset)';
      devLog(
        'dynamodb',
        `getUser ok uuid=${uuid.slice(0, 8)}… plan_seq=${planSeq} convo_seq=${convoSeq}`,
      );
    } else {
      console.error(
        `[dynamodb] getUser miss table=${TABLE} uuid=${uuid} — no Item for this key`,
      );
    }
    return user;
  } catch (error) {
    devError('dynamodb', `getUser failed uuid=${uuid}`, error);
    throw mapAwsError(error, 'Could not load farmer profile.');
  }
}

async function findByPhone(phone_no) {
  try {
    const result = await doc.send(
      new ScanCommand({
        TableName: TABLE,
        FilterExpression: 'phone_no = :phone',
        ExpressionAttributeValues: { ':phone': phone_no },
      }),
    );
    return shapeUser(result.Items?.[0] ?? null);
  } catch (error) {
    devError('dynamodb', 'findByPhone failed', error);
    throw mapAwsError(error, 'Could not look up farmer profile.');
  }
}

async function createUser({ name, phone_no }) {
  const existing = await findByPhone(phone_no);
  if (existing) {
    devLog('dynamodb', `createUser existing uuid=${existing.uuid}`);
    return existing;
  }

  const uuid = crypto.randomUUID();
  const item = {
    [PK]: uuid,
    uuid,
    name,
    phone_no,
    conversation: [],
    plan: [],
    convo_seq: 0,
    plan_seq: 0,
  };

  try {
    await doc.send(
      new PutCommand({
        TableName: TABLE,
        Item: item,
        ConditionExpression: 'attribute_not_exists(#pk)',
        ExpressionAttributeNames: { '#pk': PK },
      }),
    );
    devLog('dynamodb', `createUser uuid=${uuid}`);
    return item;
  } catch (error) {
    devError('dynamodb', 'createUser failed', error);
    throw mapAwsError(error, 'Could not create farmer profile.');
  }
}

async function updateLocation(uuid, { coordinate, area, city, district, state, village }) {
  const names = {
    '#area': 'area',
    '#pk': PK,
  };
  const values = {
    ':coordinate': coordinate,
    ':area': area,
  };
  const sets = ['coordinate = :coordinate', '#area = :area'];

  if (typeof city === 'string' && city.trim()) {
    sets.push('city = :city');
    values[':city'] = city.trim();
  }
  if (typeof district === 'string' && district.trim()) {
    sets.push('district = :district');
    values[':district'] = district.trim();
  }
  if (typeof state === 'string' && state.trim()) {
    names['#state'] = 'state';
    sets.push('#state = :state');
    values[':state'] = state.trim();
  }
  if (typeof village === 'string' && village.trim()) {
    sets.push('village = :village');
    values[':village'] = village.trim();
  }

  try {
    const result = await doc.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: { [PK]: uuid },
        UpdateExpression: `SET ${sets.join(', ')}`,
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
        ConditionExpression: 'attribute_exists(#pk)',
        ReturnValues: 'ALL_NEW',
      }),
    );
    devLog('dynamodb', `updateLocation uuid=${uuid}`);
    return shapeUser(result.Attributes) ?? { uuid, coordinate, area };
  } catch (error) {
    devError('dynamodb', 'updateLocation failed', error);
    throw mapAwsError(error, 'Could not save land location.');
  }
}

async function updatePlace(uuid, { city, district, state, village }) {
  const names = { '#pk': PK };
  const values = {};
  const sets = [];

  if (typeof city === 'string' && city.trim()) {
    sets.push('city = :city');
    values[':city'] = city.trim();
  }
  if (typeof district === 'string' && district.trim()) {
    sets.push('district = :district');
    values[':district'] = district.trim();
  }
  if (typeof state === 'string' && state.trim()) {
    names['#state'] = 'state';
    sets.push('#state = :state');
    values[':state'] = state.trim();
  }
  if (typeof village === 'string' && village.trim()) {
    sets.push('village = :village');
    values[':village'] = village.trim();
  }
  if (!sets.length) {
    return getUser(uuid);
  }

  try {
    const result = await doc.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: { [PK]: uuid },
        UpdateExpression: `SET ${sets.join(', ')}`,
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
        ConditionExpression: 'attribute_exists(#pk)',
        ReturnValues: 'ALL_NEW',
      }),
    );
    devLog('dynamodb', `updatePlace uuid=${uuid}`);
    return shapeUser(result.Attributes);
  } catch (error) {
    devError('dynamodb', 'updatePlace failed', error);
    throw mapAwsError(error, 'Could not save farm place.');
  }
}

async function saveUserScheme(uuid, scheme) {
  try {
    const result = await doc.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: { [PK]: uuid },
        UpdateExpression: 'SET #scheme = :scheme',
        ExpressionAttributeNames: {
          '#scheme': 'scheme',
          '#pk': PK,
        },
        ExpressionAttributeValues: {
          ':scheme': scheme,
        },
        ConditionExpression: 'attribute_exists(#pk)',
        ReturnValues: 'ALL_NEW',
      }),
    );
    devLog('dynamodb', `saveUserScheme uuid=${uuid}`);
    return shapeUser(result.Attributes);
  } catch (error) {
    devError('dynamodb', 'saveUserScheme failed', error);
    throw mapAwsError(error, 'Could not save schemes.');
  }
}

async function updateProfile(uuid, { name, phone_no, village, caste }) {
  const current = await getUser(uuid);
  if (!current) {
    throw new Error('Farmer profile was not found. Please sign up again.');
  }

  if (phone_no && phone_no !== current.phone_no) {
    const taken = await findByPhone(phone_no);
    if (taken && taken.uuid !== uuid) {
      const error = new Error('PHONE_TAKEN');
      error.code = 'PHONE_TAKEN';
      throw error;
    }
  }

  const allowedCaste = new Set(['', 'general', 'obc', 'sc', 'st']);
  const nextCaste =
    typeof caste === 'string' ? caste.trim().toLowerCase() : current.caste || '';
  if (!allowedCaste.has(nextCaste)) {
    throw new Error('caste must be one of: general, obc, sc, st (or empty).');
  }

  const names = {
    '#name': 'name',
    '#pk': PK,
  };
  const values = {
    ':name': name,
    ':phone': phone_no,
    ':village': village,
    ':caste': nextCaste,
  };

  try {
    const result = await doc.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: { [PK]: uuid },
        UpdateExpression:
          'SET #name = :name, phone_no = :phone, village = :village, caste = :caste',
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
        ConditionExpression: 'attribute_exists(#pk)',
        ReturnValues: 'ALL_NEW',
      }),
    );
    devLog('dynamodb', `updateProfile uuid=${uuid}`);
    return shapeUser(result.Attributes);
  } catch (error) {
    if (error.code === 'PHONE_TAKEN') {
      throw error;
    }
    devError('dynamodb', 'updateProfile failed', error);
    throw mapAwsError(error, 'Could not update farmer profile.');
  }
}

async function appendFeedback(uuid, entry) {
  const current = await getUser(uuid);
  if (!current) {
    throw new Error('Farmer profile was not found. Please sign up again.');
  }

  const existing = Array.isArray(current.feedback) ? current.feedback : [];
  const next = [entry, ...existing].slice(0, 40);

  try {
    const result = await doc.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: { [PK]: uuid },
        UpdateExpression: 'SET feedback = :feedback',
        ExpressionAttributeNames: {
          '#pk': PK,
        },
        ExpressionAttributeValues: {
          ':feedback': next,
        },
        ConditionExpression: 'attribute_exists(#pk)',
        ReturnValues: 'ALL_NEW',
      }),
    );
    devLog('dynamodb', `appendFeedback uuid=${uuid}`);
    return shapeUser(result.Attributes);
  } catch (error) {
    devError('dynamodb', 'appendFeedback failed', error);
    throw mapAwsError(error, 'Could not save feedback.');
  }
}

module.exports = {
  TABLE,
  REGION,
  PK,
  pingDynamo,
  getUser,
  createUser,
  updateLocation,
  saveUserScheme,
  updateProfile,
  updatePlace,
  appendFeedback,
};
