export type HomeCopy = {
  welcome: string;
  getPlanTitle: string;
  stepPhoto: string;
  stepSeePlan: string;
  stepFollow: string;
  takePicture: string;
  retake: string;
  looksGood: string;
  cameraDeniedTitle: string;
  cameraDeniedBody: string;
  cameraError: string;
  viewPlans: string;
  quickHeading: string;
  quickLede: string;
  money: string;
  cropHealth: string;
  fertilizer: string;
  pest: string;
  options: string;
  darkTheme: string;
  profileSoon: string;
  settingsSoon: string;
  languageSoon: string;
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
    getPlanTitle: 'Get your plan',
    stepPhoto: 'Take a picture',
    stepSeePlan: 'See your plan',
    stepFollow: 'Follow the plan',
    takePicture: 'Take a picture',
    retake: 'Retake',
    looksGood: 'Looks good',
    cameraDeniedTitle: 'Camera needed',
    cameraDeniedBody: 'Allow camera so you can photograph your field.',
    cameraError: 'Could not open the camera. Please try again.',
    viewPlans: 'View your plans',
    quickHeading: 'Quick help',
    quickLede: 'Tap what you need for the farm today.',
    money: 'Money help',
    cropHealth: 'Crop health',
    fertilizer: 'Fertilizer',
    pest: 'Pest care',
    options: 'Options',
    darkTheme: 'Dark theme',
    profileSoon: 'Profile — coming soon',
    settingsSoon: 'Settings — coming soon',
    languageSoon: 'Language — coming soon',
    close: 'Close',
    diagnoseMessage: 'Please look at this photo and make a crop plan for my field.',
    moneySoon: 'Loan, subsidy and farm money help will open here.',
    cropHealthSoon: 'Crop and soil health checks will open here.',
    fertilizerSoon: 'What to put in the soil, and when, will open here.',
    pestSoon: 'Bug and disease care will open here.',
  },
  hi: {
    welcome: 'स्वागत है,',
    getPlanTitle: 'अपनी योजना लें',
    stepPhoto: 'फोटो लें',
    stepSeePlan: 'योजना देखें',
    stepFollow: 'योजना अपनाएँ',
    takePicture: 'फोटो लें',
    retake: 'फिर लें',
    looksGood: 'फोटो ठीक है',
    cameraDeniedTitle: 'कैमरा चाहिए',
    cameraDeniedBody: 'खेत की फोटो लेने के लिए कैमरा चालू करें।',
    cameraError: 'कैमरा नहीं खुला। फिर कोशिश करें।',
    viewPlans: 'अपनी योजनाएँ देखें',
    quickHeading: 'जल्दी मदद',
    quickLede: 'आज खेत के लिए जो चाहिए, उस पर दबाएँ।',
    money: 'पैसे की मदद',
    cropHealth: 'फसल सेहत',
    fertilizer: 'खाद',
    pest: 'कीट दवा',
    options: 'विकल्प',
    darkTheme: 'डार्क थीम',
    profileSoon: 'प्रोफ़ाइल — जल्द',
    settingsSoon: 'सेटिंग — जल्द',
    languageSoon: 'भाषा — जल्द',
    close: 'बंद करें',
    diagnoseMessage: 'इस फोटो को देखकर मेरे खेत की फसल योजना बताएं।',
    moneySoon: 'कर्ज, योजना और पैसे की मदद यहाँ खुलेगी।',
    cropHealthSoon: 'फसल और मिट्टी की जाँच यहाँ खुलेगी।',
    fertilizerSoon: 'कौन सी खाद, कब डालें — यहाँ खुलेगा।',
    pestSoon: 'कीट और बीमारी की दवा यहाँ खुलेगी।',
  },
  gu: {
    welcome: 'સ્વાગત છે,',
    getPlanTitle: 'તમારી યોજના લો',
    stepPhoto: 'ફોટો લો',
    stepSeePlan: 'યોજના જુઓ',
    stepFollow: 'યોજના અપનાવો',
    takePicture: 'ફોટો લો',
    retake: 'ફરી લો',
    looksGood: 'ફોટો સારો છે',
    cameraDeniedTitle: 'કેમેરા જોઈએ',
    cameraDeniedBody: 'ખેતરનો ફોટો લેવા કેમેરા ચાલુ કરો.',
    cameraError: 'કેમેરો ખૂલ્યો નહીં. ફરી પ્રયાસ કરો.',
    viewPlans: 'તમારી યોજનાઓ જુઓ',
    quickHeading: 'ઝડપી મદદ',
    quickLede: 'આજે ખેતર માટે જે જોઈએ તેને દબાવો.',
    money: 'પૈસાની મદદ',
    cropHealth: 'પાકની તબિયત',
    fertilizer: 'ખાતર',
    pest: 'જીવાત દવા',
    options: 'વિકલ્પો',
    darkTheme: 'ડાર્ક થીમ',
    profileSoon: 'પ્રોફાઇલ — જલ્દી',
    settingsSoon: 'સેટિંગ — જલ્દી',
    languageSoon: 'ભાષા — જલ્દી',
    close: 'બંધ કરો',
    diagnoseMessage: 'આ ફોટો જોઈને મારા ખેતરની પાક યોજના આપો.',
    moneySoon: 'લોન, યોજના અને પૈસાની મદદ અહીં ખુલશે.',
    cropHealthSoon: 'પાક અને જમીનની તપાસ અહીં ખુલશે.',
    fertilizerSoon: 'કયું ખાતર, ક્યારે નાખવું — અહીં ખુલશે.',
    pestSoon: 'જીવાત અને રોગની દવા અહીં ખુલશે.',
  },
};

export function getHomeCopy(languageId: string): HomeCopy {
  return HOME[languageId] ?? HOME.en;
}
