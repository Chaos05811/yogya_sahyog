const { CopyObjectCommand, DeleteObjectCommand, GetObjectCommand, PutObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { s3, S3_BUCKET, mapAwsError } = require('./aws');
const { nowIso } = require('./ids');
const { devError, devLog } = require('./devLog');

function extFromMime(mime) {
  if (mime === 'image/png') {
    return 'png';
  }
  if (mime === 'image/webp') {
    return 'webp';
  }
  return 'jpg';
}

function stampName(ext) {
  return `${nowIso().replace(/[:.]/g, '-')}.${ext}`;
}

function isConvoPhotoKey(key, uuid, convoid) {
  return Boolean(key) && key.startsWith(`${uuid}/${convoid}/`);
}

async function putKey(key, buffer, mime) {
  await s3.send(
    new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: mime || 'image/jpeg',
    }),
  );
  devLog('s3', `put ${key}`);
  return key;
}

async function moveObject(sourceKey, destKey) {
  if (sourceKey === destKey) {
    return destKey;
  }
  await s3.send(
    new CopyObjectCommand({
      Bucket: S3_BUCKET,
      CopySource: `/${S3_BUCKET}/${sourceKey}`,
      Key: destKey,
    }),
  );
  await s3.send(
    new DeleteObjectCommand({
      Bucket: S3_BUCKET,
      Key: sourceKey,
    }),
  );
  devLog('s3', `moved ${sourceKey} -> ${destKey}`);
  return destKey;
}

async function uploadPending(uuid, buffer, mime, convoid) {
  const ext = extFromMime(mime);
  const key = convoid
    ? `${uuid}/${convoid}/${stampName(ext)}`
    : `${uuid}/${stampName(ext)}`;
  try {
    return await putKey(key, buffer, mime);
  } catch (error) {
    devError('s3', 'upload failed', error);
    throw mapAwsError(error, 'Could not upload photo.');
  }
}

async function moveToConvo(uuid, convoid, sourceKey) {
  if (!sourceKey || isConvoPhotoKey(sourceKey, uuid, convoid)) {
    return sourceKey;
  }
  const ext = sourceKey.split('.').pop() || 'jpg';
  const dest = `${uuid}/${convoid}/${stampName(ext)}`;
  try {
    return await moveObject(sourceKey, dest);
  } catch (error) {
    devError('s3', 'move to convo failed', error);
    throw mapAwsError(error, 'Could not attach photo to conversation.');
  }
}

async function moveToPlan(uuid, pid, pendingKey) {
  const ext = pendingKey.split('.').pop() || 'jpg';
  const dest = `${uuid}/${pid}/${stampName(ext)}`;
  try {
    return await moveObject(pendingKey, dest);
  } catch (error) {
    devError('s3', 'move failed', error);
    throw mapAwsError(error, 'Could not attach photo to plan.');
  }
}

async function getObjectBytes(key) {
  try {
    const result = await s3.send(
      new GetObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
      }),
    );
    const chunks = [];
    for await (const chunk of result.Body) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  } catch (error) {
    devError('s3', 'get failed', error);
    throw mapAwsError(error, 'Could not read photo.');
  }
}

/** Time-limited HTTPS URL so the app can show past chat photos. */
async function presignGetUrl(key, expiresInSeconds = 60 * 60 * 6) {
  if (!key) {
    return null;
  }
  try {
    const url = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
      }),
      { expiresIn: expiresInSeconds },
    );
    return url;
  } catch (error) {
    devError('s3', `presign failed key=${key}`, error);
    throw mapAwsError(error, 'Could not create photo link.');
  }
}

module.exports = {
  uploadPending,
  moveToConvo,
  moveToPlan,
  getObjectBytes,
  presignGetUrl,
  S3_BUCKET,
};
