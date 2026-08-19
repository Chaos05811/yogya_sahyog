const { DescribeTableCommand, DynamoDBClient, CreateTableCommand } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient } = require('@aws-sdk/lib-dynamodb');
const { HeadBucketCommand, S3Client } = require('@aws-sdk/client-s3');
const { devError, devLog } = require('./devLog');

const REGION = process.env.AWS_REGION || 'ap-south-1';
const TABLE = process.env.DYNAMODB_TABLE || 'yogya';
const PK = process.env.DYNAMODB_PK || 'uuid';
const CONVO_TABLE = process.env.CONVO_TABLE || 'convo';
const PLAN_TABLE = process.env.PLAN_TABLE || 'plan';
const MESSAGES_TABLE = process.env.MESSAGES_TABLE || 'messages';
const S3_BUCKET = process.env.S3_BUCKET || 'yogya-sih';
const hasAwsKeys = Boolean(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);

const credentials = hasAwsKeys
  ? {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    }
  : undefined;

const client = new DynamoDBClient({
  region: REGION,
  ...(credentials ? { credentials } : {}),
});

const doc = DynamoDBDocumentClient.from(client, {
  marshallOptions: { removeUndefinedValues: true },
});

const s3 = new S3Client({
  region: REGION,
  ...(credentials ? { credentials } : {}),
});

function mapAwsError(error, fallback) {
  const name = error?.name || error?.Code;
  if (name === 'ResourceNotFoundException') {
    return new Error('DynamoDB table was not found. Create convo, plan, and messages tables.');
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

async function ensureTable(name, keySchema, attributes) {
  try {
    await client.send(new DescribeTableCommand({ TableName: name }));
    return;
  } catch (error) {
    if (error.name !== 'ResourceNotFoundException') {
      throw error;
    }
  }

  devLog('dynamodb', `creating table=${name}`);
  await client.send(
    new CreateTableCommand({
      TableName: name,
      BillingMode: 'PAY_PER_REQUEST',
      KeySchema: keySchema,
      AttributeDefinitions: attributes,
    }),
  );

  for (let i = 0; i < 30; i += 1) {
    const described = await client.send(new DescribeTableCommand({ TableName: name }));
    if (described.Table?.TableStatus === 'ACTIVE') {
      devLog('dynamodb', `table ready ${name}`);
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
}

async function ensureAppTables() {
  await ensureTable(
    CONVO_TABLE,
    [
      { AttributeName: 'uuid', KeyType: 'HASH' },
      { AttributeName: 'convoid', KeyType: 'RANGE' },
    ],
    [
      { AttributeName: 'uuid', AttributeType: 'S' },
      { AttributeName: 'convoid', AttributeType: 'S' },
    ],
  );
  await ensureTable(
    MESSAGES_TABLE,
    [
      { AttributeName: 'conversation_id', KeyType: 'HASH' },
      { AttributeName: 'message_id', KeyType: 'RANGE' },
    ],
    [
      { AttributeName: 'conversation_id', AttributeType: 'S' },
      { AttributeName: 'message_id', AttributeType: 'S' },
    ],
  );
  await ensureTable(PLAN_TABLE, [{ AttributeName: 'pid', KeyType: 'HASH' }], [
    { AttributeName: 'pid', AttributeType: 'S' },
  ]);
}

async function pingS3() {
  devLog('s3', `using user keys bucket=${S3_BUCKET}`);
  try {
    await s3.send(new HeadBucketCommand({ Bucket: S3_BUCKET }));
    devLog('s3', `connected bucket=${S3_BUCKET}`);
    return true;
  } catch (error) {
    devError('s3', 'connection failed', error);
    return false;
  }
}

async function pingTables() {
  const names = [TABLE, CONVO_TABLE, PLAN_TABLE, MESSAGES_TABLE];
  for (const name of names) {
    try {
      await client.send(new DescribeTableCommand({ TableName: name }));
      devLog('dynamodb', `connected table=${name} region=${REGION}`);
    } catch (error) {
      devError('dynamodb', `ping ${name} failed`, error);
    }
  }
}

module.exports = {
  REGION,
  TABLE,
  PK,
  CONVO_TABLE,
  PLAN_TABLE,
  MESSAGES_TABLE,
  S3_BUCKET,
  hasAwsKeys,
  client,
  doc,
  s3,
  mapAwsError,
  ensureAppTables,
  pingTables,
  pingS3,
};
