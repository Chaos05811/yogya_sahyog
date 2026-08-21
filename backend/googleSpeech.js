/**
 * Google Cloud Speech / Translate helpers (API key stays on the server).
 * Uses GOOGLE_API_KEY for Translate, TTS, and STT.
 */
function getGoogleApiKey() {
  return String(process.env.GOOGLE_API_KEY || '').trim();
}

const LANG = {
  en: { translate: 'en', speech: 'en-IN', tts: 'en-IN' },
  hi: { translate: 'hi', speech: 'hi-IN', tts: 'hi-IN' },
  gu: { translate: 'gu', speech: 'gu-IN', tts: 'gu-IN' },
};

function langPack(languageId) {
  const id = String(languageId || 'en').toLowerCase().slice(0, 2);
  return LANG[id] || LANG.en;
}

function assertKey() {
  if (!getGoogleApiKey()) {
    const error = new Error(
      'GOOGLE_API_KEY is not configured on the server (required for translate, TTS, STT).',
    );
    error.status = 503;
    throw error;
  }
}

async function googleJson(url, body) {
  assertKey();
  const key = getGoogleApiKey();
  const response = await fetch(`${url}?key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail =
      data?.error?.message ||
      data?.error?.status ||
      `Google API failed (${response.status})`;
    const error = new Error(detail);
    error.status = 502;
    throw error;
  }
  return data;
}

async function translateText(text, languageId, source = 'en') {
  const trimmed = String(text || '').trim();
  if (!trimmed) {
    return '';
  }
  const pack = langPack(languageId);
  const target = pack.translate;
  if (target === 'en' && (!source || source === 'en')) {
    return trimmed;
  }
  if (source && source !== 'auto' && target === source) {
    return trimmed;
  }
  const body = {
    q: trimmed,
    target,
    format: 'text',
  };
  if (source && source !== 'auto') {
    body.source = source;
  }
  const data = await googleJson('https://translation.googleapis.com/language/translate/v2', body);
  const translated = data?.data?.translations?.[0]?.translatedText;
  return translated ? String(translated) : trimmed;
}

async function translateMany(texts, languageId, source = 'en') {
  const list = (Array.isArray(texts) ? texts : []).map((t) => String(t || ''));
  if (!list.length || languageId === 'en' || langPack(languageId).translate === 'en') {
    return list;
  }
  const nonEmpty = list.map((t, i) => ({ i, t: t.trim() })).filter((x) => x.t);
  if (!nonEmpty.length) {
    return list;
  }
  const data = await googleJson('https://translation.googleapis.com/language/translate/v2', {
    q: nonEmpty.map((x) => x.t),
    target: langPack(languageId).translate,
    source: source === 'auto' ? undefined : source,
    format: 'text',
  });
  const out = [...list];
  const translations = data?.data?.translations || [];
  nonEmpty.forEach((item, idx) => {
    const next = translations[idx]?.translatedText;
    if (next) {
      out[item.i] = String(next);
    }
  });
  return out;
}

async function synthesizeSpeech(text, languageId) {
  const trimmed = String(text || '').trim();
  if (!trimmed) {
    const error = new Error('Nothing to speak.');
    error.status = 400;
    throw error;
  }
  const pack = langPack(languageId);
  const data = await googleJson('https://texttospeech.googleapis.com/v1/text:synthesize', {
    input: { text: trimmed.slice(0, 4500) },
    voice: {
      languageCode: pack.tts,
      ssmlGender: 'FEMALE',
    },
    audioConfig: {
      audioEncoding: 'MP3',
      speakingRate: 0.95,
    },
  });
  const audioContent = data?.audioContent;
  if (!audioContent) {
    const error = new Error('No audio returned from text-to-speech.');
    error.status = 502;
    throw error;
  }
  return {
    audioBase64: String(audioContent),
    mimeType: 'audio/mpeg',
    languageCode: pack.tts,
  };
}

async function recognizeSpeech({ audioBase64, languageId, encoding, sampleRateHertz }) {
  const content = String(audioBase64 || '').replace(/^data:[^;]+;base64,/, '');
  if (!content) {
    const error = new Error('Audio is required.');
    error.status = 400;
    throw error;
  }
  const pack = langPack(languageId);
  const enc = String(encoding || 'AMR').toUpperCase();
  const config = {
    languageCode: pack.speech,
    enableAutomaticPunctuation: true,
    model: 'default',
  };
  if (enc === 'LINEAR16' || enc === 'WAV') {
    config.encoding = 'LINEAR16';
    config.sampleRateHertz = Number(sampleRateHertz) || 16000;
  } else if (enc === 'AMR' || enc === 'AMR_NB') {
    config.encoding = 'AMR';
    config.sampleRateHertz = Number(sampleRateHertz) || 8000;
  } else if (enc === 'AMR_WB') {
    config.encoding = 'AMR_WB';
    config.sampleRateHertz = Number(sampleRateHertz) || 16000;
  } else if (enc === 'OGG_OPUS' || enc === 'WEBM_OPUS') {
    config.encoding = enc === 'WEBM_OPUS' ? 'WEBM_OPUS' : 'OGG_OPUS';
    if (sampleRateHertz) {
      config.sampleRateHertz = Number(sampleRateHertz);
    }
  } else {
    config.encoding = 'ENCODING_UNSPECIFIED';
  }

  const data = await googleJson('https://speech.googleapis.com/v1/speech:recognize', {
    config,
    audio: { content },
  });
  const alt = data?.results?.[0]?.alternatives?.[0];
  const transcript = String(alt?.transcript || '').trim();
  return {
    transcript,
    confidence: typeof alt?.confidence === 'number' ? alt.confidence : null,
    languageCode: pack.speech,
  };
}

module.exports = {
  translateText,
  translateMany,
  synthesizeSpeech,
  recognizeSpeech,
  langPack,
};
