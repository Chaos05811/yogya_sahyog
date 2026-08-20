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
