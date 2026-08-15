import AsyncStorage from '@react-native-async-storage/async-storage';

import { PLAN_STORAGE_KEY } from '../constants/app';
import type { FarmPlan } from '../types';

export async function getCurrentPlan(): Promise<FarmPlan | null> {
  const raw = await AsyncStorage.getItem(PLAN_STORAGE_KEY);
  if (!raw) {
    return null;
  }
  return JSON.parse(raw) as FarmPlan;
}

export async function saveCurrentPlan(plan: FarmPlan): Promise<void> {
  await AsyncStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(plan));
}
