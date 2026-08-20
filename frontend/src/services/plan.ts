import Constants from 'expo-constants';

import type { FarmPlan, FarmPlanBudgetBreakdown, FarmPlanBudgetEstimate } from '../types';
import { ensureDefaultCurrentlyWorking } from './planWorking';
import { getCurrentUserUuid } from './userStore';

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
    steps?: string[];
  };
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

async function request<T>(path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}${path}`, {
      headers: { Accept: 'application/json' },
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
      ? {
          done_count: Number(progress.done_count) || 0,
          current_step: progress.current_step,
          steps: Array.isArray(progress.steps) ? progress.steps.map(String) : undefined,
        }
      : undefined,
  };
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
    return (data.plans || []).map(asFarmPlan);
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
    return data.plan ? asFarmPlan(data.plan) : null;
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
