export type NewsItem = {
  id: string;
  tag: string;
  title: string;
  body: string;
};

export type NewsCopy = {
  title: string;
  lede: string;
  items: NewsItem[];
};

const NEWS: Record<string, NewsCopy> = {
  en: {
    title: 'Farm news',
    lede: 'What matters for the field this week.',
    items: [
      {
        id: 'monsoon',
        tag: 'Weather',
        title: 'Monsoon watch for kharif sowing',
        body: 'Keep seed and fertilizer ready, but wait for enough soil moisture before sowing. Dry spells after first rain can weaken young plants.',
      },
      {
        id: 'msp',
        tag: 'Market',
        title: 'Check MSP before you sell grain',
        body: 'Compare the local mandi rate with the government MSP. If the mandi is far below MSP, ask your cooperative or procurement centre first.',
      },
      {
        id: 'kisan',
        tag: 'Scheme',
        title: 'PM-Kisan installment reminder',
        body: 'Keep your Aadhaar-linked bank account active. If a payment is missing, check the PM-Kisan portal or ask the village agriculture officer.',
      },
      {
        id: 'pest',
        tag: 'Crop care',
        title: 'Early pest watch after rain',
        body: 'Walk the field in the morning. Look under leaves for eggs and sticky honeydew. Catching pests early means less spray later.',
      },
    ],
  },
  hi: {
    title: 'खेत समाचार',
    lede: 'इस हफ्ते खेत के लिए ज़रूरी बातें।',
    items: [
      {
        id: 'monsoon',
        tag: 'मौसम',
        title: 'खरीफ बुवाई के लिए मानसून देखें',
        body: 'बीज और खाद तैयार रखें, पर पर्याप्त नमी आने के बाद ही बोएँ। पहली बारिश के बाद सूखा पड़े तो पौधे कमज़ोर हो सकते हैं।',
      },
      {
        id: 'msp',
        tag: 'बाज़ार',
        title: 'अनाज बेचने से पहले MSP देखें',
        body: 'मंडी भाव की तुलना सरकारी MSP से करें। मंडी बहुत कम हो तो सहकारी समिति या खरीद केंद्र पूछें।',
      },
      {
        id: 'kisan',
        tag: 'योजना',
        title: 'पीएम-किसान किस्त याद रखें',
        body: 'आधार से जुड़ा बैंक खाता चालू रखें। किस्त न आए तो पोर्टल देखें या कृषि अधिकारी से पूछें।',
      },
      {
        id: 'pest',
        tag: 'फसल देखभाल',
        title: 'बारिश के बाद कीट जाँच',
        body: 'सुबह खेत में घूमें। पत्तों के नीचे अंडे और चिपचिपा रस देखें। जल्दी पकड़ें तो बाद में दवा कम लगेगी।',
      },
    ],
  },
  gu: {
    title: 'ખેત સમાચાર',
    lede: 'આ અઠવાડિયે ખેતર માટે જરૂરી વાતો.',
    items: [
      {
        id: 'monsoon',
        tag: 'હવામાન',
        title: 'ખરીફ વાવણી માટે ચોમાસું જુઓ',
        body: 'બીજ અને ખાતર તૈયાર રાખો, પણ પૂરતી ભેજ પછી જ વાવો. પહેલી વરસાદ પછી સૂકું પડે તો છોડ નબળા પડે.',
      },
      {
        id: 'msp',
        tag: 'બજાર',
        title: 'અનાજ વેચતા પહેલાં MSP જુઓ',
        body: 'મંડી ભાવની સરખામણી સરકારી MSP સાથે કરો. મંડી ઓછી હોય તો સહકારી અથવા ખરીદ કેન્દ્ર પૂછો.',
      },
      {
        id: 'kisan',
        tag: 'યોજના',
        title: 'PM-Kisan હપ્તો યાદ રાખો',
        body: 'આધાર સાથે જોડાયેલું બેંક ખાતું ચાલુ રાખો. હપ્તો ન આવે તો પોર્ટલ જુઓ અથવા કૃષિ અધિકારીને પૂછો.',
      },
      {
        id: 'pest',
        tag: 'પાક સંભાળ',
        title: 'વરસાદ પછી જીવાત તપાસ',
        body: 'સવારે ખેતરમાં ફરો. પાંદડા નીચે ઈંડા અને ચીકણો રસ જુઓ. વહેલા પકડો તો દવા ઓછી લાગે.',
      },
    ],
  },
};

export function getNewsCopy(languageId: string): NewsCopy {
  return NEWS[languageId] ?? NEWS.en;
}
