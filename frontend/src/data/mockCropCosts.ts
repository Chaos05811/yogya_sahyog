/**
 * Crops available in the prediction-model dataset (crop_profile.csv).
 * Dropdowns must only offer these — no crops outside the trained set.
 *
 * costPerAcre shares are indicative for UI fallbacks; live estimates use the budget model.
 */
import type { CropCostProfile } from '../types/financial';

const SOURCE = 'Dataset crop profile';
const UPDATED = '2026-08-01';

/** Exact model crop names from YS!/prediction model/data/lookups/crop_profile.csv */
export const DATASET_CROPS = [
  { cropId: 'barley', cropName: 'Barley', modelName: 'Barley', totalCost: 17697 },
  { cropId: 'cotton', cropName: 'Cotton', modelName: 'Cotton', totalCost: 49933 },
  { cropId: 'ground-nuts', cropName: 'Ground Nuts', modelName: 'Ground Nuts', totalCost: 39118 },
  { cropId: 'maize', cropName: 'Maize', modelName: 'Maize', totalCost: 19949 },
  { cropId: 'millets', cropName: 'Millets', modelName: 'Millets', totalCost: 16421 },
  { cropId: 'oil-seeds', cropName: 'Oil seeds', modelName: 'Oil seeds', totalCost: 22737 },
  { cropId: 'pulses', cropName: 'Pulses', modelName: 'Pulses', totalCost: 20882 },
  { cropId: 'sugarcane', cropName: 'Sugarcane', modelName: 'Sugarcane', totalCost: 79858 },
  { cropId: 'tobacco', cropName: 'Tobacco', modelName: 'Tobacco', totalCost: 57175 },
  { cropId: 'wheat', cropName: 'Wheat', modelName: 'Wheat', totalCost: 24865 },
] as const;

function splitCost(total: number) {
  const seeds = Math.round(total * 0.1);
  const fertilizer = Math.round(total * 0.22);
  const irrigation = Math.round(total * 0.12);
  const labour = Math.round(total * 0.38);
  const pestManagement = Math.round(total * 0.1);
  const other = Math.max(0, total - seeds - fertilizer - irrigation - labour - pestManagement);
  return { seeds, fertilizer, irrigation, labour, pestManagement, other };
}

export const MOCK_CROP_COSTS: CropCostProfile[] = DATASET_CROPS.map((crop) => ({
  cropId: crop.cropId,
  cropName: crop.cropName,
  sourceLabel: SOURCE,
  lastUpdated: UPDATED,
  costPerAcre: splitCost(crop.totalCost),
}));

export function getCropProfile(cropId: string): CropCostProfile | undefined {
  return MOCK_CROP_COSTS.find((crop) => crop.cropId === cropId);
}

export function getModelCropName(cropId: string): string | undefined {
  return DATASET_CROPS.find((crop) => crop.cropId === cropId)?.modelName;
}
