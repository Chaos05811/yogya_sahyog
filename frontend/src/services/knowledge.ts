import Constants from 'expo-constants';

export type KnowledgeSearchHit = {
  id: string;
  title: string;
  body: string;
  type?: string;
  source?: string;
  distance?: number;
};

export type KnowledgeSearchResult = {
  question: string;
  answer?: string | null;
  results: KnowledgeSearchHit[];
};

export type KnowledgeDetailResult = {
  question: string;
  title?: string;
  summary?: string;
  answer?: string | null;
  results: KnowledgeSearchHit[];
  model?: string | null;
};

export type KnowledgeDetailParams = {
  topic: string;
  title?: string;
  summary?: string;
  classification?: string;
};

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

/** Fast retrieve-only search for the Knowledge list. */
export async function searchKnowledge(question: string): Promise<KnowledgeSearchResult> {
  const q = question.trim();
  if (!q) {
    return { question: '', results: [] };
  }
  const response = await fetch(`${apiBaseUrl()}/knowledge/search`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: q, top_k: 8 }),
  });
  const json = (await response.json().catch(() => ({}))) as {
    question?: string;
    answer?: string | null;
    results?: KnowledgeSearchHit[];
    error?: string;
  };
  if (!response.ok) {
    throw new Error(json.error || 'Could not search knowledge.');
  }
  return {
    question: json.question || q,
    answer: json.answer ?? null,
    results: Array.isArray(json.results) ? json.results : [],
  };
}

/** RAG retrieve-only detail (no LLM) for the Knowledge detail screen. */
export async function fetchKnowledgeDetail(input: {
  topic: string;
  title?: string;
  summary?: string;
}): Promise<KnowledgeDetailResult> {
  const topic = input.topic.trim();
  const title = (input.title || topic).trim();
  if (!topic && !title) {
    throw new Error('topic is required');
  }
  const response = await fetch(`${apiBaseUrl()}/knowledge/detail`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question: topic || title,
      title,
      // Keep summary short — used only as a retrieve hint, not for LLM.
      summary: input.summary?.trim().slice(0, 200) || undefined,
    }),
  });
  const json = (await response.json().catch(() => ({}))) as {
    question?: string;
    title?: string;
    summary?: string;
    answer?: string | null;
    results?: KnowledgeSearchHit[];
    model?: string | null;
    error?: string;
  };
  if (!response.ok) {
    throw new Error(json.error || 'Could not load knowledge detail.');
  }
  return {
    question: json.question || topic || title,
    title: json.title || title,
    summary: json.summary,
    answer: json.answer ?? null,
    results: Array.isArray(json.results) ? json.results : [],
    model: json.model ?? null,
  };
}
