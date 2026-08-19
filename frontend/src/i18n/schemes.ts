export type SchemeItem = {
  id: string;
  tag: string;
  title: string;
  body: string;
};

export type SchemesCopy = {
  title: string;
  lede: string;
  items: SchemeItem[];
};

const SCHEMES: Record<string, SchemesCopy> = {
  en: {
    title: 'Government schemes',
    lede: 'Central government schemes that can help your farm. Ask your village officer or CSC for the latest form.',
    items: [
      {
        id: 'pm-kisan',
        tag: 'Income support',
        title: 'PM-Kisan',
        body: '₹6,000 a year in three instalments to eligible landholding farmer families. Keep Aadhaar linked to your bank account. Check status on pmkisan.gov.in or at the village agriculture office.',
      },
      {
        id: 'pmfby',
        tag: 'Insurance',
        title: 'PM Fasal Bima Yojana',
        body: 'Crop insurance against drought, flood, hail and pest. Enrol through the bank when you take a crop loan, or through the CSC before the cut-off date for the season.',
      },
      {
        id: 'kcc',
        tag: 'Credit',
        title: 'Kisan Credit Card',
        body: 'A revolving farm loan for seed, fertilizer, labour and allied work. Interest subvention is available if you repay on time. Apply at your bank or cooperative.',
      },
      {
        id: 'soil',
        tag: 'Soil',
        title: 'Soil Health Card',
        body: 'Free soil test that tells you pH and nutrients. Take a sample from the field to the agriculture department or Krishi Vigyan Kendra and follow the fertilizer dose on the card.',
      },
      {
        id: 'kusum',
        tag: 'Energy',
        title: 'PM-KUSUM',
        body: 'Subsidy for solar pumps and solar plants on farm land. Reduces diesel and electricity bills. Enquire at the state renewable energy agency or agriculture office.',
      },
      {
        id: 'e-nam',
        tag: 'Market',
        title: 'e-NAM / MSP procurement',
        body: 'Sell notified crops at the mandi or through e-NAM. Compare the local rate with MSP before you sell. Carry Aadhaar and land papers to the procurement centre.',
      },
    ],
  },
  hi: {
    title: 'सरकारी योजनाएँ',
    lede: 'केंद्र सरकार की योजनाएँ जो खेत में मदद कर सकती हैं। ताज़ा फॉर्म के लिए ग्राम अधिकारी या CSC से पूछें।',
    items: [
      {
        id: 'pm-kisan',
        tag: 'आय सहायता',
        title: 'पीएम-किसान',
        body: 'पात्र किसान परिवारों को साल में ₹6,000, तीन किस्तों में। आधार बैंक खाते से जुड़ा हो। स्थिति pmkisan.gov.in या कृषि कार्यालय पर देखें।',
      },
      {
        id: 'pmfby',
        tag: 'बीमा',
        title: 'पीएम फसल बीमा योजना',
        body: 'सूखा, बाढ़, ओला और कीट से फसल बीमा। फसल ऋण के साथ बैंक से, या सीजन की अंतिम तारीख से पहले CSC से नामांकन करें।',
      },
      {
        id: 'kcc',
        tag: 'कर्ज',
        title: 'किसान क्रेडिट कार्ड',
        body: 'बीज, खाद, मजदूरी के लिए घूमता कर्ज। समय पर चुकाने पर ब्याज छूट मिल सकती है। बैंक या सहकारी समिति में आवेदन करें।',
      },
      {
        id: 'soil',
        tag: 'मिट्टी',
        title: 'सॉइल हेल्थ कार्ड',
        body: 'मुफ्त मिट्टी जाँच — pH और पोषक तत्व। नमूना कृषि विभाग या केवीके ले जाएँ और कार्ड पर लिखी खाद मात्रा अपनाएँ।',
      },
      {
        id: 'kusum',
        tag: 'ऊर्जा',
        title: 'पीएम-कुसुम',
        body: 'सोलर पंप और खेत पर सोलर प्लांट के लिए सब्सिडी। डीजल-बिजली का खर्च घटता है। राज्य ऊर्जा एजेंसी या कृषि कार्यालय में पूछें।',
      },
      {
        id: 'e-nam',
        tag: 'बाज़ार',
        title: 'ई-नाम / MSP खरीद',
        body: 'अधिसूचित फसल मंडी या ई-नाम पर बेचें। बेचने से पहले MSP से भाव मिलाएँ। खरीद केंद्र पर आधार और जमीन के कागज़ रखें।',
      },
    ],
  },
  gu: {
    title: 'સરકારી યોજનાઓ',
    lede: 'કેન્દ્ર સરકારની યોજનાઓ જે ખેતરમાં મદદ કરે. નવા ફોર્મ માટે ગામ અધિકારી અથવા CSC પૂછો.',
    items: [
      {
        id: 'pm-kisan',
        tag: 'આવક સહાય',
        title: 'PM-Kisan',
        body: 'પાત્ર ખેડૂત પરિવારને વર્ષે ₹6,000, ત્રણ હપ્તામાં. આધાર બેંક ખાતા સાથે જોડાયેલું રાખો. સ્થિતિ pmkisan.gov.in અથવા કૃષિ કચેરીએ જુઓ.',
      },
      {
        id: 'pmfby',
        tag: 'વીમો',
        title: 'PM ફસલ બીમા યોજના',
        body: 'સૂકા, પૂર, કરા અને જીવાત સામે પાક વીમો. પાક લોન સાથે બેંકથી, અથવા સીઝનની છેલ્લી તારીખ પહેલાં CSCથી નામ નોંધાવો.',
      },
      {
        id: 'kcc',
        tag: 'ધિરાણ',
        title: 'કિસાન ક્રેડિટ કાર્ડ',
        body: 'બીજ, ખાતર, મજૂરી માટે ફરતી લોન. સમયસર ભરપાઈ કરો તો વ્યાજ રાહત મળે. બેંક અથવા સહકારીમાં અરજી કરો.',
      },
      {
        id: 'soil',
        tag: 'જમીન',
        title: 'સોઇલ હેલ્થ કાર્ડ',
        body: 'મફત માટી તપાસ — pH અને પોષક તત્વો. નમૂનો કૃષિ વિભાગ અથવા KVK લઈ જાઓ અને કાર્ડ પરની ખાતર માત્રા અનુસરો.',
      },
      {
        id: 'kusum',
        tag: 'ઊર્જા',
        title: 'PM-KUSUM',
        body: 'સોલર પંપ અને ખેતર પર સોલર પ્લાન્ટ માટે સબસિડી. ડીઝલ-વીજળીનો ખર્ચ ઘટે. રાજ્ય ઊર્જા એજન્સી અથવા કૃષિ કચેરીએ પૂછો.',
      },
      {
        id: 'e-nam',
        tag: 'બજાર',
        title: 'e-NAM / MSP ખરીદી',
        body: 'જાહેર પાક મંડી અથવા e-NAM પર વેચો. વેચતા પહેલાં MSP સાથે ભાવ સરખાવો. ખરીદ કેન્દ્રે આધાર અને જમીનના કાગળ રાખો.',
      },
    ],
  },
};

export function getSchemesCopy(languageId: string): SchemesCopy {
  return SCHEMES[languageId] ?? SCHEMES.en;
}
