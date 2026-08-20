export type ProfileCopy = {
  title: string;
  edit: string;
  save: string;
  cancel: string;
  name: string;
  phone: string;
  village: string;
  caste: string;
  casteHint: string;
  casteNone: string;
  casteGeneral: string;
  casteObc: string;
  casteSc: string;
  casteSt: string;
  land: string;
  gps: string;
  noVillage: string;
  noLand: string;
  noGps: string;
  changeLand: string;
  nameRequired: string;
  phoneInvalid: string;
  phoneTaken: string;
  saveFailed: string;
  saved: string;
  notSignedIn: string;
};

const PROFILE: Record<string, ProfileCopy> = {
  en: {
    title: 'Your profile',
    edit: 'Edit',
    save: 'Save',
    cancel: 'Cancel',
    name: 'Name',
    phone: 'Mobile number',
    village: 'Village / place',
    caste: 'Caste category',
    casteHint: 'Optional. Used only to match eligible farm schemes.',
    casteNone: 'Not specified',
    casteGeneral: 'General',
    casteObc: 'OBC',
    casteSc: 'SC',
    casteSt: 'ST',
    land: 'Land',
    gps: 'Farm location',
    noVillage: 'Not saved yet',
    noLand: 'No field marked',
    noGps: 'No farm location saved',
    changeLand: 'Change land on map',
    nameRequired: 'Please write your name.',
    phoneInvalid: 'Enter a 10-digit mobile number.',
    phoneTaken: 'This mobile number is already used.',
    saveFailed: 'Could not save. Try again.',
    saved: 'Saved.',
    notSignedIn: 'No account found. Please log in again.',
  },
  hi: {
    title: 'आपकी प्रोफ़ाइल',
    edit: 'बदलें',
    save: 'सेव करें',
    cancel: 'रद्द',
    name: 'नाम',
    phone: 'मोबाइल नंबर',
    village: 'गाँव / जगह',
    caste: 'जाति श्रेणी',
    casteHint: 'वैकल्पिक। केवल पात्र योजनाएँ दिखाने के लिए।',
    casteNone: 'नहीं बताया',
    casteGeneral: 'सामान्य',
    casteObc: 'ओबीसी',
    casteSc: 'एससी',
    casteSt: 'एसटी',
    land: 'ज़मीन',
    gps: 'खेत की जगह',
    noVillage: 'अभी नहीं लिखा',
    noLand: 'खेत नहीं चुना',
    noGps: 'खेत की जगह नहीं बची',
    changeLand: 'नक्शे पर ज़मीन बदलें',
    nameRequired: 'अपना नाम लिखें।',
    phoneInvalid: '10 अंक का मोबाइल नंबर डालें।',
    phoneTaken: 'यह नंबर पहले से लगा हुआ है।',
    saveFailed: 'सेव नहीं हुआ। फिर कोशिश करें।',
    saved: 'सेव हो गया।',
    notSignedIn: 'खाता नहीं मिला। फिर लॉग इन करें।',
  },
  gu: {
    title: 'તમારી પ્રોફાઇલ',
    edit: 'બદલો',
    save: 'સેવ કરો',
    cancel: 'રદ',
    name: 'નામ',
    phone: 'મોબાઇલ નંબર',
    village: 'ગામ / જગ્યા',
    caste: 'જાતિ શ્રેણી',
    casteHint: 'વૈકલ્પિક. ફક્ત યોગ્ય યોજનાઓ બતાવવા માટે.',
    casteNone: 'નથી જણાવ્યું',
    casteGeneral: 'જનરલ',
    casteObc: 'ઓબીસી',
    casteSc: 'એસસી',
    casteSt: 'એસટી',
    land: 'જમીન',
    gps: 'ખેતરની જગ્યા',
    noVillage: 'હજુ લખ્યું નથી',
    noLand: 'ખેતર પસંદ નથી',
    noGps: 'ખેતરની જગ્યા સેવ નથી',
    changeLand: 'નકશા પર જમીન બદલો',
    nameRequired: 'તમારું નામ લખો.',
    phoneInvalid: '10 અંકનો મોબાઇલ નંબર નાખો.',
    phoneTaken: 'આ નંબર પહેલેથી વપરાયેલો છે.',
    saveFailed: 'સેવ ન થયું. ફરી પ્રયાસ કરો.',
    saved: 'સેવ થયું.',
    notSignedIn: 'ખાતું ન મળ્યું. ફરી લોગ ઇન કરો.',
  },
};

export function getProfileCopy(languageId: string): ProfileCopy {
  return PROFILE[languageId] ?? PROFILE.en;
}
