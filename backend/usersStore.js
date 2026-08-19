const crypto = require('crypto');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  ScanCommand,
  UpdateCommand,
} = require('@aws-sdk/lib-dynamodb');

const TABLE = process.env.DYNAMODB_TABLE || 'yogya';
const PK = process.env.DYNAMODB_PK || 'uuid';
const REGION = process.env.AWS_REGION || 'ap-south-1';

function createDocClient() {
  const credentials =
    process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
      ? {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        }
      : undefined;

  const client = new DynamoDBClient({
    region: REGION,
    ...(credentials ? { credentials } : {}),
  });

  return DynamoDBDocumentClient.from(client, {
    marshallOptions: { removeUndefinedValues: true },
  });
}

const doc = createDocClient();

function mapAwsError(error, fallback) {
  const name = error?.name || error?.Code;
  if (name === 'ResourceNotFoundException') {
    return new Error(
      `DynamoDB table "${TABLE}" was not found. Set DYNAMODB_TABLE to your table name.`,
    );
  }
  if (name === 'ValidationException') {
    return new Error(
      `DynamoDB rejected the item. The table partition key must be "${PK}" (String).`,
    );
  }
  if (name === 'ConditionalCheckFailedException') {
    return new Error('Farmer profile was not found. Please sign up again.');
  }
  if (name === 'UnrecognizedClientException' || name === 'InvalidSignatureException') {
    return new Error('AWS credentials are invalid. Check backend/.env.');
  }
  if (name === 'CredentialsProviderError' || name === 'CredentialsError') {
    return new Error('Missing AWS credentials. Add them to backend/.env.');
  }
  return new Error(error?.message || fallback);
}

async function findByPhone(phone_no) {
  const result = await doc.send(
    new ScanCommand({
      TableName: TABLE,
      FilterExpression: 'phone_no = :phone',
      ExpressionAttributeValues: { ':phone': phone_no },
    }),
  );
  return result.Items?.[0] ?? null;
}

async function createUser({ name, phone_no }) {
  const existing = await findByPhone(phone_no);
  if (existing) {
    return existing;
  }

  const uuid = crypto.randomUUID();
  const item = {
    [PK]: uuid,
    uuid,
    name,
    phone_no,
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
    return item;
  } catch (error) {
    throw mapAwsError(error, 'Could not create farmer profile.');
  }
}

function roundCoord(value) {
  return Math.round(Number(value) * 1e7) / 1e7;
}

async function updateLocation(uuid, { coordinate, area, city, district, state, weather }) {
  const latitude = roundCoord(coordinate.latitude);
  const longitude = roundCoord(coordinate.longitude);
  const savedCoordinate = { latitude, longitude };
  const village = [city, district, state]
    .filter((part, index, list) => Boolean(part) && list.indexOf(part) === index)
    .join(', ');

  const names = {
    '#area': 'area',
    '#state': 'state',
    '#pk': PK,
  };
  const values = {
    ':coordinate': savedCoordinate,
    ':latitude': latitude,
    ':longitude': longitude,
    ':area': area,
    ':city': city ?? '',
    ':district': district ?? '',
    ':state': state ?? '',
    ':village': village,
  };
  const sets = [
    'coordinate = :coordinate',
    'latitude = :latitude',
    'longitude = :longitude',
    '#area = :area',
    'city = :city',
    'district = :district',
    '#state = :state',
    'village = :village',
  ];

  if (weather) {
    names['#weather'] = 'weather';
    values[':weather'] = weather;
    values[':c_temp'] = weather.c_temp;
    values[':c_rain'] = weather.c_rain;
    values[':c_humidity'] = weather.c_humidity;
    values[':today_temp_low'] = weather.today_temp_low;
    values[':today_temp_high'] = weather.today_temp_high;
    values[':today_rain'] = weather.today_rain;
    values[':d2_temp_low'] = weather.d2_temp_low;
    values[':d2_temp_high'] = weather.d2_temp_high;
    values[':d2_rain'] = weather.d2_rain;
    values[':d3_temp_low'] = weather.d3_temp_low;
    values[':d3_temp_high'] = weather.d3_temp_high;
    values[':d3_rain'] = weather.d3_rain;
    sets.push(
      '#weather = :weather',
      'c_temp = :c_temp',
      'c_rain = :c_rain',
      'c_humidity = :c_humidity',
      'today_temp_low = :today_temp_low',
      'today_temp_high = :today_temp_high',
      'today_rain = :today_rain',
      'd2_temp_low = :d2_temp_low',
      'd2_temp_high = :d2_temp_high',
      'd2_rain = :d2_rain',
      'd3_temp_low = :d3_temp_low',
      'd3_temp_high = :d3_temp_high',
      'd3_rain = :d3_rain',
    );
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
    return (
      result.Attributes ?? {
        uuid,
        coordinate: savedCoordinate,
        latitude,
        longitude,
        area,
        city: city ?? '',
        district: district ?? '',
        state: state ?? '',
        village,
        ...(weather ?? {}),
      }
    );
  } catch (error) {
    throw mapAwsError(error, 'Could not save land location.');
  }
}

async function getUserByUuid(uuid) {
  try {
    const result = await doc.send(
      new GetCommand({
        TableName: TABLE,
        Key: { [PK]: uuid },
      }),
    );
    return result.Item ?? null;
  } catch (error) {
    throw mapAwsError(error, 'Could not load farmer profile.');
  }
}

function fieldCoordinate(item, fallback) {
  if (
    item?.coordinate &&
    Number.isFinite(Number(item.coordinate.latitude)) &&
    Number.isFinite(Number(item.coordinate.longitude))
  ) {
    return {
      latitude: Number(item.coordinate.latitude),
      longitude: Number(item.coordinate.longitude),
    };
  }
  if (Number.isFinite(Number(item?.latitude)) && Number.isFinite(Number(item?.longitude))) {
    return {
      latitude: Number(item.latitude),
      longitude: Number(item.longitude),
    };
  }
  return fallback ?? null;
}

async function updateProfile(uuid, { name, phone_no, village }) {
  const nextName = typeof name === 'string' ? name.trim() : '';
  const nextPhone = typeof phone_no === 'string' ? phone_no.replace(/\D/g, '') : '';
  const nextVillage = typeof village === 'string' ? village.trim() : '';

  if (!nextName) {
    throw new Error('name is required');
  }
  if (!/^\d{10}$/.test(nextPhone)) {
    throw new Error('phone_no must be a 10-digit number');
  }

  const current = await getUserByUuid(uuid);
  if (!current) {
    throw new Error('Farmer profile was not found. Please sign up again.');
  }

  if (nextPhone !== current.phone_no) {
    const taken = await findByPhone(nextPhone);
    if (taken && taken.uuid !== uuid && taken[PK] !== uuid) {
      throw new Error('PHONE_TAKEN');
    }
  }

  try {
    const result = await doc.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: { [PK]: uuid },
        UpdateExpression: 'SET #name = :name, phone_no = :phone, village = :village',
        ExpressionAttributeNames: {
          '#name': 'name',
          '#pk': PK,
        },
        ExpressionAttributeValues: {
          ':name': nextName,
          ':phone': nextPhone,
          ':village': nextVillage,
        },
        ConditionExpression: 'attribute_exists(#pk)',
        ReturnValues: 'ALL_NEW',
      }),
    );
    return result.Attributes ?? { uuid, name: nextName, phone_no: nextPhone, village: nextVillage };
  } catch (error) {
    throw mapAwsError(error, 'Could not update farmer profile.');
  }
}

module.exports = {
  TABLE,
  REGION,
  PK,
  createUser,
  updateLocation,
  updateProfile,
  getUserByUuid,
  fieldCoordinate,
};
