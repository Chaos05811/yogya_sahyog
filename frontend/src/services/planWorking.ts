import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'yogya.plans.currentlyWorking';

async function readIds(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map((id) => String(id)).filter(Boolean);
  } catch {
    return [];
  }
}

async function writeIds(ids: string[]): Promise<void> {
  const unique = [...new Set(ids.filter(Boolean))];
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(unique));
}

export async function getCurrentlyWorkingPlanIds(): Promise<string[]> {
  return readIds();
}

/** Mark or unmark a plan as the farmer's currently working plan. */
export async function setPlanCurrentlyWorking(
  planId: string,
  working: boolean,
): Promise<string[]> {
  const current = await readIds();
  const next = working
    ? current.includes(planId)
      ? current
      : [...current, planId]
    : current.filter((id) => id !== planId);
  await writeIds(next);
  return next;
}

/**
 * If nothing is flagged yet, treat the first ongoing plan as currently working
 * so the list has a sensible default.
 */
export async function ensureDefaultCurrentlyWorking(
  planIdsOngoing: string[],
): Promise<string[]> {
  const current = await readIds();
  if (current.length > 0 || planIdsOngoing.length === 0) {
    return current;
  }
  const seeded = [planIdsOngoing[0]];
  await writeIds(seeded);
  return seeded;
}
