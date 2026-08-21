export type PlansCopy = {
  // PlansScreen
  headerTitle: string;
  headerSubtitle: string;
  back: string;
  createPlanA11y: string;
  emptyTitle: string;
  emptyBody: string;
  createFirstPlan: string;
  askCropPrompt: string;
  askCropLabel: string;
  sectionWorking: string;
  sectionUpcoming: string;
  sectionCompleted: string;
  pillWorking: string;
  pillUpcoming: string;
  pillCompleted: string;
  currentlyWorkingPlan: string;
  seasonFallbackWorking: string;
  seasonFallback: string;
  progressA11y: string;

  // PlanDetailScreen
  active: string;
  completed: string;
  stepsDone: string;
  seasonFlow: string;
  viewSeasonResult: string;
  deletePlan: string;
  deleting: string;
  deletePlanConfirmTitle: string;
  deletePlanConfirmBody: string;
  cancel: string;
  delete: string;
  planMissing: string;
  celebrationTitle: string;
  celebrationSubtitle: string;
  updateStepFailed: string;
  deleteFailed: string;
  uploadFailed: string;

  // PlanMilestoneFlow
  tapKnowledgeGuide: string;
  now: string;
  done: string;
  markDone: string;
  markNotDone: string;
  markedDone: string;
  saving: string;
  photoSaved: string;
  uploading: string;
  replacePhoto: string;
  uploadPhoto: string;
  openKnowledgeA11y: string;
  planSummaryClass: string;
  numbersPrefix: string;
  estimatedBudgetPrefix: string;

  // Home pie / working plans block
  homeBlockTitle: string;
  homeBlockLede: string;
  currentlyWorking: string;
  upcomingSuffix: string;
  greySlicesNote: string;
  totalBudget: string;
  budgetSeeds: string;
  budgetFertilizer: string;
  budgetIrrigation: string;
  budgetLabour: string;
  budgetPestCare: string;
  budgetOther: string;
  budgetPestManagement: string;

  // ResultScreen
  resultTitle: string;
  seasonAnalyticsSubtitle: string;
  heroTitle: string;
  heroLedeSuffix: string;
  seasonAnalytics: string;
  stepsDoneLabel: string;
  estSeasonCost: string;
  expectedYield: string;
  expectedProfit: string;
  totalCost: string;
  expectedRevenue: string;
  availableBudget: string;
  budgetBreakdown: string;
  wholeCropCycle: string;
  backToPlan: string;
  resultMissing: string;
  cropFallback: string;
};

const PLANS: Record<string, PlansCopy> = {
  en: {
    headerTitle: 'My Crop Plans',
    headerSubtitle: 'Track your crops from sowing to harvest.',
    back: 'Back',
    createPlanA11y: 'Create a new plan',
    emptyTitle: 'No crop plans yet',
    emptyBody: 'Start a plan to follow your crop from sowing through harvest.',
    createFirstPlan: 'Create Your First Plan',
    askCropPrompt: 'Which crop should I grow next on my land?',
    askCropLabel: 'Ask Yogya which crop to grow',
    sectionWorking: 'Currently working',
    sectionUpcoming: 'Upcoming',
    sectionCompleted: 'Completed',
    pillWorking: 'Working',
    pillUpcoming: 'Upcoming',
    pillCompleted: 'Completed',
    currentlyWorkingPlan: 'Currently working plan',
    seasonFallbackWorking: 'From sowing to harvest',
    seasonFallback: 'Season plan',
    progressA11y: 'Currently working crop progress',

    active: 'Active',
    completed: 'Completed',
    stepsDone: '{done} of {total} steps done',
    seasonFlow: 'Season flow',
    viewSeasonResult: 'View season result',
    deletePlan: 'Delete plan',
    deleting: 'Deleting…',
    deletePlanConfirmTitle: 'Delete plan?',
    deletePlanConfirmBody: 'This removes the crop plan permanently. You cannot undo this.',
    cancel: 'Cancel',
    delete: 'Delete',
    planMissing: 'This plan could not be found.',
    celebrationTitle: 'Well Done!',
    celebrationSubtitle: 'All field tasks complete',
    updateStepFailed: 'Could not update this step.',
    deleteFailed: 'Could not delete this plan.',
    uploadFailed: 'Could not upload photo. Try again.',

    tapKnowledgeGuide: 'Tap for full knowledge guide',
    now: 'Now',
    done: 'Done',
    markDone: 'Mark as done',
    markNotDone: 'Mark not done',
    markedDone: 'Marked done',
    saving: 'Saving…',
    photoSaved: 'Photo saved',
    uploading: 'Uploading…',
    replacePhoto: 'Replace photo',
    uploadPhoto: 'Upload photo',
    openKnowledgeA11y: 'Open knowledge for {title}',
    planSummaryClass: 'Plan summary',
    numbersPrefix: 'Numbers —',
    estimatedBudgetPrefix: 'Estimated budget:',

    homeBlockTitle: 'Your working plans',
    homeBlockLede: 'Budget by step — colour for done, one grey for upcoming.',
    currentlyWorking: 'Currently working',
    upcomingSuffix: 'upcoming',
    greySlicesNote: 'Grey slices are upcoming steps',
    totalBudget: 'Total budget',
    budgetSeeds: 'Seeds',
    budgetFertilizer: 'Fertilizer',
    budgetIrrigation: 'Irrigation',
    budgetLabour: 'Labour',
    budgetPestCare: 'Pest care',
    budgetOther: 'Other',
    budgetPestManagement: 'Pest management',

    resultTitle: 'Result',
    seasonAnalyticsSubtitle: 'Season analytics · {crop}',
    heroTitle: 'Crop cycle complete',
    heroLedeSuffix: '— full season overview from sowing through harvest.',
    seasonAnalytics: 'Season analytics',
    stepsDoneLabel: 'Steps done',
    estSeasonCost: 'Est. season cost',
    expectedYield: 'Expected yield',
    expectedProfit: 'Expected profit',
    totalCost: 'Total cost',
    expectedRevenue: 'Expected revenue',
    availableBudget: 'Available budget',
    budgetBreakdown: 'Budget breakdown',
    wholeCropCycle: 'Whole crop cycle',
    backToPlan: 'Back to plan',
    resultMissing: 'This plan result could not be found.',
    cropFallback: 'Crop',
  },
  hi: {
    headerTitle: 'मेरी फसल योजनाएँ',
    headerSubtitle: 'बुआई से कटाई तक फसल का ट्रैक रखें।',
    back: 'वापस',
    createPlanA11y: 'नई योजना बनाएँ',
    emptyTitle: 'अभी कोई फसल योजना नहीं',
    emptyBody: 'बुआई से कटाई तक फसल का साथ देने के लिए योजना शुरू करें।',
    createFirstPlan: 'अपनी पहली योजना बनाएँ',
    askCropPrompt: 'मेरी ज़मीन पर अगली कौन सी फसल बोऊँ?',
    askCropLabel: 'योग्य से पूछें कौन सी फसल बोएँ',
    sectionWorking: 'अभी चल रही',
    sectionUpcoming: 'आने वाली',
    sectionCompleted: 'पूरी हुई',
    pillWorking: 'चल रही',
    pillUpcoming: 'आने वाली',
    pillCompleted: 'पूरी',
    currentlyWorkingPlan: 'अभी यही योजना चल रही है',
    seasonFallbackWorking: 'बुआई से कटाई तक',
    seasonFallback: 'मौसम योजना',
    progressA11y: 'चल रही फसल की प्रगति',

    active: 'सक्रिय',
    completed: 'पूरी',
    stepsDone: '{done} में से {total} कदम पूरे',
    seasonFlow: 'मौसम का क्रम',
    viewSeasonResult: 'मौसम का परिणाम देखें',
    deletePlan: 'योजना हटाएँ',
    deleting: 'हटा रहे हैं…',
    deletePlanConfirmTitle: 'योजना हटाएँ?',
    deletePlanConfirmBody: 'यह फसल योजना हमेशा के लिए हट जाएगी। वापस नहीं ला सकते।',
    cancel: 'रद्द',
    delete: 'हटाएँ',
    planMissing: 'यह योजना नहीं मिली।',
    celebrationTitle: 'शाबाश!',
    celebrationSubtitle: 'सभी खेत के काम पूरे',
    updateStepFailed: 'यह कदम अपडेट नहीं हो सका।',
    deleteFailed: 'यह योजना नहीं हटाई जा सकी।',
    uploadFailed: 'फोटो अपलोड नहीं हुआ। फिर कोशिश करें।',

    tapKnowledgeGuide: 'पूरी ज्ञान गाइड के लिए दबाएँ',
    now: 'अभी',
    done: 'हो गया',
    markDone: 'हो गया चिह्नित करें',
    markNotDone: 'अधूरा चिह्नित करें',
    markedDone: 'हो गया चिह्नित',
    saving: 'सेव हो रहा है…',
    photoSaved: 'फोटो सेव हो गई',
    uploading: 'अपलोड हो रहा है…',
    replacePhoto: 'फोटो बदलें',
    uploadPhoto: 'फोटो अपलोड करें',
    openKnowledgeA11y: '{title} का ज्ञान खोलें',
    planSummaryClass: 'योजना सारांश',
    numbersPrefix: 'आँकड़े —',
    estimatedBudgetPrefix: 'अनुमानित बजट:',

    homeBlockTitle: 'आपकी चल रही योजनाएँ',
    homeBlockLede: 'कदम अनुसार बजट — रंग पूरे काम के लिए, धूसर आने वाले के लिए।',
    currentlyWorking: 'अभी चल रही',
    upcomingSuffix: 'आने वाला',
    greySlicesNote: 'धूसर हिस्से आने वाले कदम हैं',
    totalBudget: 'कुल बजट',
    budgetSeeds: 'बीज',
    budgetFertilizer: 'खाद',
    budgetIrrigation: 'सिंचाई',
    budgetLabour: 'मज़दूरी',
    budgetPestCare: 'कीट देखभाल',
    budgetOther: 'अन्य',
    budgetPestManagement: 'कीट प्रबंधन',

    resultTitle: 'परिणाम',
    seasonAnalyticsSubtitle: 'मौसम विश्लेषण · {crop}',
    heroTitle: 'फसल चक्र पूरा',
    heroLedeSuffix: '— बुआई से कटाई तक पूरा मौसम अवलोकन।',
    seasonAnalytics: 'मौसम विश्लेषण',
    stepsDoneLabel: 'कदम पूरे',
    estSeasonCost: 'अनुमानित मौसम लागत',
    expectedYield: 'अपेक्षित पैदावार',
    expectedProfit: 'अपेक्षित लाभ',
    totalCost: 'कुल लागत',
    expectedRevenue: 'अपेक्षित आय',
    availableBudget: 'उपलब्ध बजट',
    budgetBreakdown: 'बजट विवरण',
    wholeCropCycle: 'पूरा फसल चक्र',
    backToPlan: 'योजना पर वापस',
    resultMissing: 'इस योजना का परिणाम नहीं मिला।',
    cropFallback: 'फसल',
  },
  gu: {
    headerTitle: 'મારી પાક યોજનાઓ',
    headerSubtitle: 'વાવણીથી કાપણી સુધી પાકનો ટ્રેક રાખો.',
    back: 'પાછા',
    createPlanA11y: 'નવી યોજના બનાવો',
    emptyTitle: 'હજુ કોઈ પાક યોજના નથી',
    emptyBody: 'વાવણીથી કાપણી સુધી પાક સાથે રહેવા યોજના શરૂ કરો.',
    createFirstPlan: 'તમારી પહેલી યોજના બનાવો',
    askCropPrompt: 'મારી જમીન પર આગળ કયો પાક વાવું?',
    askCropLabel: 'યોગ્યને પૂછો કયો પાક વાવવો',
    sectionWorking: 'હાલ ચાલુ',
    sectionUpcoming: 'આવનારી',
    sectionCompleted: 'પૂર્ણ',
    pillWorking: 'ચાલુ',
    pillUpcoming: 'આવનારી',
    pillCompleted: 'પૂર્ણ',
    currentlyWorkingPlan: 'હાલ આ યોજના ચાલુ છે',
    seasonFallbackWorking: 'વાવણીથી કાપણી સુધી',
    seasonFallback: 'મોસમ યોજના',
    progressA11y: 'ચાલુ પાકની પ્રગતિ',

    active: 'સક્રિય',
    completed: 'પૂર્ણ',
    stepsDone: '{total} માંથી {done} પગલાં પૂરાં',
    seasonFlow: 'મોસમનો ક્રમ',
    viewSeasonResult: 'મોસમનું પરિણામ જુઓ',
    deletePlan: 'યોજના કાઢો',
    deleting: 'કાઢી રહ્યા છીએ…',
    deletePlanConfirmTitle: 'યોજના કાઢીએ?',
    deletePlanConfirmBody: 'આ પાક યોજના કાયમ માટે કાઢી નાખશે. પાછી નહીં લાવી શકાય.',
    cancel: 'રદ',
    delete: 'કાઢો',
    planMissing: 'આ યોજના મળી નહીં.',
    celebrationTitle: 'શાબાશ!',
    celebrationSubtitle: 'બધા ખેતરના કામ પૂરાં',
    updateStepFailed: 'આ પગલું અપડેટ થઈ શક્યું નહીં.',
    deleteFailed: 'આ યોજના કાઢી શકાઈ નહીં.',
    uploadFailed: 'ફોટો અપલોડ ન થયો. ફરી પ્રયાસ કરો.',

    tapKnowledgeGuide: 'સંપૂર્ણ જ્ઞાન માર્ગદર્શિકા માટે દબાવો',
    now: 'હવે',
    done: 'થઈ ગયું',
    markDone: 'થઈ ગયું ચિહ્નિત કરો',
    markNotDone: 'અધૂરું ચિહ્નિત કરો',
    markedDone: 'થઈ ગયું ચિહ્નિત',
    saving: 'સેવ થઈ રહ્યું છે…',
    photoSaved: 'ફોટો સેવ થયો',
    uploading: 'અપલોડ થઈ રહ્યું છે…',
    replacePhoto: 'ફોટો બદલો',
    uploadPhoto: 'ફોટો અપલોડ કરો',
    openKnowledgeA11y: '{title}નું જ્ઞાન ખોલો',
    planSummaryClass: 'યોજના સારાંશ',
    numbersPrefix: 'આંકડા —',
    estimatedBudgetPrefix: 'અંદાજિત બજેટ:',

    homeBlockTitle: 'તમારી ચાલુ યોજનાઓ',
    homeBlockLede: 'પગલા મુજબ બજેટ — રંગ પૂરા કામ માટે, ભૂખરું આવનારા માટે.',
    currentlyWorking: 'હાલ ચાલુ',
    upcomingSuffix: 'આવનારું',
    greySlicesNote: 'ભૂખરા ભાગો આવનારા પગલાં છે',
    totalBudget: 'કુલ બજેટ',
    budgetSeeds: 'બીજ',
    budgetFertilizer: 'ખાતર',
    budgetIrrigation: 'સિંચાઈ',
    budgetLabour: 'મજૂરી',
    budgetPestCare: 'જીવાત સંભાળ',
    budgetOther: 'અન્ય',
    budgetPestManagement: 'જીવાત વ્યવસ્થાપન',

    resultTitle: 'પરિણામ',
    seasonAnalyticsSubtitle: 'મોસમ વિશ્લેષણ · {crop}',
    heroTitle: 'પાક ચક્ર પૂર્ણ',
    heroLedeSuffix: '— વાવણીથી કાપણી સુધી સંપૂર્ણ મોસમ અવલોકન.',
    seasonAnalytics: 'મોસમ વિશ્લેષણ',
    stepsDoneLabel: 'પગલાં પૂરાં',
    estSeasonCost: 'અંદાજિત મોસમ ખર્ચ',
    expectedYield: 'અપેક્ષિત ઉપજ',
    expectedProfit: 'અપેક્ષિત નફો',
    totalCost: 'કુલ ખર્ચ',
    expectedRevenue: 'અપેક્ષિત આવક',
    availableBudget: 'ઉપલબ્ધ બજેટ',
    budgetBreakdown: 'બજેટ વિગત',
    wholeCropCycle: 'સંપૂર્ણ પાક ચક્ર',
    backToPlan: 'યોજના પર પાછા',
    resultMissing: 'આ યોજનાનું પરિણામ મળ્યું નહીં.',
    cropFallback: 'પાક',
  },
};

/** Known crop display names (keys are lowercase English / model names). */
const CROP_LABELS: Record<string, Record<string, string>> = {
  en: {
    barley: 'Barley',
    cotton: 'Cotton',
    'ground nuts': 'Ground Nuts',
    'ground-nuts': 'Ground Nuts',
    groundnut: 'Groundnut',
    maize: 'Maize',
    millets: 'Millets',
    'oil seeds': 'Oil seeds',
    'oil-seeds': 'Oil seeds',
    pulses: 'Pulses',
    sugarcane: 'Sugarcane',
    tobacco: 'Tobacco',
    wheat: 'Wheat',
    rice: 'Rice',
    paddy: 'Paddy',
  },
  hi: {
    barley: 'जौ',
    cotton: 'कपास',
    'ground nuts': 'मूंगफली',
    'ground-nuts': 'मूंगफली',
    groundnut: 'मूंगफली',
    maize: 'मक्का',
    millets: 'मिलेट्स',
    'oil seeds': 'तिलहन',
    'oil-seeds': 'तिलहन',
    pulses: 'दालें',
    sugarcane: 'गन्ना',
    tobacco: 'तंबाकू',
    wheat: 'गेहूँ',
    rice: 'चावल',
    paddy: 'धान',
  },
  gu: {
    barley: 'જવ',
    cotton: 'કપાસ',
    'ground nuts': 'મગફળી',
    'ground-nuts': 'મગફળી',
    groundnut: 'મગફળી',
    maize: 'મકાઈ',
    millets: 'મિલેટ્સ',
    'oil seeds': 'તેલીબિયાં',
    'oil-seeds': 'તેલીબિયાં',
    pulses: 'કઠોળ',
    sugarcane: 'શેરડી',
    tobacco: 'તમાકુ',
    wheat: 'ઘઉં',
    rice: 'ચોખા',
    paddy: 'ડાંગર',
  },
};

/** Season name tokens (matched case-insensitively inside season strings). */
const SEASON_LABELS: Record<string, Record<string, string>> = {
  en: {
    rabi: 'Rabi',
    kharif: 'Kharif',
    zaid: 'Zaid',
    annual: 'Annual',
  },
  hi: {
    rabi: 'रबी',
    kharif: 'खरीफ',
    zaid: 'जायद',
    annual: 'वार्षिक',
  },
  gu: {
    rabi: 'રવિ',
    kharif: 'ખરીફ',
    zaid: 'ઝાયદ',
    annual: 'વાર્ષિક',
  },
};

export function getPlansCopy(languageId: string): PlansCopy {
  return PLANS[languageId] ?? PLANS.en;
}

function normalizeKey(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ');
}

/** Translate a known crop name; unknown names pass through unchanged. */
export function translateCropName(name: string | undefined | null, languageId: string): string {
  const raw = String(name || '').trim();
  if (!raw) {
    return '';
  }
  const map = CROP_LABELS[languageId] ?? CROP_LABELS.en;
  const key = normalizeKey(raw);
  if (map[key]) {
    return map[key];
  }
  // Hyphenated ids like ground-nuts
  const dashed = key.replace(/\s+/g, '-');
  if (map[dashed]) {
    return map[dashed];
  }
  return raw;
}

/**
 * Translate known season tokens inside a season string (e.g. "Rabi 2025–26").
 * Unknown seasons pass through.
 */
export function translateSeasonLabel(
  season: string | undefined | null,
  languageId: string,
): string {
  const raw = String(season || '').trim();
  if (!raw) {
    return '';
  }
  if (languageId === 'en') {
    return raw;
  }
  const map = SEASON_LABELS[languageId] ?? SEASON_LABELS.en;
  let out = raw;
  for (const [enKey, label] of Object.entries(map)) {
    const re = new RegExp(`\\b${enKey}\\b`, 'gi');
    out = out.replace(re, label);
  }
  return out;
}

export function formatPlansTemplate(
  template: string,
  vars: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    vars[key] != null ? String(vars[key]) : '',
  );
}
