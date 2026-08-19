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
  const crops = ['sugarcane', 'groundnut', 'mustard', 'cotton', 'maize', 'wheat', 'rice'];
  const found = crops.find((crop) => haystack.includes(crop));
  return found ?? null;
}

export function formatCultivatedArea(area: number, unit: 'acre' | 'hectare'): string {
  const rounded = Number.isInteger(area) ? String(area) : String(area);
  if (unit === 'hectare') {
    return `${rounded} ${area === 1 ? 'hectare' : 'hectares'}`;
  }
  return `${rounded} ${area === 1 ? 'acre' : 'acres'}`;
}
