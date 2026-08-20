import {
  getCropName,
  getGrowthStageLabel,
  getMockFertilizerRecommendation,
} from '../data/mockFertilizerRecommendations';
import type { CropGrowthStage, FertilizerRecommendation, NutrientNeedLevel } from '../types/fertilizer';

export { convertAreaToAcres, parsePositiveDecimal } from './financialEstimate';
export { getCropName, getGrowthStageLabel };

export function buildFertilizerRecommendation(
  cropId: string,
  growthStage: CropGrowthStage,
): FertilizerRecommendation {
  // Fallback only — Fertilizer Advice uses POST /fertilizer/recommend (prediction /advisory).
  return getMockFertilizerRecommendation(cropId, growthStage);
}

export function nutrientFillRatio(level: NutrientNeedLevel): number {
  if (level === 'high') {
    return 0.86;
  }
  if (level === 'moderate') {
    return 0.55;
  }
  return 0.28;
}

export function nutrientLevelLabel(level: NutrientNeedLevel): string {
  if (level === 'high') {
    return 'High need';
  }
  if (level === 'moderate') {
    return 'Moderate need';
  }
  return 'Low need';
}

export function inferCropIdFromPlanText(text: string): string | null {
  const haystack = text.toLowerCase();
  const crops = [
    'sugarcane',
    'ground nuts',
    'ground-nuts',
    'oil seeds',
    'oil-seeds',
    'millets',
    'tobacco',
    'barley',
    'pulses',
    'cotton',
    'maize',
    'wheat',
  ];
  const found = crops.find((crop) => haystack.includes(crop));
  if (!found) {
    return null;
  }
  if (found === 'ground nuts' || found === 'ground-nuts') {
    return 'ground-nuts';
  }
  if (found === 'oil seeds' || found === 'oil-seeds') {
    return 'oil-seeds';
  }
  return found;
}

export function formatPlantCount(count: number): string {
  const rounded = Number.isInteger(count) ? String(count) : String(count);
  return `${rounded} ${count === 1 ? 'plant' : 'plants'}`;
}

export function parsePositiveInteger(text: string): number | null {
  const cleaned = text.replace(/,/g, '').trim();
  if (!cleaned) {
    return null;
  }
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value <= 0 || !Number.isInteger(value)) {
    return null;
  }
  return value;
}
