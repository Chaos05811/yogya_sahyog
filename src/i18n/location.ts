export type LocationCopy = {
  title: string;
  lede: string;
  gpsOnly: string;
  gpsOnlyHint: string;
  markLand: string;
  markLandHint: string;
  drawLand: string;
  drawAnotherLand: string;
  drawing: string;
  useGps: string;
  clear: string;
  ok: string;
  totalArea: string;
  noLand: string;
  back: string;
};

const LOCATION: Record<string, LocationCopy> = {
  en: {
    title: 'Where is your land?',
    lede: 'Pick one. You can change this later.',
    gpsOnly: 'Use my location',
    gpsOnlyHint: 'Saves where you are standing now.',
    markLand: 'Draw my field',
    markLandHint: 'Tap the corners of your field on the map.',
    drawLand: 'Draw land',
    drawAnotherLand: 'Draw another land',
    drawing: 'Drawing...',
    useGps: 'Use GPS',
    clear: 'Clear',
    ok: 'OK',
    totalArea: 'Total area',
    noLand: 'No land selected yet. Draw one or more fields.',
    back: 'Back',
  },
  hi: {
    title: 'आपकी ज़मीन कहाँ है?',
    lede: 'एक चुनें। बाद में बदल सकते हैं।',
    gpsOnly: 'मेरी जगह सेव करें',
    gpsOnlyHint: 'जहाँ आप खड़े हैं, वह जगह सेव होगी।',
    markLand: 'खेत बनाएँ',
    markLandHint: 'नक्शे पर खेत के कोने दबाएँ।',
    drawLand: 'ज़मीन बनाएँ',
    drawAnotherLand: 'और ज़मीन बनाएँ',
    drawing: 'बना रहे हैं...',
    useGps: 'GPS चलाएँ',
    clear: 'मिटाएँ',
    ok: 'ठीक है',
    totalArea: 'कुल क्षेत्र',
    noLand: 'अभी खेत नहीं चुना। एक या ज़्यादा खेत बनाएँ।',
    back: 'वापस',
  },
  gu: {
    title: 'તમારી જમીન ક્યાં છે?',
    lede: 'એક પસંદ કરો. પછી બદલી શકાય.',
    gpsOnly: 'મારી જગ્યા સેવ કરો',
    gpsOnlyHint: 'તમે જ્યાં ઊભા છો તે જગ્યા સેવ થશે.',
    markLand: 'ખેતર દોરો',
    markLandHint: 'નકશા પર ખેતરના ખૂણા દબાવો.',
    drawLand: 'જમીન દોરો',
    drawAnotherLand: 'બીજી જમીન દોરો',
    drawing: 'દોરી રહ્યા છીએ...',
    useGps: 'GPS ચલાવો',
    clear: 'સાફ',
    ok: 'બરાબર',
    totalArea: 'કુલ વિસ્તાર',
    noLand: 'હજુ ખેતર પસંદ નથી. એક કે વધુ ખેતર દોરો.',
    back: 'પાછા',
  },
};

export function getLocationCopy(languageId: string): LocationCopy {
  return LOCATION[languageId] ?? LOCATION.en;
}
