import { getCropProfile } from '../data/mockCropCosts';
import type {
  AffordabilityStatus,
  CalculatedCropEstimate,
  CropCostBreakdown,
  LandUnit,
} from '../types/financial';

export const HECTARES_TO_ACRES = 2.47105;

export const BREAKDOWN_ORDER: Array<keyof CropCostBreakdown> = [
  'seeds',
  'fertilizer',
  'irrigation',
  'labour',
  'pestManagement',
  'other',
];

export function convertAreaToAcres(area: number, unit: LandUnit): number {
  if (unit === 'hectare') {
    return area * HECTARES_TO_ACRES;
  }
  return area;
}

export function sumBreakdown(breakdown: CropCostBreakdown): number {
  return BREAKDOWN_ORDER.reduce((total, key) => total + breakdown[key], 0);
}

export function scaleBreakdown(perAcre: CropCostBreakdown, acres: number): CropCostBreakdown {
  return {
    seeds: roundRupees(perAcre.seeds * acres),
    fertilizer: roundRupees(perAcre.fertilizer * acres),
    irrigation: roundRupees(perAcre.irrigation * acres),
    labour: roundRupees(perAcre.labour * acres),
    pestManagement: roundRupees(perAcre.pestManagement * acres),
    other: roundRupees(perAcre.other * acres),
  };
}

export function roundRupees(value: number): number {
  return Math.round(value);
}

export function formatIndianGrouped(value: number): string {
  const abs = Math.abs(roundRupees(value));
  const digits = String(abs);
  if (digits.length <= 3) {
    return digits;
  }
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${lastThree}`;
}

export function formatIndianCurrency(value: number): string {
  const grouped = formatIndianGrouped(value);
  return value < 0 ? `-₹${grouped}` : `₹${grouped}`;
}

export function parsePositiveDecimal(text: string): number | null {
  const cleaned = text.replace(/,/g, '').trim();
  if (!cleaned || !/^\d+(\.\d{0,4})?$/.test(cleaned)) {
    return null;
  }
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }
  return value;
}

export function parseBudgetDigits(digits: string): number | null {
  const cleaned = digits.replace(/\D/g, '');
  if (!cleaned) {
    return null;
  }
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }
  return value;
}

export function calculateBudgetDifference(budget: number, estimatedCost: number): number {
  return roundRupees(budget - estimatedCost);
}

export function determineAffordabilityStatus(
  budget: number,
  estimatedCost: number,
): AffordabilityStatus {
  if (estimatedCost <= 0) {
    return 'comfortable';
  }
  if (budget < estimatedCost) {
    return 'shortfall';
  }
  const bufferRatio = (budget - estimatedCost) / estimatedCost;
  if (bufferRatio < 0.1) {
    return 'manageable';
  }
  return 'comfortable';
}

export function percentagesFromBreakdown(breakdown: CropCostBreakdown): CropCostBreakdown {
  const total = sumBreakdown(breakdown);
  if (total <= 0) {
    return {
      seeds: 0,
      fertilizer: 0,
      irrigation: 0,
      labour: 0,
      pestManagement: 0,
      other: 0,
    };
  }

  const raw = BREAKDOWN_ORDER.map((key) => (breakdown[key] / total) * 100);
  const rounded = raw.map((value) => Math.round(value * 10) / 10);
  const drift = Math.round((100 - rounded.reduce((sum, value) => sum + value, 0)) * 10) / 10;
  rounded[rounded.length - 1] = Math.round((rounded[rounded.length - 1] + drift) * 10) / 10;

  return {
    seeds: rounded[0],
    fertilizer: rounded[1],
    irrigation: rounded[2],
    labour: rounded[3],
    pestManagement: rounded[4],
    other: rounded[5],
  };
}

export function calculateCropEstimate(input: {
  cropId: string;
  area: number;
  unit: LandUnit;
  budget: number;
}): CalculatedCropEstimate {
  const profile = getCropProfile(input.cropId);
  if (!profile) {
    throw new Error('Unknown crop.');
  }

  const areaAcres = convertAreaToAcres(input.area, input.unit);
  const breakdown = scaleBreakdown(profile.costPerAcre, areaAcres);
  const total = sumBreakdown(breakdown);
  const difference = calculateBudgetDifference(input.budget, total);
  const coveragePercent =
    total <= 0 ? 100 : Math.round((input.budget / total) * 1000) / 10;

  return {
    cropId: profile.cropId,
    cropName: profile.cropName,
    areaInput: input.area,
    unit: input.unit,
    areaAcres: Math.round(areaAcres * 10000) / 10000,
    budget: roundRupees(input.budget),
    breakdown,
    percentages: percentagesFromBreakdown(breakdown),
    total,
    difference,
    coveragePercent,
    status: determineAffordabilityStatus(input.budget, total),
    sourceLabel: profile.sourceLabel,
    lastUpdated: profile.lastUpdated,
  };
}
