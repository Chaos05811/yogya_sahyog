/**
 * These assessments are frontend demonstrations only. They are not image analysis
 * and must later be replaced by a crop-image model and expert review workflow.
 */
import type {
  AssessmentConfidence,
  AssessmentSeverity,
  MockPestAssessment,
  NoticeDuration,
  PestFollowUpQuestion,
  SpreadLevel,
} from '../types/pest';

export const PEST_CROP_OPTIONS: Array<{ id: string; name: string }> = [
  { id: 'barley', name: 'Barley' },
  { id: 'cotton', name: 'Cotton' },
  { id: 'ground-nuts', name: 'Ground Nuts' },
  { id: 'maize', name: 'Maize' },
  { id: 'millets', name: 'Millets' },
  { id: 'oil-seeds', name: 'Oil seeds' },
  { id: 'pulses', name: 'Pulses' },
  { id: 'sugarcane', name: 'Sugarcane' },
  { id: 'tobacco', name: 'Tobacco' },
  { id: 'wheat', name: 'Wheat' },
];

export const SPREAD_OPTIONS: Array<{ id: SpreadLevel; label: string }> = [
  { id: 'few-plants', label: 'One or two plants' },
  { id: 'small-section', label: 'A small section' },
  { id: 'several-sections', label: 'Several sections' },
  { id: 'most-field', label: 'Most of the field' },
];

export const DURATION_OPTIONS: Array<{ id: NoticeDuration; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'two-three-days', label: '2–3 days ago' },
  { id: 'about-week', label: 'About a week ago' },
  { id: 'more-than-week', label: 'More than a week ago' },
];

const ACTIONS = [
  'Mark or separate heavily affected plants.',
  'Check nearby plants for similar signs.',
  'Avoid unnecessary irrigation until the cause is clearer.',
  'Record another photo after 2–3 days.',
  'Contact an agricultural officer if the problem spreads.',
];

const PREVENTION = [
  'Keep the field drained after heavy rain where possible.',
  'Remove badly damaged leaves or plants from the patch.',
  'Watch the same area at the same time of day.',
  'Ask a local officer before buying any chemical treatment.',
];

const FOLLOW_UPS: Record<string, PestFollowUpQuestion> = {
  stress: {
    id: 'waterlogged',
    question: 'Is the soil currently waterlogged?',
    options: ['Yes', 'No', 'Not sure'],
  },
  pest: {
    id: 'nearby',
    question: 'Can you see the same problem on nearby plants?',
    options: ['Yes', 'No', 'Not sure'],
  },
  fungal: {
    id: 'rainfall',
    question: 'Did the problem appear after rainfall or high humidity?',
    options: ['Yes', 'No', 'Not sure'],
  },
};

function makeObservationId(): string {
  return `YS-OBS-${1000 + (Date.now() % 9000)}`;
}

function categoryFor(spread: SpreadLevel, duration: NoticeDuration): string {
  if (spread === 'most-field') {
    return 'Possible pest activity';
  }
  if (
    spread === 'several-sections' &&
    (duration === 'about-week' || duration === 'more-than-week')
  ) {
    return 'Possible leaf infection';
  }
  if (spread === 'few-plants' || duration === 'today') {
    return 'Uncertain issue requiring expert review';
  }
  return 'Possible crop stress';
}

function confidenceFor(spread: SpreadLevel, duration: NoticeDuration): AssessmentConfidence {
  if (duration === 'today') {
    return 'low';
  }
  if (spread === 'several-sections' || spread === 'most-field') {
    return 'medium';
  }
  return 'low';
}

function severityFor(spread: SpreadLevel, duration: NoticeDuration): AssessmentSeverity {
  if (spread === 'most-field') {
    return 'high';
  }
  if (spread === 'several-sections' || duration === 'more-than-week') {
    return 'moderate';
  }
  return 'low';
}

function followUpFor(category: string, confidence: AssessmentConfidence): PestFollowUpQuestion | undefined {
  if (confidence !== 'low') {
    return undefined;
  }
  if (category.includes('stress')) {
    return FOLLOW_UPS.stress;
  }
  if (category.includes('infection')) {
    return FOLLOW_UPS.fungal;
  }
  if (category.includes('pest')) {
    return FOLLOW_UPS.pest;
  }
  return FOLLOW_UPS.pest;
}

export function createMockPestAssessment(input: {
  cropId: string;
  spread: SpreadLevel;
  duration: NoticeDuration;
}): MockPestAssessment {
  const possibleCategory = categoryFor(input.spread, input.duration);
  const confidence = confidenceFor(input.spread, input.duration);
  const severity = severityFor(input.spread, input.duration);

  return {
    id: makeObservationId(),
    cropId: input.cropId,
    spread: input.spread,
    duration: input.duration,
    possibleCategory,
    confidence,
    severity,
    followUpQuestion: followUpFor(possibleCategory, confidence),
    actions: ACTIONS,
    prevention: PREVENTION,
    explanation:
      'Based on the photo and context you provided. This is a broad demonstration category, not a confirmed diagnosis.',
  };
}

export function getCropLabel(cropId: string): string {
  return PEST_CROP_OPTIONS.find((crop) => crop.id === cropId)?.name ?? cropId;
}

export function getSpreadLabel(spread: SpreadLevel): string {
  return SPREAD_OPTIONS.find((item) => item.id === spread)?.label ?? spread;
}

export function getDurationLabel(duration: NoticeDuration): string {
  return DURATION_OPTIONS.find((item) => item.id === duration)?.label ?? duration;
}
