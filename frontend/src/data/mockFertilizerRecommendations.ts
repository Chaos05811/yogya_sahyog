/**
 * These nutrient need levels, summaries and timelines are frontend demonstration
 * data. They must later be replaced with recommendations from:
 * - Soil-test data
 * - Agricultural university recommendations
 * - Government fertilizer guidance
 * - A crop-model or backend service
 *
 * They are preliminary and not official fertilizer prescriptions.
 */
import type {
  CropGrowthStage,
  FertilizerRecommendation,
  NutrientNeed,
  OrganicAlternative,
  TimelineStep,
} from '../types/fertilizer';

export const GROWTH_STAGE_OPTIONS: Array<{ id: CropGrowthStage; label: string }> = [
  { id: 'before-sowing', label: 'Before sowing' },
  { id: 'germination', label: 'Germination' },
  { id: 'vegetative', label: 'Vegetative growth' },
  { id: 'flowering', label: 'Flowering' },
  { id: 'fruiting', label: 'Fruiting or grain formation' },
];

const CROP_NAMES: Record<string, string> = {
  rice: 'Rice',
  wheat: 'Wheat',
  cotton: 'Cotton',
  maize: 'Maize',
  groundnut: 'Groundnut',
  mustard: 'Mustard',
  sugarcane: 'Sugarcane',
};

function nutrients(
  n: NutrientNeed['level'],
  p: NutrientNeed['level'],
  k: NutrientNeed['level'],
): NutrientNeed[] {
  return [
    {
      code: 'N',
      name: 'Nitrogen',
      level: n,
      explanation: 'Supports leaf and stem growth',
    },
    {
      code: 'P',
      name: 'Phosphorus',
      level: p,
      explanation: 'Supports root development and flowering',
    },
    {
      code: 'K',
      name: 'Potassium',
      level: k,
      explanation: 'Improves crop strength and stress resistance',
    },
  ];
}

function timelineFor(stage: CropGrowthStage): TimelineStep[] {
  if (stage === 'before-sowing') {
    return [
      {
        id: 'now',
        timing: 'Now',
        title: 'Prepare the field',
        description:
          'Incorporate organic matter and apply basal nutrients according to verified local quantity guidance.',
        state: 'current',
      },
      {
        id: 'sow',
        timing: 'At sowing',
        title: 'First nutrient application',
        description: 'Place nutrients near the seed zone. Avoid placing urea directly on seed.',
        state: 'upcoming',
      },
      {
        id: 'early',
        timing: 'In 15–20 days',
        title: 'Check crop response',
        description: 'Review emergence, leaf colour and soil moisture before any extra nitrogen.',
        state: 'upcoming',
      },
    ];
  }
  if (stage === 'germination') {
    return [
      {
        id: 'now',
        timing: 'Now',
        title: 'Support early growth',
        description:
          'Use a light nutrient application according to verified local quantity guidance if seedlings look pale.',
        state: 'current',
      },
      {
        id: 'check',
        timing: 'In 15–20 days',
        title: 'Check crop response',
        description: 'Review leaf colour, crop growth and soil moisture.',
        state: 'upcoming',
      },
      {
        id: 'veg',
        timing: 'At vegetative growth',
        title: 'Review nutrient requirement',
        description: 'Avoid unnecessary repeat application if the crop is already vigorous.',
        state: 'upcoming',
      },
    ];
  }
  if (stage === 'vegetative') {
    return [
      {
        id: 'now',
        timing: 'Now',
        title: 'First nutrient application',
        description: 'Apply according to verified local quantity guidance. Split nitrogen if possible.',
        state: 'current',
      },
      {
        id: 'check',
        timing: 'In 15–20 days',
        title: 'Check crop response',
        description: 'Review leaf colour, crop growth and soil moisture.',
        state: 'upcoming',
      },
      {
        id: 'flower',
        timing: 'Before flowering',
        title: 'Review nutrient requirement',
        description: 'Avoid unnecessary repeat application unless the crop still looks deficient.',
        state: 'upcoming',
      },
    ];
  }
  if (stage === 'flowering') {
    return [
      {
        id: 'now',
        timing: 'Now',
        title: 'Support flowering',
        description:
          'Focus on phosphorus and potassium according to verified local quantity guidance. Limit extra nitrogen.',
        state: 'current',
      },
      {
        id: 'check',
        timing: 'In 10–15 days',
        title: 'Check crop response',
        description: 'Review flower set, leaf colour and soil moisture.',
        state: 'upcoming',
      },
      {
        id: 'grain',
        timing: 'Before grain or fruit fill',
        title: 'Review nutrient requirement',
        description: 'Avoid late nitrogen that may delay maturity.',
        state: 'upcoming',
      },
    ];
  }
  return [
    {
      id: 'now',
      timing: 'Now',
      title: 'Support grain or fruit fill',
      description:
        'Potassium support may help crop strength. Apply only according to verified local quantity guidance.',
      state: 'current',
    },
    {
      id: 'check',
      timing: 'In 10–15 days',
      title: 'Check crop response',
      description: 'Review grain fill, leaf colour and soil moisture.',
      state: 'upcoming',
    },
    {
      id: 'harvest',
      timing: 'Before harvest',
      title: 'Stop new applications',
      description: 'Avoid further fertilizer close to harvest unless locally advised.',
      state: 'upcoming',
    },
  ];
}

const STAGE_NPK: Record<CropGrowthStage, { n: NutrientNeed['level']; p: NutrientNeed['level']; k: NutrientNeed['level'] }> =
  {
    'before-sowing': { n: 'moderate', p: 'high', k: 'moderate' },
    germination: { n: 'moderate', p: 'moderate', k: 'low' },
    vegetative: { n: 'high', p: 'moderate', k: 'moderate' },
    flowering: { n: 'moderate', p: 'high', k: 'moderate' },
    fruiting: { n: 'low', p: 'moderate', k: 'high' },
  };

const CROP_STAGE_SUMMARY: Record<string, Partial<Record<CropGrowthStage, string>>> = {
  rice: {
    vegetative:
      'Your crop may currently need greater nitrogen support, while phosphorus and potassium needs appear moderate.',
    flowering:
      'Rice may now need more phosphorus for panicle support, while nitrogen should stay moderate and potassium remains helpful.',
  },
  wheat: {
    vegetative:
      'Wheat at this stage may need stronger nitrogen support for tillering, with moderate phosphorus and potassium needs.',
  },
  cotton: {
    flowering:
      'Cotton at flowering may need more phosphorus and potassium, while extra nitrogen should stay measured.',
  },
  sugarcane: {
    vegetative:
      'Sugarcane may currently need greater nitrogen and potassium support, while phosphorus needs appear moderate.',
    fruiting:
      'At this later stage, sugarcane may need more potassium for cane strength, with lower nitrogen demand.',
  },
  groundnut: {
    flowering:
      'Groundnut at flowering may need more phosphorus and calcium-related soil care, with moderate nitrogen and potassium.',
  },
};

function defaultSummary(cropName: string, stage: CropGrowthStage, n: NutrientNeed['level']): string {
  const stageLabel =
    GROWTH_STAGE_OPTIONS.find((item) => item.id === stage)?.label.toLowerCase() ?? 'this stage';
  if (n === 'high') {
    return `Your ${cropName.toLowerCase()} crop may currently need greater nitrogen support during ${stageLabel}, while phosphorus and potassium needs appear moderate.`;
  }
  if (n === 'low') {
    return `At ${stageLabel}, ${cropName.toLowerCase()} may need less extra nitrogen, while potassium support appears more important.`;
  }
  return `Your ${cropName.toLowerCase()} crop at ${stageLabel} may need balanced nutrient support, with no single nutrient standing out as extreme.`;
}

function applyCropNutrientTweaks(
  cropId: string,
  stage: CropGrowthStage,
  base: { n: NutrientNeed['level']; p: NutrientNeed['level']; k: NutrientNeed['level'] },
): { n: NutrientNeed['level']; p: NutrientNeed['level']; k: NutrientNeed['level'] } {
  if (cropId === 'sugarcane' && stage === 'vegetative') {
    return { n: 'high', p: 'moderate', k: 'high' };
  }
  if (cropId === 'groundnut' && (stage === 'flowering' || stage === 'before-sowing')) {
    return { n: 'low', p: 'high', k: 'moderate' };
  }
  if (cropId === 'mustard' && stage === 'flowering') {
    return { n: 'moderate', p: 'high', k: 'high' };
  }
  if (cropId === 'cotton' && stage === 'fruiting') {
    return { n: 'low', p: 'moderate', k: 'high' };
  }
  return base;
}

export function getMockFertilizerRecommendation(
  cropId: string,
  growthStage: CropGrowthStage,
): FertilizerRecommendation {
  const cropName = CROP_NAMES[cropId] ?? 'Crop';
  const base = STAGE_NPK[growthStage];
  const levels = applyCropNutrientTweaks(cropId, growthStage, base);
  const summary =
    CROP_STAGE_SUMMARY[cropId]?.[growthStage] ?? defaultSummary(cropName, growthStage, levels.n);

  return {
    cropId,
    cropName,
    growthStage,
    summary,
    nutrients: nutrients(levels.n, levels.p, levels.k),
    timeline: timelineFor(growthStage),
  };
}

export const ORGANIC_ALTERNATIVES: OrganicAlternative[] = [
  {
    id: 'fym',
    name: 'Well-decomposed farmyard manure',
    benefit: 'Adds organic matter and slowly releases nutrients.',
    supports: 'Soil structure, moisture holding and a general nutrient base.',
    applicationStage: 'Usually before sowing or during field preparation.',
    caution: 'Use well-decomposed material. Fresh manure can harm seedlings.',
    icon: 'leaf-outline',
  },
  {
    id: 'vermi',
    name: 'Vermicompost',
    benefit: 'Supports soil structure and gradual nutrient availability.',
    supports: 'Gentle nutrient release and improved soil biology.',
    applicationStage: 'Before sowing or as a side dressing in early growth.',
    caution: 'Use well-prepared material and verify the required quantity for your field.',
    icon: 'nutrition-outline',
  },
  {
    id: 'neem',
    name: 'Neem cake',
    benefit: 'Adds organic nitrogen and may help soil pest pressure.',
    supports: 'Slow nitrogen supply and soil organic matter.',
    applicationStage: 'Often mixed into soil before sowing.',
    caution: 'It is not a guaranteed replacement for every nutrient requirement.',
    icon: 'flower-outline',
  },
  {
    id: 'bio',
    name: 'Biofertilizer',
    benefit: 'May help nutrient availability through beneficial microbes.',
    supports: 'Nitrogen fixation or phosphate availability, depending on the type.',
    applicationStage: 'Often used on seed or in the root zone at sowing.',
    caution: 'Store and apply as advised on the packet. Results vary by soil and moisture.',
    icon: 'water-outline',
  },
];

export function getCropName(cropId: string): string {
  return CROP_NAMES[cropId] ?? cropId;
}

export function getGrowthStageLabel(stage: CropGrowthStage): string {
  return GROWTH_STAGE_OPTIONS.find((item) => item.id === stage)?.label ?? stage;
}
