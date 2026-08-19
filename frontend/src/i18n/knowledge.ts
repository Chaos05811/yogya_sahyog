export type KnowledgeItem = {
  id: string;
  title: string;
  body: string;
};

export type KnowledgeCopy = {
  title: string;
  lede: string;
  items: KnowledgeItem[];
};

const KNOWLEDGE: Record<string, KnowledgeCopy> = {
  en: {
    title: 'Farm knowledge',
    lede: 'Simple book knowledge you can use in the field.',
    items: [
      {
        id: 'soil',
        title: 'Know your soil first',
        body: 'A soil test every 2–3 years tells you pH, nitrogen, phosphorus and potash. Do not add urea or DAP by guess. Acid soil often needs lime; alkaline soil needs organic matter and gypsum advice from an officer.',
      },
      {
        id: 'seed',
        title: 'Choose seed with care',
        body: 'Buy certified seed of a variety suited to your district and season. Local landraces can be strong in drought, but mixed grain from last year often carries disease. Treat seed if the packet or KVK recommends it.',
      },
      {
        id: 'water',
        title: 'Water at the right time',
        body: 'Crops need water at flowering and grain filling more than every single day. Drip or furrow irrigation wastes less water than flooding. Water early morning or evening so less is lost to the sun.',
      },
      {
        id: 'compost',
        title: 'Feed the soil with compost',
        body: 'Farmyard manure and compost add carbon and slow nutrients. Mix dry leaves with dung, keep it moist, and turn the heap. Well-rotted compost smells like earth, not ammonia.',
      },
      {
        id: 'rotation',
        title: 'Rotate crops',
        body: 'Do not grow the same crop in the same plot every year. Follow a cereal with a pulse so the soil gains nitrogen. Rotation also breaks pest and disease cycles.',
      },
      {
        id: 'ipm',
        title: 'Spray is the last step',
        body: 'Integrated pest management starts with healthy seed, clean tools, and checking the field. Use neem or recommended bio-control when pests are few. Chemical spray only when the damage crosses the local threshold, and follow the waiting period before harvest.',
      },
    ],
  },
  hi: {
    title: 'खेती ज्ञान',
    lede: 'किताबी बातें जो खेत में काम आएँ।',
    items: [
      {
        id: 'soil',
        title: 'पहले मिट्टी जानें',
        body: 'हर 2–3 साल मिट्टी जाँच कराएँ — pH, नाइट्रोजन, फॉस्फोरस, पोटाश। यूरिया या DAP अंदाज़े से न डालें। अम्लीय मिट्टी में चूना, क्षारीय में गोबर खाद और अधिकारी की सलाह लें।',
      },
      {
        id: 'seed',
        title: 'बीज सोच-समझकर चुनें',
        body: 'अपने ज़िले और मौसम वाला प्रमाणित बीज लें। देशी किस्म सूखे में मज़बूत हो सकती है, पर पिछले साल का मिला बीज बीमारी ला सकता है। पैकेट या केवीके कहे तो बीज उपचार करें।',
      },
      {
        id: 'water',
        title: 'पानी सही समय पर',
        body: 'फूल और दाना भरते समय पानी सबसे ज़रूरी है, हर रोज़ नहीं। ड्रिप या नाली बाढ़ से कम पानी गँवाती है। सुबह या शाम सिंचाई करें।',
      },
      {
        id: 'compost',
        title: 'कम्पोस्ट से मिट्टी पालें',
        body: 'गोबर खाद और कम्पोस्ट कार्बन और धीरे पोषण देते हैं। सूखी पत्तियाँ और गोबर मिलाएँ, नम रखें, ढेर पलटें। पकी खाद मिट्टी जैसी महके, अमोनिया जैसी नहीं।',
      },
      {
        id: 'rotation',
        title: 'फसल चक्र बदलें',
        body: 'एक ही फसल हर साल एक खेत में न बोएँ। अनाज के बाद दाल बोएँ ताकि नाइट्रोजन बढ़े। कीट और बीमारी का चक्र भी टूटता है।',
      },
      {
        id: 'ipm',
        title: 'दवा आखिरी कदम है',
        body: 'समेकित कीट प्रबंधन स्वस्थ बीज, साफ़ औज़ार और खेत जाँच से शुरू होता है। कीट कम हों तो नीम या जैविक उपाय। रसायन तभी जब नुकसान सीमा पार हो, और कटाई से पहले प्रतीक्षा अवधि मानें।',
      },
    ],
  },
  gu: {
    title: 'ખેતી જ્ઞાન',
    lede: 'ચોપડીની વાતો જે ખેતરમાં કામ આવે.',
    items: [
      {
        id: 'soil',
        title: 'પહેલાં જમીન ઓળખો',
        body: 'દર 2–3 વર્ષે માટી તપાસ કરાવો — pH, નાઇટ્રોજન, ફોસ્ફરસ, પોટાશ. યુરિયા કે DAP અંદાજે ન નાખો. ઍસિડ જમીનમાં ચૂનો, ક્ષારીયમાં છાણિયું ખાતર અને અધિકારીની સલાહ લો.',
      },
      {
        id: 'seed',
        title: 'બીજ કાળજીથી પસંદ કરો',
        body: 'તમારા તાલુકા અને મોસમનું પ્રમાણિત બીજ લો. દેશી જાત સૂકામાં મજબૂત હોઈ શકે, પણ ગયા વર્ષનું મિક્સ બીજ રોગ લાવે. પેકેટ કે KVK કહે તો બીજ ઉપચાર કરો.',
      },
      {
        id: 'water',
        title: 'પાણી સાચા સમયે',
        body: 'ફૂલ અને દાણા ભરાય ત્યારે પાણી સૌથી જરૂરી છે, દરરોજ નહીં. ડ્રિપ કે નાળી પૂર કરતાં ઓછું પાણી વેડફે. સવારે કે સાંજે સિંચાઈ કરો.',
      },
      {
        id: 'compost',
        title: 'કમ્પોસ્ટથી જમીન પોષો',
        body: 'છાણિયું ખાતર અને કમ્પોસ્ટ કાર્બન અને ધીમું પોષણ આપે છે. સૂકાં પાંદડાં અને છાણ ભેળવો, ભેજ રાખો, ઢગલો ફેરવો. પાકેલું કમ્પોસ્ટ માટી જેવું વાસે, એમોનિયા જેવું નહીં.',
      },
      {
        id: 'rotation',
        title: 'પાક ફેરવો',
        body: 'એક જ પાક દર વર્ષે એક ખેતરમાં ન વાવો. અનાજ પછી કઠોળ વાવો જેથી નાઇટ્રોજન વધે. જીવાત અને રોગનું ચક્ર પણ તૂટે.',
      },
      {
        id: 'ipm',
        title: 'દવા છેલ્લું પગલું છે',
        body: 'સંકલિત જીવાત વ્યવસ્થાપન સ્વસ્થ બીજ, સાફ ઓજાર અને ખેતર તપાસથી શરૂ થાય. જીવાત ઓછી હોય તો લીમડો કે જૈવિક ઉપાય. રસાયણ ત્યારે જ જ્યારે નુકસાન મર્યાદા વટાવે, અને કાપણી પહેલાં રાહ જુઓ.',
      },
    ],
  },
};

export function getKnowledgeCopy(languageId: string): KnowledgeCopy {
  return KNOWLEDGE[languageId] ?? KNOWLEDGE.en;
}
