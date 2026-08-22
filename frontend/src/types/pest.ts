export type SpreadLevel =
  | 'few-plants'
  | 'small-section'
  | 'several-sections'
  | 'most-field';

export type NoticeDuration =
  | 'today'
  | 'two-three-days'
  | 'about-week'
  | 'more-than-week';

export type AssessmentConfidence = 'low' | 'medium';

export type AssessmentSeverity = 'low' | 'moderate' | 'high';

export type PestFollowUpQuestion = {
  id: string;
  question: string;
  options: string[];
};

export type MockPestAssessment = {
  id: string;
  cropId: string;
  spread: SpreadLevel;
  duration: NoticeDuration;
  possibleCategory: string;
  confidence: AssessmentConfidence;
  severity: AssessmentSeverity;
  followUpQuestion?: PestFollowUpQuestion;
  actions: string[];
  prevention: string[];
  explanation: string;
};

/** Live CNN + LLM report used by Pest Diagnosis Quick Help. */
export type PestLiveReport = {
  id: string;
  possibleCategory: string;
  confidence: AssessmentConfidence;
  confidenceScore?: number;
  isConfident?: boolean;
  severity: AssessmentSeverity;
  explanation: string;
  actions: string[];
  prevention: string[];
  rawPredictedClass?: string;
};

export type PestDiagnosisDraft = {
  imageUri: string;
  cropId?: string;
  spread?: SpreadLevel | '';
  duration?: NoticeDuration | '';
  note?: string;
  capturedAt: string;
};

export type PestDiagnosisResultParams = {
  draft: PestDiagnosisDraft;
  assessment: MockPestAssessment | PestLiveReport;
  source?: 'cnn' | 'mock';
};

export type PestDiagnoseResponse = {
  diagnosis: {
    label?: string;
    raw_predicted_class?: string;
    confidence?: number;
    is_confident?: boolean;
    threshold?: number;
  };
  report: PestLiveReport;
  answer?: string;
  via?: string[];
  irrelevant?: boolean;
};
