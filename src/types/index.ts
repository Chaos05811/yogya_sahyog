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

export type FarmPlan = {
  id: string;
  title: string;
  description: string;
};

export type WeatherDay = {
  dayLabel: string;
  highC: number;
  lowC: number;
  rainChance: number;
};

export type WeatherSnapshot = {
  locationName: string;
  temperatureC: number;
  humidityPercent: number;
  rainfallProbability: number;
  forecast: WeatherDay[];
  source: 'dummy';
};

export * from './chat';

export type RootStackParamList = {
  LanguageSelect: undefined;
  Login: { languageId?: string };
  SignUp: { languageId?: string };
  ForgotPassword: { languageId?: string };
  Location: undefined;
  Home: undefined;
  Plans: undefined;
  AskAI: undefined;
};

