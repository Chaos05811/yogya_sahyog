import AsyncStorage from '@react-native-async-storage/async-storage';

import { PLAN_STORAGE_KEY } from '../constants/app';
import type { FarmPlan } from '../types';

type PlanStore = {
  version: 2;
  currentPlanId: string | null;
  plans: FarmPlan[];
  samplesSeeded: boolean;
};

const SAMPLE_PAST_PLANS: FarmPlan[] = [
  {
    id: 'plan-sample-rabi-2025',
    title: 'Rabi wheat 2025',
    description: 'Wheat on 2 acres with irrigation rounds and a harvest window.',
    status: 'completed',
    createdAt: '2025-11-10T00:00:00.000Z',
    season: 'Rabi 2025',
  },
  {
    id: 'plan-sample-kharif-2025',
    title: 'Kharif groundnut 2025',
    description: 'Groundnut cycle with sowing, pest watch, and harvest notes.',
    status: 'completed',
    createdAt: '2025-06-02T00:00:00.000Z',
    season: 'Kharif 2025',
  },
];

function emptyStore(): PlanStore {
  return {
    version: 2,
    currentPlanId: null,
    plans: [],
    samplesSeeded: false,
  };
}

function withCurrentFlags(store: PlanStore): FarmPlan[] {
  return store.plans.map((plan) => ({
    ...plan,
    status: plan.id === store.currentPlanId ? 'ongoing' : plan.status === 'ongoing' ? 'completed' : plan.status,
  }));
}

async function readStore(): Promise<PlanStore> {
  const raw = await AsyncStorage.getItem(PLAN_STORAGE_KEY);
  if (!raw) {
    return emptyStore();
  }

  try {
    const parsed = JSON.parse(raw) as PlanStore | FarmPlan;

    if (parsed && typeof parsed === 'object' && 'version' in parsed && parsed.version === 2) {
      return parsed;
    }

    if (parsed && typeof parsed === 'object' && 'id' in parsed && 'title' in parsed) {
      const legacy = parsed as { id: string; title: string; description: string; createdAt?: string; season?: string };
      const current: FarmPlan = {
        id: legacy.id,
        title: legacy.title,
        description: legacy.description,
        status: 'ongoing',
        createdAt: legacy.createdAt ?? new Date().toISOString(),
        season: legacy.season,
      };
      const next: PlanStore = {
        version: 2,
        currentPlanId: current.id,
        plans: [current, ...SAMPLE_PAST_PLANS],
        samplesSeeded: true,
      };
      await AsyncStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(next));
      return next;
    }
  } catch {
    return emptyStore();
  }

  return emptyStore();
}

async function writeStore(store: PlanStore): Promise<void> {
  await AsyncStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(store));
}

export async function getAllPlans(): Promise<FarmPlan[]> {
  const store = await readStore();
  const plans = withCurrentFlags(store);
  return [...plans].sort((a, b) => {
    if (a.id === store.currentPlanId) {
      return -1;
    }
    if (b.id === store.currentPlanId) {
      return 1;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export async function getCurrentPlan(): Promise<FarmPlan | null> {
  const store = await readStore();
  if (!store.currentPlanId) {
    return null;
  }
  const plan = store.plans.find((item) => item.id === store.currentPlanId) ?? null;
  return plan ? { ...plan, status: 'ongoing' } : null;
}

export async function getPlanById(planId: string): Promise<FarmPlan | null> {
  const store = await readStore();
  const plan = store.plans.find((item) => item.id === planId) ?? null;
  if (!plan) {
    return null;
  }
  return {
    ...plan,
    status: plan.id === store.currentPlanId ? 'ongoing' : plan.status,
  };
}

export async function saveCurrentPlan(plan: FarmPlan): Promise<void> {
  const store = await readStore();
  const nextPlan: FarmPlan = {
    ...plan,
    status: 'ongoing',
    createdAt: plan.createdAt ?? new Date().toISOString(),
  };
  const without = store.plans.filter((item) => item.id !== nextPlan.id);
  const next: PlanStore = {
    version: 2,
    currentPlanId: nextPlan.id,
    plans: [nextPlan, ...without],
    samplesSeeded: store.samplesSeeded,
  };
  await writeStore(next);
}

export async function addPlan(plan: FarmPlan, makeCurrent = true): Promise<void> {
  if (makeCurrent) {
    await saveCurrentPlan(plan);
    return;
  }
  const store = await readStore();
  await writeStore({
    ...store,
    plans: [plan, ...store.plans.filter((item) => item.id !== plan.id)],
  });
}
