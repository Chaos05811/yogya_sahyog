const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');
const { createUser, getUser, pingDynamo, updateLocation, updateProfile, saveUserScheme, appendFeedback, TABLE, REGION } = require('./usersStore');
const { lookupPlace } = require('./geocode');
const { getFieldWeather } = require('./weather');
const { rainMm, loadFarmContext } = require('./farmContext');
const { ensureAppTables, pingS3 } = require('./aws');
const { listConversations, listMessages, getConversation, deleteConversation } = require('./convoStore');
const { sendChat, sendChatStream } = require('./chatService');
const { refreshFarmerSchemes, savedSchemesForFarmer, queryKnowledge, searchSchemes } = require('./ragClient');
const { estimateCultivationCost, recommendFertilizer } = require('./predictionClient');
const { diagnosePestFromBody } = require('./pestDiagnose');
const { uploadPending, presignGetUrl } = require('./s3Store');
const { createPlan, addPlanImage, listPlans, getPlan, toFarmPlan, updatePlan, deletePlan } = require('./planStore');
const { planFromContext } = require('./planningClient');
const { nowIso } = require('./ids');
const { farmFields } = require('./farmContext');
const { translateText, translateMany, synthesizeSpeech, recognizeSpeech } = require('./googleSpeech');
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

app.post('/schemes/search', async (req, res) => {
  const question =
    typeof req.body?.question === 'string'
      ? req.body.question.trim()
      : typeof req.body?.q === 'string'
        ? req.body.q.trim()
        : '';
  const topK = Number(req.body?.top_k) || 24;
  if (!question) {
    res.status(400).json({ error: 'question is required' });
    return;
  }
  try {
    const result = await searchSchemes(question, { topK });
    res.json(result);
  } catch (error) {
    devError('error', 'POST /schemes/search', error);
    res.status(502).json({ error: error.message || 'Could not search schemes.' });
  }
});

app.post('/knowledge/search', async (req, res) => {
  const question =
    typeof req.body?.question === 'string'
      ? req.body.question.trim()
      : typeof req.body?.q === 'string'
        ? req.body.q.trim()
        : '';
  const topK = Number(req.body?.top_k) || 8;
  if (!question) {
    res.status(400).json({ error: 'question is required' });
    return;
  }
  try {
    const result = await queryKnowledge(question, { topK, generateAnswer: false });
    res.json(result);
  } catch (error) {
    devError('error', 'POST /knowledge/search', error);
    res.status(502).json({ error: error.message || 'Could not search knowledge.' });
  }
});

app.post('/knowledge/detail', async (req, res) => {
  const question =
    typeof req.body?.question === 'string'
      ? req.body.question.trim()
      : typeof req.body?.topic === 'string'
        ? req.body.topic.trim()
        : '';
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const summary = typeof req.body?.summary === 'string' ? req.body.summary.trim() : '';
  if (!question && !title) {
    res.status(400).json({ error: 'question or title is required' });
    return;
  }
  // Short retrieve query only — no LLM. Prefer title/topic; add a light summary hint.
  const summaryHint = summary
    ? summary
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 180)
    : '';
  const prompt = [title || question, question && question !== title ? question : '', summaryHint]
    .filter(Boolean)
    .join(' — ');
  try {
    const result = await queryKnowledge(prompt, {
      topK: 10,
      generateAnswer: false,
      detail: true,
    });
    res.json({
      ...result,
      answer: null,
      model: null,
      title: title || question,
      summary: summary || undefined,
    });
  } catch (error) {
    devError('error', 'POST /knowledge/detail', error);
    res.status(502).json({ error: error.message || 'Could not load knowledge detail.' });
  }
});

app.post('/feedback', async (req, res) => {
  const uuid = typeof req.body?.uuid === 'string' ? req.body.uuid.trim() : '';
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  const languageId =
    typeof req.body?.languageId === 'string' ? req.body.languageId.trim() : 'en';

  if (!uuid) {
    res.status(400).json({ error: 'uuid is required' });
    return;
  }
  if (!text) {
    res.status(400).json({ error: 'text is required' });
    return;
  }

  try {
    await appendFeedback(uuid, {
      text,
      languageId: languageId || 'en',
      createdAt: nowIso(),
    });
    res.json({ ok: true });
  } catch (error) {
    devError('error', 'POST /feedback', error);
    const status = error.message?.includes('not found') ? 404 : 500;
    res.status(status).json({ error: error.message || 'Could not save feedback.' });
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

/**
 * Pest Diagnosis Quick Help — CNN classify leaf, then LLM explain disease + treatment.
 * Skips brain fusion, RAG, and prediction.
 */
app.post('/pest/diagnose', async (req, res) => {
  try {
    const result = await diagnosePestFromBody({
      image_base64: req.body?.image_base64,
      mime: req.body?.mime,
      s3_key: req.body?.s3_key,
      question: req.body?.question,
    });
    res.json(result);
  } catch (error) {
    devError('error', 'POST /pest/diagnose', error);
    res.status(error.status || 500).json({
      error: error.message || 'Could not diagnose crop photo.',
    });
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
    const withPhotos = await Promise.all(
      messages.map(async (msg) => {
        const key = typeof msg.s3_key === 'string' ? msg.s3_key.trim() : '';
        if (!key || !key.startsWith(`${uuid}/`)) {
          return msg;
        }
        try {
          const photo_url = await presignGetUrl(key);
          return photo_url ? { ...msg, photo_url } : msg;
        } catch {
          return msg;
        }
      }),
    );
    res.json({ conversation: convo, messages: withPhotos });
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
  let question = typeof req.body?.question === 'string' ? req.body.question : '';
  const rawConvo = typeof req.body?.convoid === 'string' ? req.body.convoid : '';
  const convoid = rawConvo.startsWith('draft-') ? '' : rawConvo;
  const s3Key = typeof req.body?.s3_key === 'string' ? req.body.s3_key : '';
  let intentHint = typeof req.body?.intent === 'string' ? req.body.intent : '';
  if (!question.trim() && s3Key) {
    question = 'Tell me the health and other information of this plant';
    if (!intentHint) {
      intentHint = 'disease';
    }
  }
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

const PHOTO_STAGES = new Set(['sowing', 'fertilizer', 'irrigation', 'weeding', 'pesticides']);

function normalizePhotoStage(stage) {
  const key = String(stage || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');
  return PHOTO_STAGES.has(key) ? key : '';
}

const PLAN_STEP_TITLES = [
  'Crop',
  'Land preparation',
  'Seed',
  'Seed treatment',
  'Sowing',
  'Fertilizer',
  'Irrigation',
  'Weeding',
  'Pesticides',
  'Harvesting',
  'Transport',
];

const PLAN_BUDGET_SHARES = {
  Crop: 0,
  'Land preparation': 0.12,
  Seed: 0.1,
  'Seed treatment': 0.02,
  Sowing: 0.08,
  Fertilizer: 0.18,
  Irrigation: 0.12,
  Weeding: 0.08,
  Pesticides: 0.1,
  Harvesting: 0.12,
  Transport: 0.08,
};

function slugStep(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/\s+/g, '-');
}

function formatRupees(amount) {
  if (!Number.isFinite(amount) || amount <= 0) {
    return '';
  }
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

function thinStepBasis(title, crop) {
  const cropL = crop || 'this crop';
  const map = {
    Crop: `Choose ${cropL} based on your land, season, and available budget.`,
    'Land preparation': `Prepare the field so ${cropL} roots establish evenly; based on soil type and moisture.`,
    Seed: `Select certified seed suited to your district and season for ${cropL}.`,
    'Seed treatment': `Protect seed from early disease/pests before sowing ${cropL}.`,
    Sowing: `Sow at the right time, depth, and spacing for ${cropL} in your season.`,
    Fertilizer: `Match nutrient dose to soil test and ${cropL} crop need (basal + top dress).`,
    Irrigation: `Water based on crop stage, soil moisture, and rainfall for ${cropL}.`,
    Weeding: `Reduce weed competition in early growth of ${cropL}.`,
    Pesticides: `Scout first; spray only when pest/disease pressure justifies it for ${cropL}.`,
    Harvesting: `Harvest ${cropL} at maturity for grain/pod quality and yield.`,
    Transport: `Move produce to mandi or buyer with minimal loss after harvest.`,
  };
  return map[title] || `${title} for ${cropL}.`;
}

function thinStepStats(title, crop, farm) {
  const loc = [farm.town, farm.district, farm.state].filter(Boolean).join(', ') || 'your farm location';
  const acres = farm.acres != null ? `${farm.acres} acre(s)` : 'your acreage';
  const weatherBits = [];
  if (farm.temp != null) weatherBits.push(`temp ~${farm.temp}°C`);
  if (farm.humidity != null) weatherBits.push(`humidity ~${farm.humidity}%`);
  if (farm.rain != null) weatherBits.push(`rain ~${farm.rain} mm`);
  const weather =
    weatherBits.length > 0 ? `Field weather: ${weatherBits.join(', ')}.` : 'Check local forecast before field work.';
  if (title === 'Crop') {
    return `Crop: ${crop || 'TBD'} · Season: ${farm.season || 'current'} · Area: ${acres} · Place: ${loc}.`;
  }
  if (title === 'Land preparation') {
    return `Location soil context: ${loc}. Use local soil test / district soil health card for N-P-K before fertilizing. ${weather}`;
  }
  if (title === 'Fertilizer') {
    return `Location soil context: ${loc}. Dose for ${crop || 'crop'} on ${acres}.`;
  }
  if (title === 'Irrigation') {
    return `${weather} Schedule irrigations by ${(crop || 'crop')} stage on ${acres}.`;
  }
  return `${title} requirements for ${crop || 'crop'} on ${acres} at ${loc}.`;
}

function buildThinPlanDraft(farm, cropHint) {
  const crop = farm.crop || cropHint || 'Crop';
  const hasCrop = Boolean(farm.crop || cropHint);
  const total = Number(farm.budget);
  const milestones = PLAN_STEP_TITLES.map((title, index) => {
    const status = !hasCrop ? (index === 0 ? 'current' : 'upcoming') : index === 0 ? 'done' : index === 1 ? 'current' : 'upcoming';
    const share = PLAN_BUDGET_SHARES[title] || 0;
    const budgetAmount = Number.isFinite(total) && total > 0 && share > 0 ? total * share : null;
    const budgetLabel =
      title === 'Crop' ? '—' : budgetAmount != null ? formatRupees(budgetAmount) : 'Estimate pending';
    const basis = thinStepBasis(title, crop);
    return {
      id: slugStep(title),
      title,
      status,
      detail: basis,
      basis,
      stats: thinStepStats(title, crop, farm),
      budget_estimate: budgetLabel,
      budget_amount: budgetAmount,
      value: title === 'Crop' ? crop : budgetLabel !== '—' ? budgetLabel : '',
    };
  });
  return {
    title: `${crop} plan`,
    description: 'Plan created from your chat. Each step includes why it matters, field stats, and an estimate.',
    crop,
    season: farm.season || '',
    budget: farm.budget != null ? String(farm.budget) : '',
    stage_progress: {
      done_count: hasCrop ? 1 : 0,
      current_step: hasCrop ? 'Land preparation' : 'Crop',
      steps: [...PLAN_STEP_TITLES],
      milestones,
      photo_stages: ['sowing', 'fertilizer', 'irrigation', 'weeding', 'pesticides'],
    },
    photo_stages: ['sowing', 'fertilizer', 'irrigation', 'weeding', 'pesticides'],
  };
}

function buildFusionSummaryFromMessages(messages) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const meta = messages[i]?.metadata;
    if (!meta || typeof meta !== 'object') {
      continue;
    }
    const summary = {};
    const analysis = meta.analysis && typeof meta.analysis === 'object' ? meta.analysis : {};
    if (analysis.crop) {
      summary.crop = analysis.crop;
    }
    if (meta.intent) {
      summary.intent = meta.intent;
    }
    if (analysis.condition) {
      summary.condition = analysis.condition;
    }
    if (analysis.soil) {
      summary.soil = analysis.soil;
    }
    if (analysis.fertilizer) {
      summary.fertilizer = analysis.fertilizer;
    }
    if (meta.advisory && typeof meta.advisory === 'object') {
      summary.advisory = meta.advisory;
      if (meta.advisory.soil) {
        summary.soil = summary.soil || meta.advisory.soil;
      }
      if (meta.advisory.fertilizer) {
        summary.fertilizer = summary.fertilizer || meta.advisory.fertilizer;
      }
      if (meta.advisory.crop) {
        summary.crop = summary.crop || meta.advisory.crop;
      }
    }
    if (Object.keys(summary).length) {
      return summary;
    }
  }
  return {};
}

app.post('/plans/from-chat', async (req, res) => {
  const uuid = typeof req.body?.uuid === 'string' ? req.body.uuid : '';
  const convoid = typeof req.body?.convoid === 'string' ? req.body.convoid : '';
  const pendingKey = typeof req.body?.s3_key === 'string' ? req.body.s3_key : '';
  const cropHint = typeof req.body?.crop === 'string' ? req.body.crop : '';
  const shortUuid = uuid ? `${uuid.slice(0, 8)}…` : '(empty)';
  console.log(
    `[plans/from-chat] start uuid=${shortUuid} convoid=${convoid || '(empty)'} cropHint=${cropHint || '(none)'} s3=${pendingKey ? 'yes' : 'no'}`,
  );
  if (!uuid || !convoid) {
    console.error('[plans/from-chat] 400 missing uuid or convoid');
    res.status(400).json({ error: 'uuid and convoid are required' });
    return;
  }
  try {
    const messages = await listMessages(convoid);
    const history = [];
    for (const item of messages) {
      const content = typeof item.content === 'string' ? item.content.trim() : '';
      if (!content) {
        continue;
      }
      history.push({
        role: item.role === 'llm' || item.role === 'assistant' ? 'assistant' : 'user',
        content: content.slice(0, 1200),
      });
    }
    console.log(
      `[plans/from-chat] messages=${messages.length} historyTurns=${history.length}`,
    );
    const farm = await farmFields(uuid).catch((error) => {
      console.warn(`[plans/from-chat] farm context failed — continuing thin: ${error.message || error}`);
      devError('planning', 'farm context for from-chat failed', error);
      return {};
    });
    console.log(
      `[plans/from-chat] farm crop=${farm.crop || '(none)'} state=${farm.state || '(none)'} acres=${farm.acres ?? '(none)'}`,
    );
    const fusionSummary = buildFusionSummaryFromMessages(messages);
    if (cropHint) {
      fusionSummary.crop = cropHint;
      farm.crop = farm.crop || cropHint;
    }
    let drafted;
    try {
      drafted = await planFromContext({
        conversation_history: history.slice(-16),
        ...farm,
        crop: farm.crop || cropHint || fusionSummary.crop,
        fusion_summary: fusionSummary,
        question: history.filter((t) => t.role === 'user').slice(-1)[0]?.content || '',
      });
      console.log(
        `[plans/from-chat] planner ok title=${drafted?.title || '(none)'} crop=${drafted?.crop || '(none)'}`,
      );
    } catch (error) {
      console.warn(
        `[plans/from-chat] planner failed — using thin plan: ${error.message || error}`,
      );
      devError('planning', 'from-chat planning failed, using thin plan', error);
      drafted = buildThinPlanDraft(farm, cropHint);
    }
    const progress = drafted.stage_progress || {};
    if (!Array.isArray(progress.photo_stages)) {
      progress.photo_stages = drafted.photo_stages || [
        'sowing',
        'fertilizer',
        'irrigation',
        'weeding',
        'pesticides',
      ];
    }
    console.log('[plans/from-chat] calling createPlan…');
    const plan = await createPlan({
      uuid,
      convoid,
      crop: drafted.crop || farm.crop || cropHint || '',
      budget: drafted.budget || '',
      title: drafted.title,
      description: drafted.description,
      season: drafted.season || farm.season || '',
      acres: farm.acres,
      location: {
        state: farm.state,
        district: farm.district,
        town: farm.town,
      },
      weather:
        farm.temp != null
          ? { temp: farm.temp, humidity: farm.humidity, rain: farm.rain }
          : undefined,
      stage_progress: progress,
      pendingKey: pendingKey || undefined,
      stage: 'active',
      status: 'ongoing',
    });
    console.log(`[plans/from-chat] 201 ok pid=${plan.pid} uuid=${shortUuid}`);
    res.status(201).json({
      ...plan,
      plan: toFarmPlan(plan),
      pid: plan.pid,
    });
  } catch (error) {
    const status = error.status || 500;
    console.error(
      `[plans/from-chat] FAIL status=${status} uuid=${uuid} convoid=${convoid} msg=${error.message || error}`,
    );
    if (error.cause) {
      console.error(
        `[plans/from-chat] cause name=${error.cause.name || '?'} msg=${error.cause.message || error.cause}`,
      );
    }
    devError('error', 'POST /plans/from-chat', error);
    res.status(status).json({ error: error.message || 'Could not create plan from chat.' });
  }
});

app.patch('/plans/:pid', async (req, res) => {
  const uuid = typeof req.body?.uuid === 'string' ? req.body.uuid : '';
  const pid = req.params.pid;
  if (!uuid || !pid) {
    res.status(400).json({ error: 'uuid and pid are required' });
    return;
  }
  try {
    const patch = {};
    ['title', 'description', 'crop', 'budget', 'season', 'status', 'stage', 'notes'].forEach((key) => {
      if (typeof req.body?.[key] === 'string') {
        patch[key] = req.body[key];
      }
    });
    if (req.body?.stage_progress && typeof req.body.stage_progress === 'object') {
      patch.stage_progress = req.body.stage_progress;
    }
    const updated = await updatePlan(uuid, pid, patch);
    res.json({ plan: toFarmPlan(updated) });
  } catch (error) {
    devError('error', `PATCH /plans/${pid}`, error);
    res.status(error.status || 500).json({ error: error.message || 'Could not update plan.' });
  }
});

app.post('/plans/:pid/delete', async (req, res) => {
  const uuid =
    typeof req.body?.uuid === 'string'
      ? req.body.uuid
      : typeof req.query.uuid === 'string'
        ? req.query.uuid
        : '';
  const pid = req.params.pid;
  if (!uuid || !pid) {
    res.status(400).json({ error: 'uuid and pid are required' });
    return;
  }
  try {
    await deletePlan(uuid, pid);
    res.json({ ok: true, pid });
  } catch (error) {
    devError('error', `POST /plans/${pid}/delete`, error);
    res.status(error.status || 500).json({ error: error.message || 'Could not delete plan.' });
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
  const stage = normalizePhotoStage(req.body?.stage);
  const pid = req.params.pid;
  if (!uuid || !pendingKey || !pid) {
    res.status(400).json({ error: 'uuid, pid, and s3_key are required' });
    return;
  }
  if (!stage) {
    res.status(400).json({
      error: 'stage must be one of sowing, fertilizer, irrigation, weeding, pesticides',
    });
    return;
  }
  try {
    const plan = await addPlanImage(uuid, pid, pendingKey, stage);
    res.json({ plan: toFarmPlan(plan) });
  } catch (error) {
    devError('error', 'POST /plans/:pid/photos', error);
    res.status(500).json({ error: error.message || 'Could not attach photo.' });
  }
});

app.post('/speech/translate', async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text : '';
  const texts = Array.isArray(req.body?.texts) ? req.body.texts.map(String) : null;
  const languageId = typeof req.body?.languageId === 'string' ? req.body.languageId : 'en';
  const source = typeof req.body?.source === 'string' ? req.body.source : 'en';
  try {
    const count = texts ? texts.length : text ? 1 : 0;
    devLog('translate', `lang=${languageId} source=${source} strings=${count}`);
    if (texts) {
      const translated = await translateMany(texts, languageId, source);
      res.json({ texts: translated, languageId });
      return;
    }
    const translated = await translateText(text, languageId, source);
    res.json({ text: translated, languageId });
  } catch (error) {
    devError('error', 'POST /speech/translate', error);
    res.status(error.status || 500).json({ error: error.message || 'Could not translate.' });
  }
});

app.post('/speech/tts', async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text : '';
  const languageId = typeof req.body?.languageId === 'string' ? req.body.languageId : 'en';
  try {
    const spoken = await synthesizeSpeech(text, languageId);
    res.json(spoken);
  } catch (error) {
    devError('error', 'POST /speech/tts', error);
    res.status(error.status || 500).json({ error: error.message || 'Could not speak.' });
  }
});

app.post('/speech/stt', async (req, res) => {
  const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64 : '';
  const languageId = typeof req.body?.languageId === 'string' ? req.body.languageId : 'en';
  const encoding = typeof req.body?.encoding === 'string' ? req.body.encoding : 'AMR';
  const sampleRateHertz =
    typeof req.body?.sampleRateHertz === 'number' ? req.body.sampleRateHertz : undefined;
  try {
    const result = await recognizeSpeech({
      audioBase64,
      languageId,
      encoding,
      sampleRateHertz,
    });
    res.json(result);
  } catch (error) {
    devError('error', 'POST /speech/stt', error);
    res.status(error.status || 500).json({ error: error.message || 'Could not transcribe.' });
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
