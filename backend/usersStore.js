const crypto = require('crypto');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const {
  DynamoDBDocumentClient,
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

async function updateLocation(uuid, { coordinate, area }) {
  try {
    const result = await doc.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: { [PK]: uuid },
        UpdateExpression: 'SET coordinate = :coordinate, #area = :area',
        ExpressionAttributeNames: {
          '#area': 'area',
          '#pk': PK,
        },
        ExpressionAttributeValues: {
          ':coordinate': coordinate,
          ':area': area,
        },
        ConditionExpression: 'attribute_exists(#pk)',
        ReturnValues: 'ALL_NEW',
      }),
    );
    return result.Attributes ?? { uuid, coordinate, area };
  } catch (error) {
    throw mapAwsError(error, 'Could not save land location.');
  }
}

module.exports = {
  TABLE,
  REGION,
  PK,
  createUser,
  updateLocation,
};
