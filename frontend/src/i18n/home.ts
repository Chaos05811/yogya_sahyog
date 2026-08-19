export type HomeCopy = {
  welcome: string;
  getPlanTitle: string;
  stepPhoto: string;
  stepUpload: string;
  stepAnalysis: string;
  takePicture: string;
  uploadPhoto: string;
  retake: string;
  ok: string;
  back: string;
  camera: string;
  gallery: string;
  cancel: string;
  photoSourceTitle: string;
  photoSourceLede: string;
  cameraDeniedTitle: string;
  cameraDeniedBody: string;
  galleryDeniedTitle: string;
  galleryDeniedBody: string;
  cameraError: string;
  viewPlans: string;
  quickHeading: string;
  quickLede: string;
  money: string;
  cropHealth: string;
  fertilizer: string;
  pest: string;
  schemes: string;
  options: string;
  darkTheme: string;
  changeLanguage: string;
  logout: string;
  logoutTitle: string;
  logoutBody: string;
  changeLanguageTitle: string;
  changeLanguageLede: string;
  useThisLanguage: string;
  close: string;
  diagnoseMessage: string;
  moneySoon: string;
  cropHealthSoon: string;
  fertilizerSoon: string;
  pestSoon: string;
};

const HOME: Record<string, HomeCopy> = {
  en: {
    welcome: 'Welcome,',
    getPlanTitle: 'Get your crop health check',
    stepPhoto: 'Take a picture',
    stepUpload: 'Upload',
    stepAnalysis: 'Get analysis',
    takePicture: 'Take a picture',
    uploadPhoto: 'Upload',
    retake: 'Retake',
    ok: 'OK',
    back: 'Back',
    camera: 'Camera',
    gallery: 'Gallery',
    cancel: 'Cancel',
    photoSourceTitle: 'Add a photo',
    photoSourceLede: 'Take a new picture or pick one from gallery.',
    cameraDeniedTitle: 'Camera needed',
    cameraDeniedBody: 'Allow camera so you can photograph your field.',
    galleryDeniedTitle: 'Gallery needed',
    galleryDeniedBody: 'Allow photos so you can upload from gallery.',
    cameraError: 'Could not open the photo. Please try again.',
    viewPlans: 'View your plans',
    quickHeading: 'Quick help',
    quickLede: 'Tap what you need for the farm today.',
    money: 'Financial Support',
    cropHealth: 'Crop health',
    fertilizer: 'Fertilizer Advice',
    pest: 'Pest Diagnosis',
    schemes: 'Government Schemes',
    options: 'Options',
    darkTheme: 'Dark theme',
    changeLanguage: 'Change language',
    logout: 'Log out',
    logoutTitle: 'Log out?',
    logoutBody: 'You can log in again with the same mobile number.',
    changeLanguageTitle: 'Change your language',
    changeLanguageLede: 'You are already in the app. Pick the language you want to use.',
    useThisLanguage: 'Use this',
    close: 'Close',
    diagnoseMessage: 'Please look at this photo and tell me about my crop health.',
    moneySoon: 'Loan, subsidy and farm money help will open here.',
    cropHealthSoon: 'Crop and soil health checks will open here.',
    fertilizerSoon: 'What to put in the soil, and when, will open here.',
    pestSoon: 'Bug and disease care will open here.',
  },
  hi: {
    welcome: 'स्वागत है,',
    getPlanTitle: 'फसल सेहत जाँच लें',
    stepPhoto: 'फोटो लें',
    stepUpload: 'अपलोड',
    stepAnalysis: 'जांच पाएँ',
    takePicture: 'फोटो लें',
    uploadPhoto: 'अपलोड',
    retake: 'फिर लें',
    ok: 'ठीक है',
    back: 'वापस',
    camera: 'कैमरा',
    gallery: 'गैलरी',
    cancel: 'रद्द',
    photoSourceTitle: 'फोटो जोड़ें',
    photoSourceLede: 'नया फोटो लें या गैलरी से चुनें।',
    cameraDeniedTitle: 'कैमरा चाहिए',
    cameraDeniedBody: 'खेत की फोटो लेने के लिए कैमरा चालू करें।',
    galleryDeniedTitle: 'गैलरी चाहिए',
    galleryDeniedBody: 'गैलरी से फोटो चुनने की अनुमति दें।',
    cameraError: 'फोटो नहीं खुला। फिर कोशिश करें।',
    viewPlans: 'अपनी योजनाएँ देखें',
    quickHeading: 'जल्दी मदद',
    quickLede: 'आज खेत के लिए जो चाहिए, उस पर दबाएँ।',
    money: 'वित्तीय सहायता',
    cropHealth: 'फसल सेहत',
    fertilizer: 'खाद सलाह',
    pest: 'कीट पहचान',
    schemes: 'सरकारी योजनाएँ',
    options: 'विकल्प',
    darkTheme: 'डार्क थीम',
    changeLanguage: 'भाषा बदलें',
    logout: 'लॉग आउट',
    logoutTitle: 'लॉग आउट करें?',
    logoutBody: 'आप उसी मोबाइल नंबर से फिर लॉग इन कर सकते हैं।',
    changeLanguageTitle: 'भाषा बदलें',
    changeLanguageLede: 'आप ऐप में हैं। अब जो भाषा चाहिए, वह चुनें।',
    useThisLanguage: 'यही चलाएँ',
    close: 'बंद करें',
    diagnoseMessage: 'इस फोटो को देखकर मेरी फसल की सेहत बताएं।',
    moneySoon: 'कर्ज, योजना और पैसे की मदद यहाँ खुलेगी।',
    cropHealthSoon: 'फसल और मिट्टी की जाँच यहाँ खुलेगी।',
    fertilizerSoon: 'कौन सी खाद, कब डालें — यहाँ खुलेगा।',
    pestSoon: 'कीट और बीमारी की दवा यहाँ खुलेगी।',
  },
  gu: {
    welcome: 'સ્વાગત છે,',
    getPlanTitle: 'પાકની તબિયત તપાસ લો',
    stepPhoto: 'ફોટો લો',
    stepUpload: 'અપલોડ',
    stepAnalysis: 'તપાસ મેળવો',
    takePicture: 'ફોટો લો',
    uploadPhoto: 'અપલોડ',
    retake: 'ફરી લો',
    ok: 'બરાબર',
    back: 'પાછા',
    camera: 'કેમેરા',
    gallery: 'ગેલેરી',
    cancel: 'રદ',
    photoSourceTitle: 'ફોટો ઉમેરો',
    photoSourceLede: 'નવો ફોટો લો અથવા ગેલેરીમાંથી પસંદ કરો.',
    cameraDeniedTitle: 'કેમેરા જોઈએ',
    cameraDeniedBody: 'ખેતરનો ફોટો લેવા કેમેરા ચાલુ કરો.',
    galleryDeniedTitle: 'ગેલેરી જોઈએ',
    galleryDeniedBody: 'ગેલેરીમાંથી ફોટો પસંદ કરવાની પરવાનગી આપો.',
    cameraError: 'ફોટો ખૂલ્યો નહીં. ફરી પ્રયાસ કરો.',
    viewPlans: 'તમારી યોજનાઓ જુઓ',
    quickHeading: 'ઝડપી મદદ',
    quickLede: 'આજે ખેતર માટે જે જોઈએ તેને દબાવો.',
    money: 'નાણાકીય સહાય',
    cropHealth: 'પાકની તબિયત',
    fertilizer: 'ખાતર સલાહ',
    pest: 'જીવાત નિદાન',
    schemes: 'સરકારી યોજનાઓ',
    options: 'વિકલ્પો',
    darkTheme: 'ડાર્ક થીમ',
    changeLanguage: 'ભાષા બદલો',
    logout: 'લોગ આઉટ',
    logoutTitle: 'લોગ આઉટ કરો?',
    logoutBody: 'તમે એ જ મોબાઇલ નંબરથી ફરી લોગ ઇન કરી શકો છો.',
    changeLanguageTitle: 'ભાષા બદલો',
    changeLanguageLede: 'તમે એપમાં છો. હવે જે ભાષા જોઈએ તે પસંદ કરો.',
    useThisLanguage: 'આ વાપરો',
    close: 'બંધ કરો',
    diagnoseMessage: 'આ ફોટો જોઈને મારા પાકની તબિયત કહો.',
    moneySoon: 'લોન, યોજના અને પૈસાની મદદ અહીં ખુલશે.',
    cropHealthSoon: 'પાક અને જમીનની તપાસ અહીં ખુલશે.',
    fertilizerSoon: 'કયું ખાતર, ક્યારે નાખવું — અહીં ખુલશે.',
    pestSoon: 'જીવાત અને રોગની દવા અહીં ખુલશે.',
  },
};

export function getHomeCopy(languageId: string): HomeCopy {
  return HOME[languageId] ?? HOME.en;
}
