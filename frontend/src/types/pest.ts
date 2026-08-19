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

export type PestDiagnosisDraft = {
  imageUri: string;
  cropId: string;
  spread: SpreadLevel;
  duration: NoticeDuration;
  note: string;
  capturedAt: string;
};

export type PestDiagnosisResultParams = {
  draft: PestDiagnosisDraft;
  assessment: MockPestAssessment;
};
