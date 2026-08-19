export type LandUnit = 'acre' | 'hectare';

export type AffordabilityStatus = 'comfortable' | 'manageable' | 'shortfall';

export type CropCostBreakdown = {
  seeds: number;
  fertilizer: number;
  irrigation: number;
  labour: number;
  pestManagement: number;
  other: number;
};

export type BreakdownCategory = keyof CropCostBreakdown;

export type CropCostProfile = {
  cropId: string;
  cropName: string;
  costPerAcre: CropCostBreakdown;
  sourceLabel: string;
  lastUpdated: string;
};

export type FinancialSupportDraft = {
  cropId: string;
  areaText: string;
  unit: LandUnit;
  budgetDigits: string;
};

export type CalculatedCropEstimate = {
  cropId: string;
  cropName: string;
  areaInput: number;
  unit: LandUnit;
  areaAcres: number;
  budget: number;
  breakdown: CropCostBreakdown;
  percentages: CropCostBreakdown;
  total: number;
  difference: number;
  coveragePercent: number;
  status: AffordabilityStatus;
  sourceLabel: string;
  lastUpdated: string;
};

export type GovernmentSchemeFilterParams = {
  cropId?: string;
  cropName?: string;
  areaAcres?: number;
  estimatedCost?: number;
  budget?: number;
  shortfall?: number;
  placeName?: string;
  source?: 'financial-support';
};
