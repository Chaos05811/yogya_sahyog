export type KnowledgeItem = {
  id: string;
  title: string;
  body: string;
};

export type KnowledgeCopy = {
  title: string;
  lede: string;
  searchPlaceholder: string;
  searchA11y: string;
  clearSearch: string;
  localSection: string;
  librarySection: string;
  resultsSection: string;
  searching: string;
  noLocal: string;
  noResults: string;
  searchFailed: string;
  tipLabel: string;
  sourceLabel: string;
  openDetail: string;
  detailTitle: string;
  detailSubtitle: string;
  detailLoading: string;
  detailFailed: string;
  contextLabel: string;
  answerLabel: string;
  sourcesLabel: string;
  noAnswer: string;
  noSources: string;
  retry: string;
  items: KnowledgeItem[];
};

const KNOWLEDGE: Record<string, KnowledgeCopy> = {
  en: {
    title: 'Farm knowledge',
    lede: 'Simple book knowledge you can use in the field.',
    searchPlaceholder: 'Search soil, seed, water, pests…',
    searchA11y: 'Search farm knowledge',
    clearSearch: 'Clear search',
    localSection: 'From this guide',
    librarySection: 'Guide',
    resultsSection: 'From knowledge base',
    searching: 'Searching knowledge…',
    noLocal: 'No matching tips in this guide.',
    noResults: 'No knowledge base matches yet. Try different words.',
    searchFailed: 'Could not reach the knowledge base. Showing local tips only.',
    tipLabel: 'Tip',
    sourceLabel: 'Source',
    openDetail: 'Open full guide',
    detailTitle: 'Knowledge',
    detailSubtitle: 'From the farm knowledge base',
    detailLoading: 'Fetching from knowledge base…',
    detailFailed: 'Could not load knowledge for this topic.',
    contextLabel: 'About this topic',
    answerLabel: 'Guidance',
    sourcesLabel: 'From knowledge base',
    noAnswer: 'No written summary yet — see passages below.',
    noSources: 'No matching passages in the knowledge base.',
    retry: 'Try again',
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
    searchPlaceholder: 'मिट्टी, बीज, पानी, कीट खोजें…',
    searchA11y: 'खेती ज्ञान खोजें',
    clearSearch: 'खोज साफ़ करें',
    localSection: 'इस गाइड से',
    librarySection: 'गाइड',
    resultsSection: 'ज्ञान आधार से',
    searching: 'ज्ञान खोज रहा है…',
    noLocal: 'इस गाइड में कोई मिलान नहीं।',
    noResults: 'ज्ञान आधार में अभी मिलान नहीं। दूसरे शब्द आज़माएँ।',
    searchFailed: 'ज्ञान आधार नहीं मिला। केवल स्थानीय सुझाव दिखा रहे हैं।',
    tipLabel: 'सुझाव',
    sourceLabel: 'स्रोत',
    openDetail: 'पूरी जानकारी खोलें',
    detailTitle: 'ज्ञान',
    detailSubtitle: 'खेती ज्ञान आधार से',
    detailLoading: 'ज्ञान आधार से ला रहे हैं…',
    detailFailed: 'इस विषय की जानकारी नहीं मिल सकी।',
    contextLabel: 'इस विषय के बारे में',
    answerLabel: 'मार्गदर्शन',
    sourcesLabel: 'ज्ञान आधार से',
    noAnswer: 'सारांश अभी नहीं — नीचे अंश देखें।',
    noSources: 'ज्ञान आधार में कोई मिलान नहीं मिला।',
    retry: 'फिर कोशिश करें',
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
    searchPlaceholder: 'માટી, બીજ, પાણી, જીવાત શોધો…',
    searchA11y: 'ખેતી જ્ઞાન શોધો',
    clearSearch: 'શોધ સાફ કરો',
    localSection: 'આ માર્ગદર્શિકામાંથી',
    librarySection: 'માર્ગદર્શિકા',
    resultsSection: 'જ્ઞાન આધારમાંથી',
    searching: 'જ્ઞાન શોધી રહ્યા છીએ…',
    noLocal: 'આ માર્ગદર્શિકામાં કોઈ મેળ નથી.',
    noResults: 'જ્ઞાન આધારમાં હજુ મેળ નથી. અલગ શબ્દો અજમાવો.',
    searchFailed: 'જ્ઞાન આધાર સુધી પહોંચી શક્યા નહીં. ફક્ત સ્થાનિક સૂચનો બતાવી રહ્યા છીએ.',
    tipLabel: 'સૂચન',
    sourceLabel: 'સ્ત્રોત',
    openDetail: 'સંપૂર્ણ માર્ગદર્શિકા ખોલો',
    detailTitle: 'જ્ઞાન',
    detailSubtitle: 'ખેતી જ્ઞાન આધારમાંથી',
    detailLoading: 'જ્ઞાન આધારમાંથી લાવી રહ્યા છીએ…',
    detailFailed: 'આ વિષયની માહિતી મળી નહીં.',
    contextLabel: 'આ વિષય વિશે',
    answerLabel: 'માર્ગદર્શન',
    sourcesLabel: 'જ્ઞાન આધારમાંથી',
    noAnswer: 'સારાંશ હજુ નથી — નીચે ફકરા જુઓ.',
    noSources: 'જ્ઞાન આધારમાં કોઈ મેળ નથી.',
    retry: 'ફરી પ્રયાસ કરો',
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
