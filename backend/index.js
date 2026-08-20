const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');
const { createUser, getUser, pingDynamo, updateLocation, updateProfile, saveUserScheme, TABLE, REGION } = require('./usersStore');
const { lookupPlace } = require('./geocode');
const { getFieldWeather } = require('./weather');
const { rainMm, loadFarmContext } = require('./farmContext');
const { ensureAppTables, pingS3 } = require('./aws');
const { listConversations, listMessages, getConversation, deleteConversation } = require('./convoStore');
const { sendChat, sendChatStream } = require('./chatService');
const { refreshFarmerSchemes, savedSchemesForFarmer } = require('./ragClient');
const { estimateCultivationCost, recommendFertilizer } = require('./predictionClient');
const { uploadPending } = require('./s3Store');
const { createPlan, addPlanImage, listPlans, getPlan, toFarmPlan } = require('./planStore');
const { nowIso } = require('./ids');
const { devError, devLog } = require('./devLog');

const serviceAccountPath = path.join(__dirname, 'serviceAccount.json');

try {
  // eslint-disable-next-line import/no-dynamic-require, global-require
  const serviceAccount = require(serviceAccountPath);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
  devLog('firebase', `ready project=${admin.app().options.projectId || 'yogya-7b688'}`);
} catch (error) {
  devError('firebase', 'init failed', error);
  console.error(
    'Missing backend/serviceAccount.json. Add the Firebase Admin key (gitignored) and restart.',
  );
  process.exit(1);
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '12mb' }));

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    projectId: admin.app().options.projectId || 'yogya-7b688',
    dynamodbTable: TABLE,
    awsRegion: REGION,
  });
});

app.post('/auth/verify', async (req, res) => {
  const idToken = req.body?.idToken;
  if (!idToken || typeof idToken !== 'string') {
    res.status(400).json({ error: 'idToken is required' });
    return;
  }

  try {
    const decoded = await admin.auth().verifyIdToken(idToken);
    devLog('firebase', `verify ok uid=${decoded.uid}`);
    res.json({
      uid: decoded.uid,
      email: decoded.email ?? null,
      name: decoded.name ?? null,
    });
  } catch (error) {
    devError('firebase', 'verify failed', error);
    res.status(401).json({ error: 'Invalid or expired token' });
  }
});

app.post('/users', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const phone_no =
    typeof req.body?.phone_no === 'string' ? req.body.phone_no.replace(/\D/g, '') : '';

  if (!name) {
    res.status(400).json({ error: 'name is required' });
    return;
  }
  if (!/^\d{10}$/.test(phone_no)) {
    res.status(400).json({ error: 'phone_no must be a 10-digit number' });
    return;
  }

  try {
    const user = await createUser({ name, phone_no });
    res.status(201).json(user);
  } catch (error) {
    devError('error', 'POST /users', error);
    res.status(500).json({ error: error.message || 'Could not create farmer profile.' });
  }
});

app.get('/users/:uuid', async (req, res) => {
  const uuid = req.params.uuid;
  if (!uuid) {
    res.status(400).json({ error: 'uuid is required' });
    return;
  }

  try {
    const user = await getUser(uuid);
    if (!user) {
      res.status(404).json({ error: 'Farmer profile was not found. Please sign up again.' });
      return;
    }
    res.json(user);
  } catch (error) {
    devError('error', `GET /users/${uuid}`, error);
    res.status(500).json({ error: error.message || 'Could not load farmer profile.' });
  }
});

app.patch('/users/:uuid/location', async (req, res) => {
  const uuid = req.params.uuid;
  const coordinate = req.body?.coordinate;
  const area = req.body?.area;

  if (!uuid) {
    res.status(400).json({ error: 'uuid is required' });
    return;
  }
  if (
    !coordinate ||
    typeof coordinate.latitude !== 'number' ||
    typeof coordinate.longitude !== 'number'
  ) {
    res.status(400).json({ error: 'coordinate.latitude and coordinate.longitude are required' });
    return;
  }
  if (typeof area !== 'number' || Number.isNaN(area)) {
    res.status(400).json({ error: 'area must be a number' });
    return;
  }

  try {
    let place = { city: '', district: '', state: '' };
    try {
      place = await lookupPlace(coordinate.latitude, coordinate.longitude);
    } catch (geoError) {
      devError('error', `geocode location ${uuid}`, geoError);
    }

    const updated = await updateLocation(uuid, {
      coordinate,
      area,
      city: place.city,
      district: place.district,
      state: place.state,
      village: place.city,
    });
    try {
      const scheme = await refreshFarmerSchemes(uuid);
      res.json({ ...updated, scheme });
      return;
    } catch (schemeError) {
      devError('error', `schemes after location ${uuid}`, schemeError);
      // Invalidate cache so the next schemes open retries for the new place.
      try {
        await saveUserScheme(uuid, {
          state: place.state || updated.state || '',
          caste: updated.caste || '',
          schemes: [],
          updated_at: nowIso(),
        });
      } catch (clearError) {
        devError('error', `clear schemes after location ${uuid}`, clearError);
      }
      res.json(updated);
      return;
    }
  } catch (error) {
    devError('error', `PATCH /users/${uuid}/location`, error);
    const message = error.message || 'Could not save land location.';
    const status = message.includes('not found') ? 404 : 500;
    res.status(status).json({ error: message });
  }
});

app.patch('/users/:uuid', async (req, res) => {
  const uuid = req.params.uuid;
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const phone_no =
    typeof req.body?.phone_no === 'string' ? req.body.phone_no.replace(/\D/g, '') : '';
  const village = typeof req.body?.village === 'string' ? req.body.village.trim() : '';
  const caste =
    typeof req.body?.caste === 'string' ? req.body.caste.trim().toLowerCase() : undefined;

  if (!uuid) {
    res.status(400).json({ error: 'uuid is required' });
    return;
  }
  if (!name) {
    res.status(400).json({ error: 'name is required' });
    return;
  }
  if (!/^\d{10}$/.test(phone_no)) {
    res.status(400).json({ error: 'phone_no must be a 10-digit number' });
    return;
  }

  try {
    const updated = await updateProfile(uuid, { name, phone_no, village, caste });
    try {
      if (updated?.state) {
        const scheme = await refreshFarmerSchemes(uuid);
        res.json({ ...updated, scheme });
        return;
      }
    } catch (schemeError) {
      devError('error', `schemes after profile ${uuid}`, schemeError);
    }
    res.json(updated);
  } catch (error) {
    devError('error', `PATCH /users/${uuid}`, error);
    if (error.message === 'PHONE_TAKEN' || error.code === 'PHONE_TAKEN') {
      res.status(409).json({ error: 'PHONE_TAKEN' });
      return;
    }
    const message = error.message || 'Could not update farmer profile.';
    const status = message.includes('not found')
      ? 404
      : message.includes('caste')
        ? 400
        : 500;
    res.status(status).json({ error: message });
  }
});

app.get('/schemes', async (req, res) => {
  const uuid = typeof req.query.uuid === 'string' ? req.query.uuid.trim() : '';
  const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
  if (!uuid) {
    res.status(400).json({ error: 'uuid is required' });
    return;
  }
  try {
    const result = await savedSchemesForFarmer(uuid, { refresh });
    res.json(result);
  } catch (error) {
    devError('error', 'GET /schemes', error);
    const status = error.status || 502;
    res.status(status).json({ error: error.message || 'Could not load schemes.' });
  }
});

/** Quick Help → Financial Support: budget model only (no brain/RAG/CNN/LLM). */
app.post('/financial/estimate', async (req, res) => {
  const uuid = typeof req.body?.uuid === 'string' ? req.body.uuid.trim() : '';
  const cropId = typeof req.body?.cropId === 'string' ? req.body.cropId.trim() : '';
  const cropName = typeof req.body?.cropName === 'string' ? req.body.cropName.trim() : '';
  const unit = req.body?.unit === 'hectare' ? 'hectare' : 'acre';
  const area = Number(req.body?.area);
  const budget = Number(req.body?.budget);

  if (!uuid) {
    res.status(400).json({ error: 'uuid is required' });
    return;
  }
  if (!cropId && !cropName) {
    res.status(400).json({ error: 'cropId or cropName is required' });
    return;
  }
  if (!Number.isFinite(area) || area <= 0) {
    res.status(400).json({ error: 'area must be a positive number' });
    return;
  }
  if (!Number.isFinite(budget) || budget <= 0) {
    res.status(400).json({ error: 'budget must be a positive number' });
    return;
  }

  try {
    const estimate = await estimateCultivationCost({
      uuid,
      cropId,
      cropName,
      area,
      unit,
      budget,
    });
    res.json(estimate);
  } catch (error) {
    devError('error', 'POST /financial/estimate', error);
    const message = error.message || 'Could not estimate cultivation cost.';
    let status = 502;
    if (message.includes('location') || message.includes('uuid')) {
      status = 400;
    } else if (error.status === 404 || message.toLowerCase().includes('not found')) {
      status = 404;
    } else if (error.status && error.status >= 400 && error.status < 600) {
      status = error.status;
    }
    res.status(status).json({ error: message });
  }
});

/**
 * Fertilizer Quick Help — prediction /advisory.
 * locationSource=saved → yogya farm after auth
 * locationSource=session → one-time mapped coords (does not update yogya)
 */
app.post('/fertilizer/recommend', async (req, res) => {
  const uuid = typeof req.body?.uuid === 'string' ? req.body.uuid.trim() : '';
  const cropId = typeof req.body?.cropId === 'string' ? req.body.cropId.trim() : '';
  const cropName = typeof req.body?.cropName === 'string' ? req.body.cropName.trim() : '';
  const locationSource = req.body?.locationSource === 'session' ? 'session' : 'saved';
  const plantCount = Number(req.body?.plantCount);
  const acres = Number(req.body?.acres);
  const latitude = Number(req.body?.latitude ?? req.body?.coordinate?.latitude);
  const longitude = Number(req.body?.longitude ?? req.body?.coordinate?.longitude);

  if (!uuid) {
    res.status(400).json({ error: 'uuid is required' });
    return;
  }
  if (!cropId && !cropName) {
    res.status(400).json({ error: 'cropId or cropName is required' });
    return;
  }
  if (locationSource === 'session' && (!Number.isFinite(latitude) || !Number.isFinite(longitude))) {
    res.status(400).json({ error: 'latitude and longitude are required for mapped fertilizer advice' });
    return;
  }

  try {
    const result = await recommendFertilizer({
      uuid,
      cropId,
      cropName,
      plantCount: Number.isFinite(plantCount) && plantCount > 0 ? plantCount : undefined,
      locationSource,
      latitude: Number.isFinite(latitude) ? latitude : undefined,
      longitude: Number.isFinite(longitude) ? longitude : undefined,
      acres: Number.isFinite(acres) && acres > 0 ? acres : undefined,
    });
    res.json(result);
  } catch (error) {
    devError('error', 'POST /fertilizer/recommend', error);
    const message = error.message || 'Could not recommend fertilizer.';
    let status = 502;
    if (
      message.includes('location') ||
      message.includes('uuid') ||
      message.includes('mapped') ||
      message.includes('resolve')
    ) {
      status = 400;
    } else if (error.status === 404 || message.toLowerCase().includes('not found')) {
      status = 404;
    } else if (error.status && error.status >= 400 && error.status < 600) {
      status = error.status;
    }
    res.status(status).json({ error: message });
  }
});

app.get('/weather', async (req, res) => {
  const uuid = typeof req.query.uuid === 'string' ? req.query.uuid.trim() : '';
  if (!uuid) {
    res.status(400).json({ error: 'uuid is required' });
    return;
  }

  try {
    const fields = await loadFarmContext(uuid);
    if (!Number.isFinite(Number(fields.latitude)) || !Number.isFinite(Number(fields.longitude))) {
      res.status(400).json({ error: 'Save your farm location first.' });
      return;
    }
    const weather = await getFieldWeather(fields.latitude, fields.longitude);
    res.json({
      ...weather,
      rain_mm: rainMm(weather),
      city: fields.town || '',
      district: fields.district || '',
      state: fields.state || '',
    });
  } catch (error) {
    devError('error', 'GET /weather', error);
    const status = error.message?.includes('not found') ? 404 : 502;
    res.status(status).json({ error: error.message || 'Could not load weather.' });
  }
});

app.get('/conversations', async (req, res) => {
  const uuid = typeof req.query.uuid === 'string' ? req.query.uuid : '';
  if (!uuid) {
    res.status(400).json({ error: 'uuid is required' });
    return;
  }
  try {
    const items = await listConversations(uuid);
    res.json({ conversations: items });
  } catch (error) {
    devError('error', 'GET /conversations', error);
    res.status(500).json({ error: error.message || 'Could not load conversations.' });
  }
});

app.get('/conversations/:convoid/messages', async (req, res) => {
  const uuid = typeof req.query.uuid === 'string' ? req.query.uuid : '';
  const convoid = req.params.convoid;
  if (!uuid || !convoid) {
    res.status(400).json({ error: 'uuid and convoid are required' });
    return;
  }
  try {
    const convo = await getConversation(uuid, convoid);
    if (!convo) {
      res.status(404).json({ error: 'Conversation was not found.' });
      return;
    }
    const messages = await listMessages(convoid);
    res.json({ conversation: convo, messages });
  } catch (error) {
    devError('error', 'GET /conversations/:id/messages', error);
    res.status(500).json({ error: error.message || 'Could not load messages.' });
  }
});

app.post('/conversations/:convoid/delete', async (req, res) => {
  const uuid =
    typeof req.body?.uuid === 'string'
      ? req.body.uuid
      : typeof req.query.uuid === 'string'
        ? req.query.uuid
        : '';
  const convoid = req.params.convoid;
  if (!uuid || !convoid) {
    res.status(400).json({ error: 'uuid and convoid are required' });
    return;
  }
  try {
    await deleteConversation(uuid, convoid);
    res.json({ ok: true, convoid });
  } catch (error) {
    devError('error', 'POST /conversations/:id/delete', error);
    const status = error.status || 500;
    res.status(status).json({ error: error.message || 'Could not delete conversation.' });
  }
});

function chatRequestFields(req) {
  const uuid = typeof req.body?.uuid === 'string' ? req.body.uuid : '';
  const question = typeof req.body?.question === 'string' ? req.body.question : '';
  const rawConvo = typeof req.body?.convoid === 'string' ? req.body.convoid : '';
  const convoid = rawConvo.startsWith('draft-') ? '' : rawConvo;
  const s3Key = typeof req.body?.s3_key === 'string' ? req.body.s3_key : '';
  const intentHint = typeof req.body?.intent === 'string' ? req.body.intent : '';
  return { uuid, question, convoid, s3Key, intentHint };
}

app.post('/conversations/messages', async (req, res) => {
  const { uuid, question, convoid, s3Key, intentHint } = chatRequestFields(req);
  if (!uuid) {
    res.status(400).json({ error: 'uuid is required' });
    return;
  }
  if (!question.trim() && !s3Key) {
    res.status(400).json({ error: 'question or s3_key is required' });
    return;
  }
  try {
    const result = await sendChat({
      uuid,
      convoid: convoid || undefined,
      question: question.trim(),
      s3Key: s3Key || undefined,
      intentHint: intentHint || undefined,
    });
    res.json(result);
  } catch (error) {
    devError('error', 'POST /conversations/messages', error);
    const status = error.status || 500;
    res.status(status).json({
      error: error.message || 'Could not send message.',
      ...(error.convoid ? { convoid: error.convoid } : {}),
      ...(error.s3_key ? { s3_key: error.s3_key } : {}),
    });
  }
});

app.post('/conversations/messages/stream', async (req, res) => {
  const { uuid, question, convoid, s3Key, intentHint } = chatRequestFields(req);
  if (!uuid) {
    res.status(400).json({ error: 'uuid is required' });
    return;
  }
  if (!question.trim() && !s3Key) {
    res.status(400).json({ error: 'question or s3_key is required' });
    return;
  }
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') {
    res.flushHeaders();
  }
  try {
    await sendChatStream(res, {
      uuid,
      convoid: convoid || undefined,
      question: question.trim(),
      s3Key: s3Key || undefined,
      intentHint: intentHint || undefined,
    });
  } catch (error) {
    devError('error', 'POST /conversations/messages/stream', error);
    const payload = {
      error: error.message || 'Could not send message.',
      ...(error.convoid ? { convoid: error.convoid } : {}),
      ...(error.s3_key ? { s3_key: error.s3_key } : {}),
    };
    if (!res.headersSent) {
      res.status(error.status || 500).json(payload);
      return;
    }
    res.write(`event: error\ndata: ${JSON.stringify(payload)}\n\n`);
  } finally {
    res.end();
  }
});

app.post('/photos', async (req, res) => {
  const uuid = typeof req.body?.uuid === 'string' ? req.body.uuid : '';
  const imageBase64 = typeof req.body?.image_base64 === 'string' ? req.body.image_base64 : '';
  const mime = typeof req.body?.mime === 'string' ? req.body.mime : 'image/jpeg';
  const convoid = typeof req.body?.convoid === 'string' ? req.body.convoid : '';
  if (!uuid || !imageBase64) {
    res.status(400).json({ error: 'uuid and image_base64 are required' });
    return;
  }
  try {
    const buffer = Buffer.from(imageBase64, 'base64');
    const key = await uploadPending(uuid, buffer, mime, convoid || undefined);
    res.status(201).json({ s3_key: key });
  } catch (error) {
    devError('error', 'POST /photos', error);
    res.status(500).json({ error: error.message || 'Could not upload photo.' });
  }
});

app.get('/plans', async (req, res) => {
  const uuid = typeof req.query.uuid === 'string' ? req.query.uuid.trim() : '';
  if (!uuid) {
    res.status(400).json({ error: 'uuid is required' });
    return;
  }
  try {
    const plans = await listPlans(uuid);
    res.json({ plans });
  } catch (error) {
    devError('error', 'GET /plans', error);
    const status = error.status || 500;
    res.status(status).json({ error: error.message || 'Could not load plans.' });
  }
});

app.get('/plans/:pid', async (req, res) => {
  const uuid = typeof req.query.uuid === 'string' ? req.query.uuid.trim() : '';
  const pid = req.params.pid;
  if (!uuid || !pid) {
    res.status(400).json({ error: 'uuid and pid are required' });
    return;
  }
  try {
    const item = await getPlan(pid);
    if (!item || (item.uuid && item.uuid !== uuid)) {
      res.status(404).json({ error: 'Plan was not found.' });
      return;
    }
    res.json({ plan: toFarmPlan(item) });
  } catch (error) {
    devError('error', `GET /plans/${pid}`, error);
    res.status(500).json({ error: error.message || 'Could not load plan.' });
  }
});

app.post('/plans', async (req, res) => {
  const uuid = typeof req.body?.uuid === 'string' ? req.body.uuid : '';
  const convoid = typeof req.body?.convoid === 'string' ? req.body.convoid : '';
  const pendingKey = typeof req.body?.s3_key === 'string' ? req.body.s3_key : '';
  const crop = typeof req.body?.crop === 'string' ? req.body.crop : '';
  const budget = typeof req.body?.budget === 'string' ? req.body.budget : '';
  if (!uuid) {
    res.status(400).json({ error: 'uuid is required' });
    return;
  }
  try {
    const plan = await createPlan({
      uuid,
      convoid,
      crop,
      budget,
      pendingKey: pendingKey || undefined,
    });
    res.status(201).json(plan);
  } catch (error) {
    devError('error', 'POST /plans', error);
    res.status(500).json({ error: error.message || 'Could not create plan.' });
  }
});

app.post('/plans/:pid/photos', async (req, res) => {
  const uuid = typeof req.body?.uuid === 'string' ? req.body.uuid : '';
  const pendingKey = typeof req.body?.s3_key === 'string' ? req.body.s3_key : '';
  const pid = req.params.pid;
  if (!uuid || !pendingKey || !pid) {
    res.status(400).json({ error: 'uuid, pid, and s3_key are required' });
    return;
  }
  try {
    const plan = await addPlanImage(uuid, pid, pendingKey);
    res.json(plan);
  } catch (error) {
    devError('error', 'POST /plans/:pid/photos', error);
    res.status(500).json({ error: error.message || 'Could not attach photo.' });
  }
});

const port = Number(process.env.PORT) || 3001;
app.listen(port, '0.0.0.0', async () => {
  console.log(`Yogya Sahyog backend listening on 0.0.0.0:${port}`);
  await pingDynamo();
  await pingS3();
  try {
    await ensureAppTables();
  } catch (error) {
    devError('error', 'startup tables', error);
  }
});
