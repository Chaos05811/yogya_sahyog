export type CropGrowthStage =
  | 'before-sowing'
  | 'germination'
  | 'vegetative'
  | 'flowering'
  | 'fruiting';

export type FertilizerAreaSource = 'saved' | 'map';

export type NutrientNeedLevel = 'low' | 'moderate' | 'high';

export type NutrientCode = 'N' | 'P' | 'K';

export type NutrientNeed = {
  code: NutrientCode;
  name: string;
  level: NutrientNeedLevel;
  explanation: string;
  /** Hyper-local soil available nutrient (kg/ha). */
  availableKgHa?: number | null;
  /** Crop profile required nutrient (kg/ha). */
  requiredKgHa?: number | null;
  /** required − available (positive = shortfall). */
  gapKgHa?: number | null;
  /** Model recommended fertilizer nutrient dose (kg/ha). */
  recommendedKgHa?: number | null;
  unit?: string;
};

export type TimelineStep = {
  id: string;
  timing: string;
  title: string;
  description: string;
  state: 'current' | 'upcoming' | 'done';
};

export type OrganicAlternative = {
  id: string;
  name: string;
  benefit: string;
  supports: string;
  applicationStage: string;
  caution: string;
  icon: 'leaf-outline' | 'nutrition-outline' | 'flower-outline' | 'water-outline';
};

export type RecommendedFertilizer = {
  name: string;
  grade: string;
  dose: string;
  note: string;
};

export type FertilizerRecommendation = {
  cropId: string;
  cropName: string;
  growthStage: CropGrowthStage;
  summary: string;
  nutrients: NutrientNeed[];
  fertilizer: RecommendedFertilizer;
  timeline: TimelineStep[];
  precautions: string[];
  placeLabel?: string;
  soil?: {
    available_n_kg_ha?: number | null;
    available_p_kg_ha?: number | null;
    available_k_kg_ha?: number | null;
    ph?: number | null;
    salinity_status?: string | null;
  } | null;
};

export type FertilizerAdviceDraft = {
  cropId: string;
  plantsText: string;
  areaSource: FertilizerAreaSource | '';
  areaLabel: string;
  /** One-time map coords for this advice only — never the saved farm location. */
  sessionCoordinate?: { latitude: number; longitude: number } | null;
  sessionAcres?: number | null;
};

export type FertilizerRecommendationParams = {
  draft: FertilizerAdviceDraft;
  recommendation: FertilizerRecommendation;
  plantCount: number;
};
