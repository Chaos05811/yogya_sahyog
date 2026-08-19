import type { LandUnit } from './financial';

export type CropGrowthStage =
  | 'before-sowing'
  | 'germination'
  | 'vegetative'
  | 'flowering'
  | 'fruiting';

export type SoilTestOption = 'enter' | 'upload' | 'none';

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

export type FertilizerRecommendation = {
  cropId: string;
  cropName: string;
  growthStage: CropGrowthStage;
  summary: string;
  nutrients: NutrientNeed[];
  timeline: TimelineStep[];
};

export type SoilTestValues = {
  nitrogenText: string;
  phosphorusText: string;
  potassiumText: string;
  phText: string;
};

export type FertilizerAdviceDraft = {
  cropId: string;
  areaText: string;
  unit: LandUnit;
  growthStage: CropGrowthStage | '';
  soilOption: SoilTestOption | '';
  soilValues: SoilTestValues;
  reportUri: string | null;
};

export type FertilizerRecommendationParams = {
  draft: FertilizerAdviceDraft;
  recommendation: FertilizerRecommendation;
  areaInput: number;
  areaAcres: number;
  unit: LandUnit;
};
