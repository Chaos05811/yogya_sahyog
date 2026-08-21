export type ProfileHubCopy = {
  editProfile: string;
  changeTheme: string;
  darkTheme: string;
  lightTheme: string;
  changeLanguage: string;
  changePassword: string;
  enrolledSchemes: string;
  farmBudget: string;
  feedback: string;
  logout: string;
  logoutTitle: string;
  logoutBody: string;
  cancel: string;
  back: string;
  save: string;
  useThisLanguage: string;
  changeLanguageTitle: string;
  changeLanguageLede: string;
  passwordTitle: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  passwordConfirm: string;
  passwordMismatch: string;
  passwordShort: string;
  passwordWrong: string;
  passwordChanged: string;
  passwordFailed: string;
  schemesTitle: string;
  schemesEmpty: string;
  schemesApplied: string;
  schemesView: string;
  schemesLoadFailed: string;
  schemeDetail: string;
  budgetTitle: string;
  budgetSpent: string;
  budgetRemaining: string;
  budgetTotal: string;
  budgetEmpty: string;
  budgetSeeds: string;
  budgetFertilizer: string;
  budgetIrrigation: string;
  budgetLabour: string;
  budgetPest: string;
  budgetOther: string;
  feedbackTitle: string;
  feedbackLede: string;
  feedbackPlaceholder: string;
  feedbackSend: string;
  feedbackSent: string;
  feedbackRequired: string;
  feedbackFailed: string;
};

const HUB: Record<string, ProfileHubCopy> = {
  en: {
    editProfile: 'Edit profile',
    changeTheme: 'Change theme',
    darkTheme: 'Dark',
    lightTheme: 'Light',
    changeLanguage: 'Change language',
    changePassword: 'Change password',
    enrolledSchemes: 'Eligible schemes',
    farmBudget: 'Farm budget',
    feedback: 'Feedback',
    logout: 'Log out',
    logoutTitle: 'Log out?',
    logoutBody: 'You can log in again with the same mobile number.',
    cancel: 'Cancel',
    back: 'Back',
    save: 'Save',
    useThisLanguage: 'Use this',
    changeLanguageTitle: 'Change language',
    changeLanguageLede: 'Pick the language you want to use in the app.',
    passwordTitle: 'Change password',
    currentPassword: 'Current password',
    newPassword: 'New password',
    confirmPassword: 'Write new password again',
    passwordConfirm: 'Confirm',
    passwordMismatch: 'New passwords do not match.',
    passwordShort: 'New password must be at least 8 characters.',
    passwordWrong: 'Current password is incorrect.',
    passwordChanged: 'Password changed.',
    passwordFailed: 'Could not change password. Try again.',
    schemesTitle: 'Eligible schemes',
    schemesEmpty: 'No matching schemes yet. Save your farm location and caste in Edit profile.',
    schemesApplied: 'Eligible',
    schemesView: 'See details',
    schemesLoadFailed: 'Could not load schemes.',
    schemeDetail: 'Scheme details',
    budgetTitle: 'Farm budget',
    budgetSpent: 'Spent',
    budgetRemaining: 'Remaining',
    budgetTotal: 'Total plan',
    budgetEmpty: 'No budget yet. Create a crop plan to see costs here.',
    budgetSeeds: 'Seeds',
    budgetFertilizer: 'Fertilizer',
    budgetIrrigation: 'Irrigation',
    budgetLabour: 'Labour',
    budgetPest: 'Pest care',
    budgetOther: 'Other',
    feedbackTitle: 'Feedback',
    feedbackLede: 'Tell us what helps on the farm, or what to fix.',
    feedbackPlaceholder: 'Write your feedback here…',
    feedbackSend: 'Send feedback',
    feedbackSent: 'Thank you. Your feedback was sent.',
    feedbackRequired: 'Please write something first.',
    feedbackFailed: 'Could not send. Try again.',
  },
  hi: {
    editProfile: 'प्रोफ़ाइल बदलें',
    changeTheme: 'थीम बदलें',
    darkTheme: 'डार्क',
    lightTheme: 'लाइट',
    changeLanguage: 'भाषा बदलें',
    changePassword: 'पासवर्ड बदलें',
    enrolledSchemes: 'पात्र योजनाएँ',
    farmBudget: 'खेती का बजट',
    feedback: 'सुझाव',
    logout: 'लॉग आउट',
    logoutTitle: 'लॉग आउट करें?',
    logoutBody: 'आप उसी मोबाइल नंबर से फिर लॉग इन कर सकते हैं।',
    cancel: 'रद्द',
    back: 'वापस',
    save: 'सेव करें',
    useThisLanguage: 'यही चलाएँ',
    changeLanguageTitle: 'भाषा बदलें',
    changeLanguageLede: 'ऐप में जो भाषा चाहिए, वह चुनें।',
    passwordTitle: 'पासवर्ड बदलें',
    currentPassword: 'अभी वाला पासवर्ड',
    newPassword: 'नया पासवर्ड',
    confirmPassword: 'नया पासवर्ड फिर लिखें',
    passwordConfirm: 'ठीक है',
    passwordMismatch: 'नए पासवर्ड एक जैसे नहीं हैं।',
    passwordShort: 'नया पासवर्ड कम से कम 8 अक्षर का हो।',
    passwordWrong: 'अभी वाला पासवर्ड गलत है।',
    passwordChanged: 'पासवर्ड बदल गया।',
    passwordFailed: 'पासवर्ड नहीं बदला। फिर कोशिश करें।',
    schemesTitle: 'पात्र योजनाएँ',
    schemesEmpty: 'अभी कोई योजना नहीं मिली। प्रोफ़ाइल में जगह और जाति सेव करें।',
    schemesApplied: 'पात्र',
    schemesView: 'विवरण देखें',
    schemesLoadFailed: 'योजनाएँ नहीं खुलीं।',
    schemeDetail: 'योजना विवरण',
    budgetTitle: 'खेती का बजट',
    budgetSpent: 'खर्च',
    budgetRemaining: 'बाकी',
    budgetTotal: 'कुल योजना',
    budgetEmpty: 'अभी बजट नहीं। फसल योजना बनाएँ तो खर्च यहाँ दिखेगा।',
    budgetSeeds: 'बीज',
    budgetFertilizer: 'खाद',
    budgetIrrigation: 'सिंचाई',
    budgetLabour: 'मज़दूरी',
    budgetPest: 'कीट दवा',
    budgetOther: 'अन्य',
    feedbackTitle: 'सुझाव',
    feedbackLede: 'खेत में क्या मददगार है, या क्या ठीक करना है — लिखें।',
    feedbackPlaceholder: 'अपना सुझाव यहाँ लिखें…',
    feedbackSend: 'सुझाव भेजें',
    feedbackSent: 'धन्यवाद। आपका सुझाव भेज दिया गया।',
    feedbackRequired: 'पहले कुछ लिखें।',
    feedbackFailed: 'नहीं भेजा गया। फिर कोशिश करें।',
  },
  gu: {
    editProfile: 'પ્રોફાઇલ બદલો',
    changeTheme: 'થીમ બદલો',
    darkTheme: 'ડાર્ક',
    lightTheme: 'લાઇટ',
    changeLanguage: 'ભાષા બદલો',
    changePassword: 'પાસવર્ડ બદલો',
    enrolledSchemes: 'પાત્ર યોજનાઓ',
    farmBudget: 'ખેતીનું બજેટ',
    feedback: 'સૂચન',
    logout: 'લોગ આઉટ',
    logoutTitle: 'લોગ આઉટ કરો?',
    logoutBody: 'તમે એ જ મોબાઇલ નંબરથી ફરી લોગ ઇન કરી શકો છો.',
    cancel: 'રદ',
    back: 'પાછા',
    save: 'સેવ કરો',
    useThisLanguage: 'આ વાપરો',
    changeLanguageTitle: 'ભાષા બદલો',
    changeLanguageLede: 'એપમાં જે ભાષા જોઈએ તે પસંદ કરો.',
    passwordTitle: 'પાસવર્ડ બદલો',
    currentPassword: 'હાલનો પાસવર્ડ',
    newPassword: 'નવો પાસવર્ડ',
    confirmPassword: 'નવો પાસવર્ડ ફરી લખો',
    passwordConfirm: 'બરાબર',
    passwordMismatch: 'નવા પાસવર્ડ સરખા નથી.',
    passwordShort: 'નવો પાસવર્ડ ઓછામાં ઓછા 8 અક્ષરનો હોવો જોઈએ.',
    passwordWrong: 'હાલનો પાસવર્ડ ખોટો છે.',
    passwordChanged: 'પાસવર્ડ બદલાયો.',
    passwordFailed: 'પાસવર્ડ ન બદલાયો. ફરી પ્રયાસ કરો.',
    schemesTitle: 'પાત્ર યોજનાઓ',
    schemesEmpty: 'હજુ કોઈ યોજના મળી નથી. પ્રોફાઇલમાં જગ્યા અને જાતિ સેવ કરો.',
    schemesApplied: 'પાત્ર',
    schemesView: 'વિગત જુઓ',
    schemesLoadFailed: 'યોજનાઓ ખૂલી નહીં.',
    schemeDetail: 'યોજનાની વિગત',
    budgetTitle: 'ખેતીનું બજેટ',
    budgetSpent: 'ખર્ચ',
    budgetRemaining: 'બાકી',
    budgetTotal: 'કુલ યોજના',
    budgetEmpty: 'હજુ બજેટ નથી. પાક યોજના બનાવો તો ખર્ચ અહીં દેખાશે.',
    budgetSeeds: 'બીજ',
    budgetFertilizer: 'ખાતર',
    budgetIrrigation: 'સિંચાઈ',
    budgetLabour: 'મજૂરી',
    budgetPest: 'જીવાત દવા',
    budgetOther: 'અન્ય',
    feedbackTitle: 'સૂચન',
    feedbackLede: 'ખેતરમાં શું મદદરૂપ છે, અથવા શું સુધારવું — લખો.',
    feedbackPlaceholder: 'તમારું સૂચન અહીં લખો…',
    feedbackSend: 'સૂચન મોકલો',
    feedbackSent: 'આભાર. તમારું સૂચન મોકલાયું.',
    feedbackRequired: 'પહેલા કંઈક લખો.',
    feedbackFailed: 'મોકલાયું નહીં. ફરી પ્રયાસ કરો.',
  },
};

export function getProfileHubCopy(languageId: string): ProfileHubCopy {
  return HUB[languageId] ?? HUB.en;
}
