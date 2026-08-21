import Constants from 'expo-constants';

import type { FarmPlan, FarmPlanBudgetBreakdown, FarmPlanBudgetEstimate } from '../types';
import { ensureDefaultCurrentlyWorking } from './planWorking';
import { translateTexts } from './speech';
import { getCurrentUserUuid, getLanguageId } from './userStore';

export type ServerPlan = {
  id: string;
  title: string;
  cropName?: string;
  description: string;
  status: 'ongoing' | 'completed';
  createdAt: string;
  season?: string;
  budget?: string | number;
  budget_estimate?: FarmPlanBudgetEstimate & {
    breakdown?: Partial<FarmPlanBudgetBreakdown>;
  };
  stage_progress?: {
    done_count?: number;
    current_step?: string;
    steps?: unknown[];
    milestones?: unknown[];
    photo_stages?: string[];
  };
  photo_stages?: string[];
  img?: Record<string, string>;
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

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new Error('Could not reach the server. Start the backend and try again.');
  }
  const body = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(body.error || 'Could not load plans.');
  }
  return body;
}

async function request<T>(path: string): Promise<T> {
  return requestJson<T>(path);
}

function asBreakdown(
  raw: Partial<FarmPlanBudgetBreakdown> | undefined,
): FarmPlanBudgetBreakdown | undefined {
  if (!raw) {
    return undefined;
  }
  const seeds = Number(raw.seeds) || 0;
  const fertilizer = Number(raw.fertilizer) || 0;
  const irrigation = Number(raw.irrigation) || 0;
  const labour = Number(raw.labour) || 0;
  const pestManagement = Number(raw.pestManagement) || 0;
  const other = Number(raw.other) || 0;
  if (seeds + fertilizer + irrigation + labour + pestManagement + other <= 0) {
    return undefined;
  }
  return { seeds, fertilizer, irrigation, labour, pestManagement, other };
}

function asFarmPlan(plan: ServerPlan): FarmPlan {
  const estimate = plan.budget_estimate;
  const progress = plan.stage_progress;
  const img = plan.img && typeof plan.img === 'object' ? plan.img : {};
  return {
    id: plan.id,
    title: plan.title,
    cropName: plan.cropName,
    description: plan.description,
    status: plan.status === 'ongoing' ? 'ongoing' : 'completed',
    createdAt: plan.createdAt,
    season: plan.season,
    budget: plan.budget,
    budgetEstimate: estimate
      ? {
          total: Number(estimate.total) || undefined,
          available_budget: Number(estimate.available_budget) || undefined,
          breakdown: asBreakdown(estimate.breakdown),
        }
      : undefined,
    stageProgress: progress
      ? ({
          done_count: Number(progress.done_count) || 0,
          current_step: progress.current_step,
          steps: Array.isArray(progress.steps) ? progress.steps : undefined,
          milestones: Array.isArray(progress.milestones) ? progress.milestones : undefined,
          photo_stages: Array.isArray(progress.photo_stages)
            ? progress.photo_stages.map(String)
            : undefined,
        } as FarmPlan['stageProgress'])
      : undefined,
    photoStages: Array.isArray(plan.photo_stages)
      ? plan.photo_stages.map(String)
      : Array.isArray(progress?.photo_stages)
        ? progress.photo_stages.map(String)
        : undefined,
    photos: img,
  };
}

async function localizePlan(plan: FarmPlan): Promise<FarmPlan> {
  const languageId = await getLanguageId();
  if (languageId === 'en') {
    return plan;
  }
  try {
    const [title, description] = await translateTexts(
      [plan.title || '', plan.description || ''],
      languageId,
      'en',
    );
    return {
      ...plan,
      title: title || plan.title,
      description: description || plan.description,
    };
  } catch {
    return plan;
  }
}

export async function getAllPlans(): Promise<FarmPlan[]> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    return [];
  }
  try {
    const data = await request<{ plans: ServerPlan[] }>(
      `/plans?uuid=${encodeURIComponent(uuid)}`,
    );
    return await Promise.all((data.plans || []).map((plan) => localizePlan(asFarmPlan(plan))));
  } catch {
    return [];
  }
}

export async function getCurrentlyWorkingPlans(): Promise<FarmPlan[]> {
  const plans = await getAllPlans();
  if (plans.length === 0) {
    return [];
  }
  const ongoingIds = plans.filter((plan) => plan.status !== 'completed').map((plan) => plan.id);
  const workingIds = await ensureDefaultCurrentlyWorking(ongoingIds);
  const workingSet = new Set(workingIds);
  return plans
    .filter((plan) => workingSet.has(plan.id))
    .map((plan) => ({ ...plan, isCurrentlyWorking: true }));
}

export async function getCurrentPlan(): Promise<FarmPlan | null> {
  const working = await getCurrentlyWorkingPlans();
  if (working.length > 0) {
    return working[0];
  }
  const plans = await getAllPlans();
  return plans.find((plan) => plan.status === 'ongoing') ?? plans[0] ?? null;
}

export async function getPlanById(planId: string): Promise<FarmPlan | null> {
  const uuid = await getCurrentUserUuid();
  if (!uuid || !planId) {
    return null;
  }
  try {
    const data = await request<{ plan: ServerPlan }>(
      `/plans/${encodeURIComponent(planId)}?uuid=${encodeURIComponent(uuid)}`,
    );
    return data.plan ? localizePlan(asFarmPlan(data.plan)) : null;
  } catch {
    const plans = await getAllPlans();
    return plans.find((plan) => plan.id === planId) ?? null;
  }
}

export async function saveCurrentPlan(_plan: FarmPlan): Promise<void> {
  // Plans are stored on the server; local writes are no longer used for the list.
}

export async function addPlan(_plan: FarmPlan, _makeCurrent = true): Promise<void> {
  // Plans are stored on the server; local writes are no longer used for the list.
}

/** Upload a local photo and attach it to a plan stage (sowing, fertilizer, …). */
export async function addPlanStagePhoto(input: {
  planId: string;
  stageId: string;
  localUri: string;
}): Promise<FarmPlan> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    throw new Error('NO_USER');
  }
  const { uploadPhoto } = await import('./convo');
  const s3Key = await uploadPhoto(input.localUri);
  const data = await requestJson<{ plan: ServerPlan }>(
    `/plans/${encodeURIComponent(input.planId)}/photos`,
    {
      method: 'POST',
      body: JSON.stringify({
        uuid,
        s3_key: s3Key,
        stage: input.stageId,
      }),
    },
  );
  return asFarmPlan(data.plan);
}

/** Mark a season-flow step done or not done; persists `stage_progress`. */
export async function updatePlanStepDone(input: {
  plan: FarmPlan;
  stepId: string;
  done: boolean;
}): Promise<FarmPlan> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    throw new Error('NO_USER');
  }

  const { getPlanWorkSteps } = await import('../data/mockPlanJourney');
  const workSteps = getPlanWorkSteps(input.plan);
  const index = workSteps.findIndex((step) => step.id === input.stepId);
  if (index < 0) {
    throw new Error('That plan step was not found.');
  }

  // Sequential progress: done_count = how many leading steps are complete.
  let doneCount = 0;
  for (let i = 0; i < workSteps.length; i += 1) {
    if (workSteps[i].status === 'done') {
      doneCount = i + 1;
    } else {
      break;
    }
  }
  if (input.done) {
    doneCount = Math.max(doneCount, index + 1);
  } else {
    doneCount = Math.min(doneCount, index);
  }

  const titles = workSteps.map((step) => step.title);
  const allDone = doneCount >= workSteps.length;
  const currentStep = allDone ? undefined : titles[doneCount];
  const milestones = workSteps.map((step, i) => ({
    id: step.id,
    title: step.title,
    status: (i < doneCount ? 'done' : i === doneCount ? 'current' : 'upcoming') as
      | 'done'
      | 'current'
      | 'upcoming',
    detail: step.detail,
    basis: step.basis,
    stats: step.stats,
    budget_estimate: step.budgetEstimate,
    value: step.value,
  }));

  const stage_progress = {
    ...(input.plan.stageProgress || {}),
    done_count: doneCount,
    current_step: currentStep,
    steps: titles,
    milestones,
    photo_stages:
      input.plan.stageProgress?.photo_stages ||
      input.plan.photoStages ||
      ['sowing', 'fertilizer', 'irrigation', 'weeding', 'pesticides'],
  };

  const body: Record<string, unknown> = {
    uuid,
    stage_progress,
  };
  if (allDone) {
    body.status = 'completed';
    body.stage = 'completed';
  } else if (input.plan.status === 'completed') {
    body.status = 'ongoing';
    body.stage = 'active';
  }

  const data = await requestJson<{ plan: ServerPlan }>(
    `/plans/${encodeURIComponent(input.plan.id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(body),
    },
  );
  return asFarmPlan(data.plan);
}

function formatSpendDetail(item?: string, quantity?: string): string | undefined {
  const bits = [item?.trim(), quantity?.trim()].filter(Boolean);
  return bits.length ? bits.join(' · ') : undefined;
}

function formatSpendValue(spent?: number, fallback?: string): string | undefined {
  if (typeof spent === 'number' && Number.isFinite(spent) && spent >= 0) {
    return `₹${Math.round(spent).toLocaleString('en-IN')}`;
  }
  return fallback;
}

/** Save how much was spent and on what for one plan step. */
export async function updatePlanStepSpend(input: {
  plan: FarmPlan;
  stepId: string;
  spent?: number | null;
  item?: string | null;
  quantity?: string | null;
}): Promise<FarmPlan> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    throw new Error('NO_USER');
  }

  const { getPlanWorkSteps } = await import('../data/mockPlanJourney');
  const workSteps = getPlanWorkSteps(input.plan);
  const index = workSteps.findIndex((step) => step.id === input.stepId);
  if (index < 0) {
    throw new Error('That plan step was not found.');
  }

  const spentRaw = input.spent;
  const spent =
    spentRaw == null || spentRaw === ('' as unknown)
      ? undefined
      : Number(spentRaw);
  const spentValue =
    typeof spent === 'number' && Number.isFinite(spent) && spent >= 0 ? spent : undefined;
  const item = (input.item || '').trim() || undefined;
  const quantity = (input.quantity || '').trim() || undefined;

  const milestones = workSteps.map((step, i) => {
    if (i !== index) {
      return {
        id: step.id,
        title: step.title,
        status: step.status,
        detail: step.detail,
        value: step.value,
        spent: step.spent,
        item: step.item,
        quantity: step.quantity,
      };
    }
    const detail = formatSpendDetail(item, quantity) || step.detail;
    const value = formatSpendValue(spentValue, step.value);
    return {
      id: step.id,
      title: step.title,
      status: step.status,
      detail,
      value,
      spent: spentValue,
      item,
      quantity,
    };
  });

  const titles = workSteps.map((step) => step.title);
  const doneCount = Number(input.plan.stageProgress?.done_count) || 0;
  const stage_progress = {
    ...(input.plan.stageProgress || {}),
    done_count: doneCount,
    current_step: input.plan.stageProgress?.current_step,
    steps: titles,
    milestones,
    photo_stages:
      input.plan.stageProgress?.photo_stages ||
      input.plan.photoStages ||
      ['sowing', 'fertilizer', 'irrigation', 'weeding', 'pesticides'],
  };

  const data = await requestJson<{ plan: ServerPlan }>(
    `/plans/${encodeURIComponent(input.plan.id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ uuid, stage_progress }),
    },
  );
  return asFarmPlan(data.plan);
}

/** Permanently delete a crop plan for the current farmer. */
export async function deletePlan(planId: string): Promise<void> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    throw new Error('NO_USER');
  }
  if (!planId) {
    throw new Error('Plan id is required.');
  }
  await requestJson<{ ok?: boolean }>(`/plans/${encodeURIComponent(planId)}/delete`, {
    method: 'POST',
    body: JSON.stringify({ uuid }),
  });
  try {
    const { setPlanCurrentlyWorking } = await import('./planWorking');
    await setPlanCurrentlyWorking(planId, false);
  } catch {
    // local working flag is best-effort
  }
}
