export type AppRole = 'guest' | 'member';

export type LanguageCode = 'en' | 'hi' | 'gu';

export type Coord = {
  latitude: number;
  longitude: number;
};

export type LandPlot = {
  id: string;
  coordinates: Coord[];
  areaSqMeters: number;
  areaAcres: number;
  areaHectares: number;
  center: Coord;
};

export type SavedLandSelection = {
  savedAt: string;
  deviceLocation: Coord | null;
  lands: LandPlot[] | null;
  totalAreaAcres: number | null;
  totalAreaHectares: number | null;
  hasLandArea: boolean;
};

export type FarmPlanStatus = 'ongoing' | 'completed';

export type PlanMilestoneStatus = 'done' | 'current' | 'upcoming';

export type FarmPlanBudgetBreakdown = {
  seeds: number;
  fertilizer: number;
  irrigation: number;
  labour: number;
  pestManagement: number;
  other: number;
};

export type FarmPlanBudgetEstimate = {
  total?: number;
  available_budget?: number;
  breakdown?: FarmPlanBudgetBreakdown;
};

export type FarmPlanStageProgress = {
  done_count?: number;
  current_step?: string;
  steps?: string[] | Array<{
    id?: string;
    title?: string;
    status?: PlanMilestoneStatus;
    classification?: string;
    detail?: string;
    basis?: string;
    stats?: string;
    numerical_stats?: Array<{ label?: string; value?: string | number; unit?: string }>;
    paragraph?: string;
    budget_estimate?: string;
    budget_amount?: number;
    value?: string;
    spent?: number;
    item?: string;
    quantity?: string;
  }>;
  milestones?: Array<{
    id?: string;
    title?: string;
    status?: PlanMilestoneStatus;
    classification?: string;
    detail?: string;
    basis?: string;
    stats?: string;
    numerical_stats?: Array<{ label?: string; value?: string | number; unit?: string }>;
    paragraph?: string;
    budget_estimate?: string;
    budget_amount?: number;
    value?: string;
    spent?: number;
    item?: string;
    quantity?: string;
  }>;
  photo_stages?: string[];
};

export type FarmPlan = {
  id: string;
  title: string;
  description: string;
  status: FarmPlanStatus;
  createdAt: string;
  season?: string;
  cropName?: string;
  /** Farmer-flagged as currently working — shown first on the plans list. */
  isCurrentlyWorking?: boolean;
  /** Available / planned budget string or number from the plan record. */
  budget?: string | number;
  budgetEstimate?: FarmPlanBudgetEstimate;
  stageProgress?: FarmPlanStageProgress;
  photoStages?: string[];
  /** Stage id → S3 key (or numeric keys for older uploads). */
  photos?: Record<string, string>;
};

export type PlanMilestoneStat = {
  label: string;
  value: string | number;
  unit?: string;
};

export type PlanMilestone = {
  id: string;
  title: string;
  status: PlanMilestoneStatus;
  summary?: boolean;
  /** Category label e.g. Nutrient management. */
  classification?: string;
  /** Short practical note / explanation for this step. */
  detail?: string;
  /** Why this step / on what basis. */
  basis?: string;
  /** Requirements / soil / weather / dose stats for this step. */
  stats?: string;
  /** Numerical chips: area, NPK, cost, rates, etc. */
  numericalStats?: PlanMilestoneStat[];
  /** Brief paragraph weaving classification + numbers. */
  paragraph?: string;
  /** Estimated budget label for this step (e.g. ₹6,400). */
  budgetEstimate?: string;
  value?: string;
  /** @deprecated Farmer spend inputs removed from plan UI. */
  spent?: number;
  item?: string;
  quantity?: string;
};

export type WeatherDayKey = 'today' | 'tomorrow' | 'day3';

export type WeatherDay = {
  dayKey: WeatherDayKey;
  highC: number;
  lowC: number;
  rainChance: number;
};

import type { NavigatorScreenParams } from '@react-navigation/native';

import type {
  CalculatedCropEstimate,
  FinancialSupportDraft,
  GovernmentSchemeFilterParams,
} from './financial';
import type {
  FertilizerAdviceDraft,
  FertilizerRecommendationParams,
} from './fertilizer';
import type { PestDiagnosisResultParams } from './pest';

export * from './chat';
export * from './financial';
export * from './fertilizer';
export * from './pest';

export type WeatherSnapshot = {
  locationName: string;
  temperatureC: number;
  humidityPercent: number;
  rainfallProbability: number;
  forecast: WeatherDay[];
  source: 'open-meteo';
};

export type HomeStackParamList = {
  Home: undefined;
  Plans: undefined;
  PlanDetail: { planId: string };
  Result: { planId: string };
  FinancialAdvisory: undefined;
  FinancialSupport: { draft?: FinancialSupportDraft } | undefined;
  FinancialEstimate: {
    estimate: CalculatedCropEstimate;
    draft: FinancialSupportDraft;
  };
  HealthCheckup: undefined;
  FertilizerAdvice: { draft?: FertilizerAdviceDraft } | undefined;
  FertilizerRecommendation: FertilizerRecommendationParams;
  PestControl: { resetToken?: number } | undefined;
  PestDiagnosisResult: PestDiagnosisResultParams;
  Schemes: undefined;
  GovernmentSchemes: GovernmentSchemeFilterParams | undefined;
};

export type ProfileStackParamList = {
  ProfileHub: undefined;
  EditProfile: undefined;
  ChangeLanguage: undefined;
  ChangePassword: undefined;
  EnrolledSchemes: undefined;
  EnrolledSchemeDetail: { schemeId: string };
  FarmBudget: undefined;
  Feedback: undefined;
};

export type MainTabParamList = {
  HomeTab: NavigatorScreenParams<HomeStackParamList> | undefined;
  NewsTab: undefined;
  KnowledgeTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  LanguageSelect: undefined;
  Login: { languageId?: string };
  SignUp: { languageId?: string };
  ForgotPassword: { languageId?: string };
  Location: { from?: 'profile' | 'fertilizer' } | undefined;
  Main: NavigatorScreenParams<MainTabParamList> | undefined;
  Home: undefined;
  Profile: undefined;
  Plans: undefined;
  PlanDetail: { planId: string };
  Result: { planId: string };
  AskAI:
    | {
        intent?: 'createPlan' | 'chat' | 'diagnose';
        imageUri?: string;
        s3Key?: string;
        prompt?: string;
      }
    | undefined;
  KnowledgeDetail: {
    topic: string;
    title?: string;
    summary?: string;
    classification?: string;
  };
  FinancialAdvisory: undefined;
  FinancialSupport: { draft?: FinancialSupportDraft } | undefined;
  FinancialEstimate: {
    estimate: CalculatedCropEstimate;
    draft: FinancialSupportDraft;
  };
  HealthCheckup: undefined;
  FertilizerAdvice: { draft?: FertilizerAdviceDraft } | undefined;
  FertilizerRecommendation: FertilizerRecommendationParams;
  PestControl: { resetToken?: number } | undefined;
  PestDiagnosisResult: PestDiagnosisResultParams;
  Schemes: undefined;
  GovernmentSchemes: GovernmentSchemeFilterParams | undefined;
};
