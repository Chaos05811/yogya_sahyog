/**
 * These values are frontend demonstration estimates and must later be replaced
 * with location-, season- and government-data-based costs.
 *
 * They are not official, live, or guaranteed cultivation costs.
 */
import type { CropCostProfile } from '../types/financial';

const SOURCE = 'Demonstration cultivation-cost data';
const UPDATED = '2026-06-01';

export const MOCK_CROP_COSTS: CropCostProfile[] = [
  {
    cropId: 'rice',
    cropName: 'Rice',
    sourceLabel: SOURCE,
    lastUpdated: UPDATED,
    costPerAcre: {
      seeds: 2500,
      fertilizer: 6500,
      irrigation: 4200,
      labour: 11800,
      pestManagement: 3400,
      other: 2600,
    },
  },
  {
    cropId: 'wheat',
    cropName: 'Wheat',
    sourceLabel: SOURCE,
    lastUpdated: UPDATED,
    costPerAcre: {
      seeds: 1800,
      fertilizer: 5400,
      irrigation: 2400,
      labour: 9200,
      pestManagement: 2100,
      other: 2100,
    },
  },
  {
    cropId: 'cotton',
    cropName: 'Cotton',
    sourceLabel: SOURCE,
    lastUpdated: UPDATED,
    costPerAcre: {
      seeds: 4200,
      fertilizer: 7800,
      irrigation: 5100,
      labour: 15200,
      pestManagement: 6100,
      other: 3100,
    },
  },
  {
    cropId: 'maize',
    cropName: 'Maize',
    sourceLabel: SOURCE,
    lastUpdated: UPDATED,
    costPerAcre: {
      seeds: 2200,
      fertilizer: 6100,
      irrigation: 3100,
      labour: 10400,
      pestManagement: 2700,
      other: 2000,
    },
  },
  {
    cropId: 'groundnut',
    cropName: 'Groundnut',
    sourceLabel: SOURCE,
    lastUpdated: UPDATED,
    costPerAcre: {
      seeds: 5200,
      fertilizer: 4400,
      irrigation: 2600,
      labour: 11200,
      pestManagement: 3300,
      other: 2300,
    },
  },
  {
    cropId: 'mustard',
    cropName: 'Mustard',
    sourceLabel: SOURCE,
    lastUpdated: UPDATED,
    costPerAcre: {
      seeds: 1600,
      fertilizer: 3900,
      irrigation: 1900,
      labour: 7600,
      pestManagement: 2200,
      other: 1800,
    },
  },
  {
    cropId: 'sugarcane',
    cropName: 'Sugarcane',
    sourceLabel: SOURCE,
    lastUpdated: UPDATED,
    costPerAcre: {
      seeds: 8200,
      fertilizer: 9100,
      irrigation: 7400,
      labour: 18400,
      pestManagement: 4600,
      other: 3900,
    },
  },
];

export function getCropProfile(cropId: string): CropCostProfile | undefined {
  return MOCK_CROP_COSTS.find((crop) => crop.cropId === cropId);
}
