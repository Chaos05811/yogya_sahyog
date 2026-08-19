import { createMockPestAssessment } from '../data/mockPestDiagnosis';
import type { MockPestAssessment, NoticeDuration, SpreadLevel } from '../types/pest';

export {
  getCropLabel,
  getDurationLabel,
  getSpreadLabel,
} from '../data/mockPestDiagnosis';

export function buildPestAssessment(input: {
  cropId: string;
  spread: SpreadLevel;
  duration: NoticeDuration;
}): MockPestAssessment {
  return createMockPestAssessment(input);
}

export function followUpContextNote(answer: string): string {
  return `You noted “${answer}”. This extra context is stored with the demonstration assessment and does not confirm a disease.`;
}

export function formatObservationTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatObservationDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
