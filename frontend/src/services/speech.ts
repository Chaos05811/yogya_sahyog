import Constants from 'expo-constants';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

import { getLanguageId } from './userStore';

function apiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
  if (fromEnv) {
    return fromEnv;
  }
  const hostUri = Constants.expoConfig?.hostUri ?? '';
  const host = hostUri.split(':')[0];
  if (host && host !== 'localhost' && host !== '127.0.0.1') {
    return `http://${host}:3001`;
  }
  return 'http://127.0.0.1:3001';
}

async function postJson<T>(path: string, body: Record<string, unknown>): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}${path}`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Could not reach the server. Start the backend and try again.');
  }
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || 'Speech request failed.');
  }
  return data;
}

/** Translate English backend text into the farmer’s app language. */
export async function translateText(
  text: string,
  languageId?: string,
  source = 'en',
): Promise<string> {
  const lang = languageId || (await getLanguageId());
  const trimmed = String(text || '').trim();
  if (!trimmed || lang === 'en') {
    return trimmed;
  }
  const data = await postJson<{ text?: string }>('/speech/translate', {
    text: trimmed,
    languageId: lang,
    source,
  });
  return String(data.text || trimmed);
}

export async function translateTexts(
  texts: string[],
  languageId?: string,
  source = 'en',
): Promise<string[]> {
  const lang = languageId || (await getLanguageId());
  if (!texts.length || lang === 'en') {
    return texts.map(String);
  }
  console.log(`[translate] POST /speech/translate lang=${lang} strings=${texts.length}`);
  const data = await postJson<{ texts?: string[] }>('/speech/translate', {
    texts,
    languageId: lang,
    source,
  });
  return Array.isArray(data.texts) ? data.texts.map(String) : texts.map(String);
}

let speakingSound: Audio.Sound | null = null;

export async function stopSpeaking(): Promise<void> {
  if (speakingSound) {
    try {
      await speakingSound.stopAsync();
      await speakingSound.unloadAsync();
    } catch {
      // ignore
    }
    speakingSound = null;
  }
}

/** Speak text with Google TTS (language-aware). */
export async function speakText(text: string, languageId?: string): Promise<void> {
  const trimmed = String(text || '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .trim();
  if (!trimmed) {
    return;
  }
  const lang = languageId || (await getLanguageId());
  await stopSpeaking();
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
    staysActiveInBackground: false,
    shouldDuckAndroid: true,
    playThroughEarpieceAndroid: false,
  });
  const data = await postJson<{ audioBase64?: string; mimeType?: string }>('/speech/tts', {
    text: trimmed.slice(0, 4500),
    languageId: lang,
  });
  if (!data.audioBase64) {
    throw new Error('No audio returned.');
  }
  const fileUri = `${FileSystem.cacheDirectory}ys-tts-${Date.now()}.mp3`;
  await FileSystem.writeAsStringAsync(fileUri, data.audioBase64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const { sound } = await Audio.Sound.createAsync(
    { uri: fileUri },
    { shouldPlay: true },
  );
  speakingSound = sound;
  await new Promise<void>((resolve, reject) => {
    sound.setOnPlaybackStatusUpdate((status) => {
      if (!status.isLoaded) {
        if ('error' in status && status.error) {
          reject(new Error(String(status.error)));
        }
        return;
      }
      if (status.didJustFinish) {
        void stopSpeaking().finally(() => resolve());
      }
    });
  });
}

type RecordingSession = {
  recording: Audio.Recording;
  encoding: string;
  sampleRateHertz?: number;
};

let activeRecording: RecordingSession | null = null;

function recordingOptions(): Audio.RecordingOptions {
  if (Platform.OS === 'ios') {
    return {
      isMeteringEnabled: true,
      android: {
        extension: '.amr',
        outputFormat: Audio.AndroidOutputFormat.AMR_NB,
        audioEncoder: Audio.AndroidAudioEncoder.AMR_NB,
        sampleRate: 8000,
        numberOfChannels: 1,
        bitRate: 12200,
      },
      ios: {
        extension: '.wav',
        audioQuality: Audio.IOSAudioQuality.HIGH,
        sampleRate: 16000,
        numberOfChannels: 1,
        bitRate: 128000,
        linearPCMBitDepth: 16,
        linearPCMIsBigEndian: false,
        linearPCMIsFloat: false,
        outputFormat: Audio.IOSOutputFormat.LINEARPCM,
      },
      web: {
        mimeType: 'audio/webm',
        bitsPerSecond: 128000,
      },
    };
  }
  return {
    isMeteringEnabled: true,
    android: {
      extension: '.amr',
      outputFormat: Audio.AndroidOutputFormat.AMR_NB,
      audioEncoder: Audio.AndroidAudioEncoder.AMR_NB,
      sampleRate: 8000,
      numberOfChannels: 1,
      bitRate: 12200,
    },
    ios: {
      extension: '.wav',
      audioQuality: Audio.IOSAudioQuality.HIGH,
      sampleRate: 16000,
      numberOfChannels: 1,
      bitRate: 128000,
      linearPCMBitDepth: 16,
      linearPCMIsBigEndian: false,
      linearPCMIsFloat: false,
      outputFormat: Audio.IOSOutputFormat.LINEARPCM,
    },
    web: {
      mimeType: 'audio/webm',
      bitsPerSecond: 128000,
    },
  };
}

export async function startVoiceListening(): Promise<void> {
  if (activeRecording) {
    return;
  }
  await stopSpeaking();
  const permission = await Audio.requestPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Microphone permission is required for voice input.');
  }
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: true,
    playsInSilentModeIOS: true,
    staysActiveInBackground: false,
    shouldDuckAndroid: true,
    playThroughEarpieceAndroid: false,
  });
  const recording = new Audio.Recording();
  const options = recordingOptions();
  await recording.prepareToRecordAsync(options);
  await recording.startAsync();
  activeRecording = {
    recording,
    encoding: Platform.OS === 'ios' ? 'LINEAR16' : 'AMR',
    sampleRateHertz: Platform.OS === 'ios' ? 16000 : 8000,
  };
}

export async function stopVoiceListening(languageId?: string): Promise<string> {
  if (!activeRecording) {
    return '';
  }
  const session = activeRecording;
  activeRecording = null;
  try {
    await session.recording.stopAndUnloadAsync();
  } catch {
    // still try to read uri
  }
  const uri = session.recording.getURI();
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
    staysActiveInBackground: false,
    shouldDuckAndroid: true,
    playThroughEarpieceAndroid: false,
  });
  if (!uri) {
    throw new Error('No audio was captured.');
  }
  const audioBase64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const lang = languageId || (await getLanguageId());
  const data = await postJson<{ transcript?: string }>('/speech/stt', {
    audioBase64,
    languageId: lang,
    encoding: session.encoding,
    sampleRateHertz: session.sampleRateHertz,
  });
  return String(data.transcript || '').trim();
}

export async function cancelVoiceListening(): Promise<void> {
  if (!activeRecording) {
    return;
  }
  const session = activeRecording;
  activeRecording = null;
  try {
    await session.recording.stopAndUnloadAsync();
  } catch {
    // ignore
  }
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
  });
}

export function isVoiceListening(): boolean {
  return Boolean(activeRecording);
}
