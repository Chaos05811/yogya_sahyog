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

export type FarmPlan = {
  id: string;
  title: string;
  description: string;
  status: FarmPlanStatus;
  createdAt: string;
  season?: string;
};

export type WeatherDayKey = 'today' | 'tomorrow' | 'day3';

export type WeatherDay = {
  dayKey: WeatherDayKey;
  highC: number;
  lowC: number;
  rainChance: number;
};

export * from './chat';

export type WeatherSnapshot = {
  locationName: string;
  temperatureC: number;
  humidityPercent: number;
  rainfallProbability: number;
  forecast: WeatherDay[];
  source: 'dummy';
};

export type RootStackParamList = {
  LanguageSelect: undefined;
  Login: { languageId?: string };
  SignUp: { languageId?: string };
  ForgotPassword: { languageId?: string };
  Location: { from?: 'profile' } | undefined;
  Home: undefined;
  Profile: undefined;
  Plans: undefined;
  PlanDetail: { planId: string };
  AskAI:
    | {
        intent?: 'createPlan' | 'chat' | 'diagnose';
        imageUri?: string;
        prompt?: string;
      }
    | undefined;
  FinancialAdvisory: undefined;
  HealthCheckup: undefined;
  FertilizerAdvice: undefined;
  PestControl: undefined;
};
