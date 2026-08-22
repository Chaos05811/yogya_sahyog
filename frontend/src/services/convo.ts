import Constants from 'expo-constants';
import * as FileSystem from 'expo-file-system/legacy';

import type { ChatMessage, Conversation } from '../types/chat';
import type { ServerPlan } from './plan';
import { getAskAiCopy } from '../i18n/askAi';
import { getCurrentUserUuid } from './userStore';

export type ServerConvo = {
  uuid: string;
  convoid: string;
  title: string;
  createdat: string;
  updatedat: string;
};

export type ServerMessage = {
  conversation_id: string;
  message_id: string;
  role: 'user' | 'llm';
  content: string;
  created_at: string;
  s3_key?: string;
  /** Presigned HTTPS URL for past chat photos (from GET messages). */
  photo_url?: string;
  metadata?: {
    intent?: string;
    response_type?: string;
    analysis?: { crop?: string; condition?: string };
    can_create_plan?: boolean;
    models_called?: string[];
  };
};

/** Show Create plan only when this reply has advisory / best-crop / disease context. */
export function createPlanActionFromMetadata(
  metadata?: ServerMessage['metadata'],
): ChatMessage['action'] {
  if (!metadata) {
    return undefined;
  }
  if (metadata.can_create_plan === true) {
    return { label: 'Create crop plan', type: 'create-plan' };
  }
  if (metadata.can_create_plan === false) {
    return undefined;
  }
  const intent = metadata.intent || metadata.response_type || '';
  if (
    intent === 'greeting' ||
    intent === 'irrelevant' ||
    intent === 'knowledge' ||
    intent === 'off_topic'
  ) {
    return undefined;
  }
  // Legacy messages without can_create_plan: require planning intent + analysis.
  const planning =
    intent === 'disease' ||
    intent === 'advisory' ||
    intent === 'best_crop' ||
    intent === 'planning' ||
    intent === 'disease_analysis';
  if (planning && (metadata.analysis?.crop || metadata.analysis?.condition || metadata.analysis?.budget)) {
    return { label: 'Create crop plan', type: 'create-plan' };
  }
  return undefined;
}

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

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });
  } catch {
    throw new Error('Could not reach the server. Start the backend and try again.');
  }
  const body = (await response.json().catch(() => ({}))) as {
    error?: string;
    convoid?: string;
    s3_key?: string;
  } & T;
  if (!response.ok) {
    const error = new Error(body.error || 'Request failed.') as Error & {
      convoid?: string;
      s3_key?: string;
    };
    if (typeof body.convoid === 'string' && body.convoid) {
      error.convoid = body.convoid;
    }
    if (typeof body.s3_key === 'string' && body.s3_key) {
      error.s3_key = body.s3_key;
    }
    throw error;
  }
  return body;
}

function pad2(value: number): string {
  return value < 10 ? `0${value}` : `${value}`;
}

function formatChatTime(iso?: string): string {
  const now = iso ? new Date(iso) : new Date();
  if (Number.isNaN(now.getTime())) {
    return '';
  }
  let hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${pad2(minutes)}:${pad2(seconds)} ${ampm}`;
}

/** Parse `2026-08-22T03-21-45-123Z.jpg` from an S3 key into epoch ms. */
export function photoStampMs(s3Key?: string): number | null {
  const name = String(s3Key || '').split('/').pop() || '';
  const match = name.match(/^(\d{4}-\d{2}-\d{2}T\d{2})-(\d{2})-(\d{2})(?:-(\d+))?Z/i);
  if (!match) {
    return null;
  }
  const iso = `${match[1]}:${match[2]}:${match[3]}.${match[4] || '000'}Z`;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

export function greetConversation(id: string, languageId = 'en'): Conversation {
  const timeStr = formatChatTime();
  const copy = getAskAiCopy(languageId);
  return {
    id,
    title: copy.greetingTitle,
    preview: copy.greetingPreview,
    updatedAt: Date.now(),
    messages: [
      {
        id: `greet-${id}`,
        role: 'assistant',
        text: copy.greetingText,
        timestamp: timeStr,
      },
    ],
  };
}

export function isDraftId(id: string): boolean {
  return id.startsWith('draft-');
}

function toUiMessage(msg: ServerMessage, imageUri?: string): ChatMessage {
  return {
    id: msg.message_id,
    role: msg.role === 'llm' ? 'assistant' : 'user',
    text: msg.content || undefined,
    imageUri: msg.role === 'user' ? imageUri : undefined,
    timestamp: formatChatTime(msg.created_at),
    action:
      msg.role === 'llm' ? createPlanActionFromMetadata(msg.metadata) : undefined,
  };
}

/** One photo per s3_key, on the user turn whose created_at is closest to the file stamp. */
function photoByMessageId(
  messages: ServerMessage[],
  imageByKey?: Record<string, string>,
): Map<string, string> {
  const groups = new Map<string, ServerMessage[]>();
  for (const msg of messages) {
    if (msg.role !== 'user') {
      continue;
    }
    const key = typeof msg.s3_key === 'string' ? msg.s3_key.trim() : '';
    if (!key) {
      continue;
    }
    const list = groups.get(key) || [];
    list.push(msg);
    groups.set(key, list);
  }

  const assigned = new Map<string, string>();
  for (const [key, group] of groups) {
    const stamp = photoStampMs(key);
    const winner = group.reduce((best, msg) => {
      if (!stamp) {
        const a = Date.parse(best.created_at) || 0;
        const b = Date.parse(msg.created_at) || 0;
        return b < a ? msg : best;
      }
      const bestDelta = Math.abs((Date.parse(best.created_at) || 0) - stamp);
      const nextDelta = Math.abs((Date.parse(msg.created_at) || 0) - stamp);
      return nextDelta < bestDelta ? msg : best;
    });
    const url =
      (typeof winner.photo_url === 'string' && winner.photo_url.trim()) ||
      imageByKey?.[key] ||
      '';
    if (url) {
      assigned.set(winner.message_id, url);
    }
  }
  return assigned;
}

function sortMessagesByTime(messages: ServerMessage[]): ServerMessage[] {
  return [...messages].sort((a, b) => {
    const ta = Date.parse(a.created_at) || 0;
    const tb = Date.parse(b.created_at) || 0;
    if (ta !== tb) {
      return ta - tb;
    }
    return String(a.message_id || '').localeCompare(String(b.message_id || ''));
  });
}

export function toUiConversation(
  convo: ServerConvo,
  messages: ServerMessage[],
  imageByKey?: Record<string, string>,
  languageId = 'en',
): Conversation {
  const ordered = sortMessagesByTime(messages);
  const photos = photoByMessageId(ordered, imageByKey);
  const uiMessages = ordered.map((msg) => toUiMessage(msg, photos.get(msg.message_id)));
  const last = uiMessages[uiMessages.length - 1];
  const lastPreview =
    last?.text?.slice(0, 45) ||
    (last?.imageUri ? getAskAiCopy(languageId).attachedImage : '') ||
    convo.title;
  return {
    id: convo.convoid,
    title: convo.title || getAskAiCopy(languageId).conversationFallback,
    preview: lastPreview,
    updatedAt: Date.parse(convo.updatedat) || Date.now(),
    messages:
      uiMessages.length > 0
        ? uiMessages
        : greetConversation(convo.convoid, languageId).messages,
  };
}

export async function fetchConversations(): Promise<ServerConvo[]> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    return [];
  }
  const data = await request<{ conversations: ServerConvo[] }>(
    `/conversations?uuid=${encodeURIComponent(uuid)}`,
  );
  return data.conversations || [];
}

export async function deleteConversation(convoid: string): Promise<void> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    throw new Error('NO_USER');
  }
  await request(
    `/conversations/${encodeURIComponent(convoid)}/delete`,
    { method: 'POST', body: JSON.stringify({ uuid }) },
  );
}

export async function fetchMessages(convoid: string): Promise<{
  conversation: ServerConvo;
  messages: ServerMessage[];
}> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    throw new Error('NO_USER');
  }
  return request(
    `/conversations/${encodeURIComponent(convoid)}/messages?uuid=${encodeURIComponent(uuid)}`,
  );
}

export type SendMessageResult = {
  convoid: string;
  title: string;
  user_message: ServerMessage;
  llm_message: ServerMessage;
  answer: string;
  metadata?: ServerMessage['metadata'];
};

function chatBody(uuid: string, input: {
  convoid?: string;
  question: string;
  s3Key?: string;
  intent?: string;
}) {
  const convoid = input.convoid && !isDraftId(input.convoid) ? input.convoid : undefined;
  return JSON.stringify({
    uuid,
    convoid,
    question: input.question,
    s3_key: input.s3Key,
    intent: input.intent,
  });
}

export async function sendConversationMessage(input: {
  convoid?: string;
  question: string;
  s3Key?: string;
  intent?: string;
}): Promise<SendMessageResult> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    throw new Error('NO_USER');
  }
  return request('/conversations/messages', {
    method: 'POST',
    body: chatBody(uuid, input),
  });
}

function parseSseChunk(buffer: string): { events: Array<{ event: string; data: unknown }>; rest: string } {
  const events: Array<{ event: string; data: unknown }> = [];
  let rest = buffer.replace(/\r\n/g, '\n');
  let idx = rest.indexOf('\n\n');
  while (idx !== -1) {
    const raw = rest.slice(0, idx);
    rest = rest.slice(idx + 2);
    let event = 'message';
    const dataLines: string[] = [];
    raw.split('\n').forEach((line) => {
      if (line.startsWith('event:')) {
        event = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    });
    if (dataLines.length) {
      const text = dataLines.join('\n');
      try {
        events.push({ event, data: JSON.parse(text) });
      } catch {
        events.push({ event, data: text });
      }
    }
    idx = rest.indexOf('\n\n');
  }
  return { events, rest };
}

export async function streamConversationMessage(
  input: {
    convoid?: string;
    question: string;
    s3Key?: string;
    intent?: string;
  },
  handlers: {
    onStart?: (data: { convoid: string; user_message: ServerMessage }) => void;
    onToken?: (text: string) => void;
    onDone?: (result: SendMessageResult) => void;
  } = {},
): Promise<SendMessageResult> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    throw new Error('NO_USER');
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let processed = 0;
    let rest = '';
    let result: SendMessageResult | null = null;
    let failed: (Error & { convoid?: string; s3_key?: string }) | null = null;

    const consume = (chunk: string) => {
      const split = parseSseChunk(rest + chunk);
      rest = split.rest;
      for (const item of split.events) {
        const data = item.data as Record<string, unknown>;
        if (item.event === 'start' && handlers.onStart && data) {
          handlers.onStart({
            convoid: String(data.convoid || ''),
            user_message: data.user_message as ServerMessage,
          });
        }
        if (item.event === 'token' && typeof data?.text === 'string') {
          handlers.onToken?.(data.text);
        }
        if (item.event === 'done') {
          result = data as SendMessageResult;
          handlers.onDone?.(result);
        }
        if (item.event === 'error') {
          const error = new Error(String(data?.error || 'Could not send.')) as Error & {
            convoid?: string;
            s3_key?: string;
          };
          if (typeof data?.convoid === 'string') {
            error.convoid = data.convoid;
          }
          if (typeof data?.s3_key === 'string') {
            error.s3_key = data.s3_key;
          }
          failed = error;
        }
      }
    };

    xhr.onprogress = () => {
      const next = xhr.responseText.slice(processed);
      processed = xhr.responseText.length;
      if (next) {
        consume(next);
      }
    };
    xhr.onerror = () => {
      reject(new Error('Could not reach the server. Start the backend and try again.'));
    };
    xhr.onload = () => {
      if (xhr.responseText.length > processed) {
        consume(xhr.responseText.slice(processed));
      }
      if (failed) {
        reject(failed);
        return;
      }
      if (xhr.status >= 400) {
        try {
          const body = JSON.parse(xhr.responseText) as {
            error?: string;
            convoid?: string;
            s3_key?: string;
          };
          const error = new Error(body.error || 'Request failed.') as Error & {
            convoid?: string;
            s3_key?: string;
          };
          error.convoid = body.convoid;
          error.s3_key = body.s3_key;
          reject(error);
        } catch {
          reject(new Error('Request failed.'));
        }
        return;
      }
      if (!result) {
        reject(new Error('The assistant did not finish the reply.'));
        return;
      }
      resolve(result);
    };
    xhr.open('POST', `${apiBaseUrl()}/conversations/messages/stream`);
    xhr.setRequestHeader('Accept', 'text/event-stream');
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.send(chatBody(uuid, input));
  });
}

export async function uploadPhoto(localUri: string, convoid?: string): Promise<string> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    throw new Error('NO_USER');
  }
  const image_base64 = await FileSystem.readAsStringAsync(localUri, {
    encoding: 'base64',
  });
  const mime = localUri.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
  const data = await request<{ s3_key: string }>('/photos', {
    method: 'POST',
    body: JSON.stringify({
      uuid,
      image_base64,
      mime,
      ...(convoid && !isDraftId(convoid) ? { convoid } : {}),
    }),
  });
  return data.s3_key;
}

export async function createPlanFromChat(input: {
  convoid: string;
  s3Key?: string;
  crop?: string;
}): Promise<{ pid: string; plan?: ServerPlan }> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    throw new Error('NO_USER');
  }
  const data = await request<{
    pid?: string;
    plan?: ServerPlan;
  } & Partial<ServerPlan>>('/plans/from-chat', {
    method: 'POST',
    body: JSON.stringify({
      uuid,
      convoid: input.convoid,
      s3_key: input.s3Key,
      crop: input.crop,
    }),
  });
  const pid = data.pid || data.plan?.id || (data as { id?: string }).id || '';
  if (!pid) {
    throw new Error('Plan was created but no id was returned.');
  }
  return { pid, plan: data.plan };
}
