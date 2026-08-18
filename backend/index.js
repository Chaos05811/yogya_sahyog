const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');
const { createUser, updateLocation, TABLE, REGION } = require('./usersStore');

const serviceAccountPath = path.join(__dirname, 'serviceAccount.json');

try {
  // eslint-disable-next-line import/no-dynamic-require, global-require
  const serviceAccount = require(serviceAccountPath);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
} catch (error) {
  console.error(
    'Missing backend/serviceAccount.json. Add the Firebase Admin key (gitignored) and restart.',
  );
  process.exit(1);
}

const app = express();
app.use(cors());
app.use(express.json());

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
    res.json({
      uid: decoded.uid,
      email: decoded.email ?? null,
      name: decoded.name ?? null,
    });
  } catch {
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
    res.status(500).json({ error: error.message || 'Could not create farmer profile.' });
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
    const updated = await updateLocation(uuid, { coordinate, area });
    res.json(updated);
  } catch (error) {
    const message = error.message || 'Could not save land location.';
    const status = message.includes('not found') ? 404 : 500;
    res.status(status).json({ error: message });
  }
});

const port = Number(process.env.PORT) || 3001;
app.listen(port, '0.0.0.0', () => {
  console.log(`Yogya Sahyog backend listening on 0.0.0.0:${port}`);
  console.log(`DynamoDB table "${TABLE}" in ${REGION}`);
});
