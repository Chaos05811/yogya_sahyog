export type QuickHelpCopy = {
  pest: {
    title: string;
    subtitle: string;
    checkLead: string;
    checkVisible: string;
    checkReady: string;
    preparing: string;
    scan: string;
    cameraNeeded: string;
    galleryNeeded: string;
    allowAccess: string;
    scanFailed: string;
    diagnoseFailed: string;
    camera: string;
    gallery: string;
    cancel: string;
    photoSourceTitle: string;
    photoSourceLede: string;
    retake: string;
    ok: string;
    back: string;
    kicker: string;
    headline: string;
    support: string;
    lensPreparing: string;
    photoReady: string;
    replace: string;
    remove: string;
    takePicture: string;
    uploadPhoto: string;
    caption: string;
  };
  pestResult: {
    title: string;
    subtitleLive: string;
    subtitleDemo: string;
    stripTitle: string;
    probableIssue: string;
    date: string;
    confidence: string;
    stripHint: string;
    photoCaption: string;
    means: string;
    treatment: string;
    prevention: string;
    treatmentFallback: string;
    safety: string;
    askAi: string;
    checkAnother: string;
    leafReport: string;
    demoReport: string;
    probableDisease: string;
    confidenceLabel: string;
    severityLabel: string;
    basisLive: string;
    basisDemo: string;
    mediumConfidence: string;
    lowConfidence: string;
    high: string;
    moderate: string;
    low: string;
  };
  fertilizerAdvice: {
    title: string;
    subtitle: string;
    yourFarm: string;
    farmPrefix: string;
    cropQuestion: string;
    selectCrop: string;
    selectCropA11y: string;
    plantsQuestion: string;
    plantsPlaceholder: string;
    plantsA11y: string;
    plantsHelper: string;
    areaQuestion: string;
    chooseAreaA11y: string;
    useSavedTitle: string;
    useSavedSub: string;
    drawMapTitle: string;
    drawMapSub: string;
    selectedArea: string;
    chooseAreaHelper: string;
    submit: string;
    submitting: string;
    submitA11y: string;
    loading: string;
    noFarmTitle: string;
    noFarmBody: string;
    mapNeededTitle: string;
    mapNeededBody: string;
    adviceOnly: string;
    alertTitle: string;
    errorFallback: string;
  };
  fertilizerResult: {
    title: string;
    statusPill: string;
    areaMap: string;
    areaSaved: string;
    nutrientsTitle: string;
    nutrientsSupport: string;
    soilAvailable: string;
    cropNeed: string;
    difference: string;
    shortfall: string;
    surplus: string;
    balanced: string;
    modelDose: string;
    needLabel: string;
    unitKgHa: string;
    whyNutrients: string;
    whyN: string;
    whyP: string;
    whyK: string;
    fertilizerTitle: string;
    grade: string;
    whenTitle: string;
    whatNowTitle: string;
    whatNowSupport: string;
    organicTitle: string;
    organicSub: string;
    organicA11y: string;
    safety: string;
    addToPlan: string;
    addToPlanA11y: string;
    savedNote: string;
    savedAlertTitle: string;
    adjust: string;
    adjustA11y: string;
    askAi: string;
    askAiA11y: string;
    levelHigh: string;
    levelModerate: string;
    levelLow: string;
  };
  financialSupport: {
    title: string;
    subtitle: string;
    step: string;
    intro: string;
    cropQuestion: string;
    selectCrop: string;
    selectCropA11y: string;
    landQuestion: string;
    landA11y: string;
    unitA11y: string;
    acre: string;
    hectare: string;
    unitHelperPrefix: string;
    unitHelperSuffix: string;
    budgetQuestion: string;
    budgetA11y: string;
    budgetPlaceholder: string;
    submit: string;
    submitting: string;
    submitA11y: string;
    errorFallback: string;
  };
  financialEstimate: {
    title: string;
    subtitle: string;
    step: string;
    estimatedCost: string;
    availableBudget: string;
    difference: string;
    shortfallWord: string;
    remainingWord: string;
    statusShortfall: string;
    statusManageable: string;
    statusComfortable: string;
    /** Template: use `{amount}` for the formatted currency. */
    statusShortfallMsg: string;
    statusManageableMsg: string;
    statusComfortableMsg: string;
    coverageCaptionBudget: string;
    coverageCaptionCost: string;
    coverageLabel: string;
    sectionTitle: string;
    supportTitleShortfall: string;
    supportTitleOk: string;
    supportBodyShortfall: string;
    supportBodyOk: string;
    exploreSchemes: string;
    viewSchemes: string;
    schemesA11y: string;
    adjust: string;
    adjustA11y: string;
    notice: string;
    basisPrefix: string;
    acre: string;
    acres: string;
    hectare: string;
    hectares: string;
    categoryLabels: {
      seeds: string;
      fertilizer: string;
      irrigation: string;
      labour: string;
      pestManagement: string;
      other: string;
    };
    categoryNotes: {
      seeds: string;
      fertilizer: string;
      irrigation: string;
      labour: string;
      pestManagement: string;
      other: string;
    };
  };
  schemes: {
    title: string;
    subtitle: string;
    /** GovernmentSchemesScreen page lede */
    lede: string;
    /** SchemesScreen notice when list is ready */
    readyNote: string;
    loading: string;
    empty: string;
    emptySaveLocation: string;
    loadFailed: string;
    fromEstimate: string;
    stateLabel: string;
    casteLabel: string;
    location: string;
    caste: string;
    casteMissing: string;
    nationalSection: string;
    stateSection: string;
    allIndia: string;
    stateTag: string;
    support: string;
    supportFallback: string;
    bodyFallback: string;
    who: string;
    whoFallback: string;
    tapHint: string;
    translating: string;
    translatedProgress: string;
    of: string;
    schemesWord: string;
    searchPlaceholder: string;
    searchA11y: string;
    clearSearch: string;
    noResults: string;
    searching: string;
    searchFailed: string;
    eligibleSection: string;
    resultsSection: string;
    showAll: string;
    showLess: string;
  };
  schemeDetail: {
    eyebrow: string;
    close: string;
    allIndia: string;
    allFarmers: string;
    offers: string;
    who: string;
    about: string;
    benefits: string;
    exclusions: string;
    apply: string;
    note: string;
    openOfficial: string;
  };
};

const QUICK_HELP: Record<string, QuickHelpCopy> = {
  en: {
    pest: {
      title: 'Pest Diagnosis',
      subtitle: 'Upload a leaf photo for a disease reading and treatment advice.',
      checkLead: 'Make sure the affected leaf area is clear and well lit.',
      checkVisible: '✓ Subject is clearly visible',
      checkReady: '✓ Image is ready for scanning',
      preparing: 'Scanning leaf health and preparing your report…',
      scan: 'Scan plant',
      cameraNeeded: 'Camera needed',
      galleryNeeded: 'Gallery needed',
      allowAccess: 'Allow access so you can add one crop photograph.',
      scanFailed: 'Scan failed',
      diagnoseFailed: 'Could not diagnose this photo. Try again.',
      camera: 'Camera',
      gallery: 'Gallery',
      cancel: 'Cancel',
      photoSourceTitle: 'Replace crop photo',
      photoSourceLede: 'Take a new picture or pick one from gallery.',
      retake: 'Retake',
      ok: 'OK',
      back: 'Back',
      kicker: 'FIELD LENS',
      headline: 'Photograph the affected crop',
      support: 'Keep the affected area clear and in focus.',
      lensPreparing: 'Preparing…',
      photoReady: 'Photo ready',
      replace: 'Replace',
      remove: 'Remove',
      takePicture: 'Take a picture',
      uploadPhoto: 'Upload photo',
      caption: 'Photos stay on your device during this demonstration.',
    },
    pestResult: {
      title: 'Crop health report',
      subtitleLive: 'CNN leaf reading with treatment advice',
      subtitleDemo: 'Preliminary assessment',
      stripTitle: 'Scan summary',
      probableIssue: 'Probable issue',
      date: 'Date',
      confidence: 'Model confidence',
      stripHint: 'Confirm with a local agri officer before heavy chemical spray.',
      photoCaption: 'Photo you scanned',
      means: 'What this means',
      treatment: 'Treatment',
      prevention: 'Prevention',
      treatmentFallback: 'Follow local agri advice for this leaf condition.',
      safety:
        'This report uses the leaf disease model, then plain-language advice. It is not a lab certificate — get a field officer to confirm if the crop is spreading fast.',
      askAi: 'Ask Yogya Sahyog',
      checkAnother: 'Check another image',
      leafReport: 'Leaf model report',
      demoReport: 'Demo assessment',
      probableDisease: 'Probable disease',
      confidenceLabel: 'Confidence',
      severityLabel: 'Severity',
      basisLive: 'Based on the CNN leaf reading, explained in plain language for your field.',
      basisDemo: 'Based on the photo and context you provided.',
      mediumConfidence: 'Medium confidence',
      lowConfidence: 'Low confidence',
      high: 'High',
      moderate: 'Moderate',
      low: 'Low',
    },
    fertilizerAdvice: {
      title: 'Fertilizer Advice',
      subtitle: 'Get crop and area-based nutrient guidance.',
      yourFarm: 'Your farm',
      farmPrefix: 'Farm •',
      cropQuestion: 'Which crop are you growing?',
      selectCrop: 'Select a crop',
      selectCropA11y: 'Select crop',
      plantsQuestion: 'How many plants are you growing?',
      plantsPlaceholder: 'e.g. 500',
      plantsA11y: 'Enter number of plants',
      plantsHelper: 'Enter the total number of plants in the field.',
      areaQuestion: 'Which area are you looking for?',
      chooseAreaA11y: 'Choose farm area',
      useSavedTitle: 'Use my current location',
      useSavedSub: 'Use the farm location already saved on your profile',
      drawMapTitle: 'Draw on map',
      drawMapSub: 'One-time field for this advice — does not change your saved farm',
      selectedArea: 'Selected area:',
      chooseAreaHelper: 'Choose how you want to set the farm area.',
      submit: 'Get Fertilizer Advice',
      submitting: 'Getting advice…',
      submitA11y: 'Get fertilizer advice',
      loading: 'Running fertilizer model…',
      noFarmTitle: 'No farm location yet',
      noFarmBody:
        'Save your farm first, or choose Draw on map to mark your field for this advice only.',
      mapNeededTitle: 'Map location needed',
      mapNeededBody: 'Draw your field on the map, then tap OK.',
      adviceOnly: '(this advice only)',
      alertTitle: 'Fertilizer advice',
      errorFallback: 'Could not get fertilizer advice. Try again.',
    },
    fertilizerResult: {
      title: 'Your Nutrient Plan',
      statusPill: 'Model-based guidance',
      areaMap: 'Using one-time map location ·',
      areaSaved: 'Using saved farm ·',
      nutrientsTitle: 'Local soil vs crop need',
      nutrientsSupport: 'Hyper-local soil available nutrients compared with crop need and model dose.',
      soilAvailable: 'Soil available',
      cropNeed: 'Crop need',
      difference: 'Difference',
      shortfall: 'shortfall',
      surplus: 'surplus',
      balanced: 'balanced',
      modelDose: 'Model dose',
      needLabel: 'Need',
      unitKgHa: 'kg/ha',
      whyNutrients: 'Why these nutrients?',
      whyN: 'Nitrogen supports leaf and stem growth.',
      whyP: 'Phosphorus supports roots and flowering.',
      whyK: 'Potassium supports crop strength.',
      fertilizerTitle: 'Recommended fertilizer',
      grade: 'Grade:',
      whenTitle: 'When to apply',
      whatNowTitle: 'What to do now',
      whatNowSupport: 'Precautionary measures before and after applying fertilizer.',
      organicTitle: 'Prefer organic options?',
      organicSub: 'Manure, compost and biofertilizer',
      organicA11y: 'View organic fertilizer options',
      safety:
        'Confirm the final fertilizer and quantity using a soil test or local agricultural guidance.',
      addToPlan: 'Add to My Crop Plan',
      addToPlanA11y: 'Add nutrient plan to crop plan',
      savedNote: 'Nutrient plan saved locally for this demonstration.',
      savedAlertTitle: 'Saved',
      adjust: 'Adjust crop details',
      adjustA11y: 'Adjust crop details',
      askAi: 'Ask Yogya Sahyog',
      askAiA11y: 'Ask Yogya Sahyog about fertilizer advice',
      levelHigh: 'High',
      levelModerate: 'Moderate',
      levelLow: 'Low',
    },
    financialSupport: {
      title: 'Financial Support',
      subtitle: 'Estimate your cultivation cost and understand your budget.',
      step: 'Step 1 of 2',
      intro:
        'Answer three questions to understand whether your available budget is suitable for your crop plan.',
      cropQuestion: 'Which crop do you want to grow?',
      selectCrop: 'Select a crop',
      selectCropA11y: 'Select crop',
      landQuestion: 'How much land will you use?',
      landA11y: 'Enter land area',
      unitA11y: 'Select land unit',
      acre: 'Acre',
      hectare: 'Hectare',
      unitHelperPrefix: 'Unit:',
      unitHelperSuffix: 'Decimals such as 1.5 are allowed.',
      budgetQuestion: 'What is your available budget?',
      budgetA11y: 'Enter available budget',
      budgetPlaceholder: '50,000',
      submit: 'Estimate cultivation cost',
      submitting: 'Estimating…',
      submitA11y: 'Estimate cultivation cost',
      errorFallback: 'Could not estimate cultivation cost.',
    },
    financialEstimate: {
      title: 'Your Cost Estimate',
      subtitle: 'See where your farming budget may be spent.',
      step: 'Step 2 of 2',
      estimatedCost: 'Estimated cultivation cost',
      availableBudget: 'Available budget',
      difference: 'Difference',
      shortfallWord: 'shortfall',
      remainingWord: 'remaining',
      statusShortfall: 'Shortfall',
      statusManageable: 'Manageable',
      statusComfortable: 'Comfortable',
      statusShortfallMsg:
        'Your current budget may fall short by approximately {amount}.',
      statusManageableMsg:
        'Your available budget covers this estimate with approximately {amount} remaining.',
      statusComfortableMsg:
        'Your available budget covers this estimate with approximately {amount} remaining.',
      coverageCaptionBudget: 'Available budget',
      coverageCaptionCost: 'Estimated cost',
      coverageLabel: 'Budget coverage:',
      sectionTitle: 'Where your money may go',
      supportTitleShortfall: 'Need help covering the remaining cost?',
      supportTitleOk: 'Check available support',
      supportBodyShortfall:
        'Explore government schemes, subsidies and financial support that may match your farm.',
      supportBodyOk: 'You may still qualify for insurance, subsidies or crop-related assistance.',
      exploreSchemes: 'Explore Government Schemes',
      viewSchemes: 'View Government Schemes',
      schemesA11y: 'Explore government schemes',
      adjust: 'Adjust my answers',
      adjustA11y: 'Adjust answers',
      notice:
        'This is an indicative estimate from the farm budget model using your saved location, local weather, soil/groundwater context and a recommended fertilizer plan. Actual costs vary by input prices and farming practices.',
      basisPrefix: 'Estimate basis:',
      acre: 'acre',
      acres: 'acres',
      hectare: 'hectare',
      hectares: 'hectares',
      categoryLabels: {
        seeds: 'Seeds',
        fertilizer: 'Fertilizer',
        irrigation: 'Irrigation',
        labour: 'Labour',
        pestManagement: 'Pest management',
        other: 'Other',
      },
      categoryNotes: {
        seeds: 'Includes estimated seed purchase and basic seed treatment.',
        fertilizer: 'Includes estimated basal and top-dress fertilizer.',
        irrigation: 'Includes estimated water, pumping and irrigation work.',
        labour: 'Includes estimated field operations and hired labour.',
        pestManagement: 'Includes estimated pest and disease protection.',
        other: 'Includes estimated transport, tools and miscellaneous costs.',
      },
    },
    schemes: {
      title: 'Government Schemes',
      subtitle: 'Top eligible schemes for your farm.',
      lede:
        'Top schemes for your farm — All India first, then your state. Tap a card for full details.',
      readyNote: 'Top schemes for your farm — All India first, then your state.',
      loading: 'Loading eligible schemes…',
      empty: 'No eligible schemes found for your location.',
      emptySaveLocation:
        'No eligible schemes found for your location. Save your farm location and try again.',
      loadFailed: 'Could not load schemes.',
      fromEstimate: 'From financial estimate',
      stateLabel: 'State',
      casteLabel: 'Caste',
      location: 'Location',
      caste: 'Caste',
      casteMissing: 'Caste not specified',
      nationalSection: 'All India schemes',
      stateSection: 'schemes',
      allIndia: 'All India',
      stateTag: 'State',
      support: 'Support',
      supportFallback: 'See full details for the amount',
      bodyFallback: 'Government farm support scheme.',
      who: 'Who can apply',
      whoFallback: 'Check full details',
      tapHint: 'Tap for full details',
      translating: 'Translating schemes…',
      translatedProgress: 'Translated',
      of: 'of',
      schemesWord: 'schemes',
      searchPlaceholder: 'Search any scheme…',
      searchA11y: 'Search government schemes',
      clearSearch: 'Clear search',
      noResults: 'No schemes match your search.',
      searching: 'Searching schemes…',
      searchFailed: 'Could not search the schemes database.',
      eligibleSection: 'Top schemes for you',
      resultsSection: 'Search results',
      showAll: 'Show all',
      showLess: 'Show less',
    },
    schemeDetail: {
      eyebrow: 'Scheme details',
      close: 'Close',
      allIndia: 'All India',
      allFarmers: 'All eligible farmers',
      offers: 'What it offers',
      who: 'Who can apply',
      about: 'About this scheme',
      benefits: 'Benefits',
      exclusions: 'Exclusions',
      apply: 'How to apply',
      note: 'Always verify the latest eligibility rules and support amount on the official page before applying.',
      openOfficial: 'Open official page',
    },
  },
  hi: {
    pest: {
      title: 'कीट-रोग जाँच',
      subtitle: 'पत्ती की फोटो डालें — रोग पढ़कर इलाज का सुझाव मिलेगा।',
      checkLead: 'बीमार पत्ती साफ दिखे और रोशनी अच्छी हो।',
      checkVisible: '✓ विषय साफ दिख रहा है',
      checkReady: '✓ स्कैन के लिए फोटो तैयार है',
      preparing: 'पत्ती की जाँच हो रही है, रिपोर्ट बन रही है…',
      scan: 'पौधा स्कैन करें',
      cameraNeeded: 'कैमरा चाहिए',
      galleryNeeded: 'गैलरी चाहिए',
      allowAccess: 'एक फसल फोटो जोड़ने के लिए अनुमति दें।',
      scanFailed: 'स्कैन नहीं हुआ',
      diagnoseFailed: 'इस फोटो से जाँच नहीं हुई। फिर कोशिश करें।',
      camera: 'कैमरा',
      gallery: 'गैलरी',
      cancel: 'रद्द',
      photoSourceTitle: 'फसल फोटो बदलें',
      photoSourceLede: 'नई फोटो लें या गैलरी से चुनें।',
      retake: 'फिर लें',
      ok: 'ठीक',
      back: 'वापस',
      kicker: 'फील्ड लेंस',
      headline: 'बीमार फसल की फोटो लें',
      support: 'बीमार जगह साफ और फोकस में रखें।',
      lensPreparing: 'तैयार हो रहा है…',
      photoReady: 'फोटो तैयार',
      replace: 'बदलें',
      remove: 'हटाएँ',
      takePicture: 'फोटो लें',
      uploadPhoto: 'फोटो अपलोड',
      caption: 'इस डेमो में फोटो आपके डिवाइस पर ही रहती है।',
    },
    pestResult: {
      title: 'फसल स्वास्थ्य रिपोर्ट',
      subtitleLive: 'पत्ती मॉडल से पढ़कर इलाज का सुझाव',
      subtitleDemo: 'प्रारंभिक आकलन',
      stripTitle: 'स्कैन सार',
      probableIssue: 'संभावित समस्या',
      date: 'तारीख',
      confidence: 'मॉडल भरोसा',
      stripHint: 'तेज रासायनिक छिड़काव से पहले स्थानीय कृषि अधिकारी से पूछ लें।',
      photoCaption: 'आपकी स्कैन की फोटो',
      means: 'इसका मतलब',
      treatment: 'इलाज',
      prevention: 'रोकथाम',
      treatmentFallback: 'इस पत्ती की हालत पर स्थानीय कृषि सलाह मानें।',
      safety:
        'यह रिपोर्ट पत्ती रोग मॉडल और सादी भाषा की सलाह है। लैब सर्टिफिकेट नहीं — फसल तेजी से फैल रही हो तो फील्ड अधिकारी से पुष्टि कराएँ।',
      askAi: 'योग्य सहयोग से पूछें',
      checkAnother: 'दूसरी फोटो जाँचें',
      leafReport: 'पत्ती मॉडल रिपोर्ट',
      demoReport: 'डेमो आकलन',
      probableDisease: 'संभावित रोग',
      confidenceLabel: 'भरोसा',
      severityLabel: 'गंभीरता',
      basisLive: 'CNN पत्ती पढ़ने पर आधारित, खेत के लिए सादी भाषा में।',
      basisDemo: 'आपकी फोटो और दिए गए संदर्भ पर आधारित।',
      mediumConfidence: 'मध्यम भरोसा',
      lowConfidence: 'कम भरोसा',
      high: 'ऊँचा',
      moderate: 'मध्यम',
      low: 'कम',
    },
    fertilizerAdvice: {
      title: 'खाद सलाह',
      subtitle: 'फसल और क्षेत्र के हिसाब से पोषक मार्गदर्शन।',
      yourFarm: 'आपका खेत',
      farmPrefix: 'खेत •',
      cropQuestion: 'आप कौन सी फसल उगा रहे हैं?',
      selectCrop: 'फसल चुनें',
      selectCropA11y: 'फसल चुनें',
      plantsQuestion: 'आप कितने पौधे उगा रहे हैं?',
      plantsPlaceholder: 'जैसे 500',
      plantsA11y: 'पौधों की संख्या लिखें',
      plantsHelper: 'खेत में कुल पौधों की संख्या लिखें।',
      areaQuestion: 'किस क्षेत्र के लिए सलाह चाहिए?',
      chooseAreaA11y: 'खेत क्षेत्र चुनें',
      useSavedTitle: 'मेरी मौजूदा जगह इस्तेमाल करें',
      useSavedSub: 'प्रोफ़ाइल पर सेव खेत की जगह इस्तेमाल करें',
      drawMapTitle: 'नक्शे पर बनाएँ',
      drawMapSub: 'सिर्फ इस सलाह के लिए — सेव खेत नहीं बदलेगा',
      selectedArea: 'चुना क्षेत्र:',
      chooseAreaHelper: 'खेत क्षेत्र कैसे सेट करना है, चुनें।',
      submit: 'खाद सलाह लें',
      submitting: 'सलाह आ रही है…',
      submitA11y: 'खाद सलाह लें',
      loading: 'खाद मॉडल चल रहा है…',
      noFarmTitle: 'अभी खेत की जगह नहीं',
      noFarmBody:
        'पहले खेत सेव करें, या नक्शे पर बनाएँ — सिर्फ इस सलाह के लिए।',
      mapNeededTitle: 'नक्शे की जगह चाहिए',
      mapNeededBody: 'नक्शे पर खेत बनाएँ, फिर ठीक दबाएँ।',
      adviceOnly: '(सिर्फ इस सलाह के लिए)',
      alertTitle: 'खाद सलाह',
      errorFallback: 'खाद सलाह नहीं मिली। फिर कोशिश करें।',
    },
    fertilizerResult: {
      title: 'आपकी पोषक योजना',
      statusPill: 'मॉडल आधारित मार्गदर्शन',
      areaMap: 'एक बार की नक्शा जगह ·',
      areaSaved: 'सेव खेत ·',
      nutrientsTitle: 'स्थानीय मिट्टी बनाम फसल जरूरत',
      nutrientsSupport: 'स्थानीय उपलब्ध पोषक, फसल जरूरत और मॉडल मात्रा की तुलना।',
      soilAvailable: 'मिट्टी में उपलब्ध',
      cropNeed: 'फसल जरूरत',
      difference: 'अंतर',
      shortfall: 'कमी',
      surplus: 'अधिक',
      balanced: 'संतुलित',
      modelDose: 'मॉडल मात्रा',
      needLabel: 'जरूरत',
      unitKgHa: 'किग्रा/हे',
      whyNutrients: 'ये पोषक क्यों?',
      whyN: 'नाइट्रोजन पत्ती और तने की बढ़त में मदद करता है।',
      whyP: 'फास्फोरस जड़ और फूल में मदद करता है।',
      whyK: 'पोटाश फसल की मजबूती में मदद करता है।',
      fertilizerTitle: 'सुझाई खाद',
      grade: 'ग्रेड:',
      whenTitle: 'कब डालें',
      whatNowTitle: 'अभी क्या करें',
      whatNowSupport: 'खाद डालने से पहले और बाद की सावधानियाँ।',
      organicTitle: 'जैविक विकल्प चाहें?',
      organicSub: 'गोबर, कम्पोस्ट और जैव उर्वरक',
      organicA11y: 'जैविक खाद विकल्प देखें',
      safety:
        'अंतिम खाद और मात्रा मिट्टी जाँच या स्थानीय कृषि सलाह से पुष्टि करें।',
      addToPlan: 'मेरी फसल योजना में जोड़ें',
      addToPlanA11y: 'पोषक योजना फसल योजना में जोड़ें',
      savedNote: 'डेमो के लिए पोषक योजना यहाँ सेव हो गई।',
      savedAlertTitle: 'सेव हो गया',
      adjust: 'फसल विवरण बदलें',
      adjustA11y: 'फसल विवरण बदलें',
      askAi: 'योग्य सहयोग से पूछें',
      askAiA11y: 'खाद सलाह पर योग्य सहयोग से पूछें',
      levelHigh: 'ऊँचा',
      levelModerate: 'मध्यम',
      levelLow: 'कम',
    },
    financialSupport: {
      title: 'आर्थिक सहायता',
      subtitle: 'खेती लागत का अनुमान और बजट समझें।',
      step: 'चरण 1 में से 2',
      intro: 'तीन सवालों से जानें — आपका बजट फसल योजना के लिए काफी है या नहीं।',
      cropQuestion: 'आप कौन सी फसल उगाना चाहते हैं?',
      selectCrop: 'फसल चुनें',
      selectCropA11y: 'फसल चुनें',
      landQuestion: 'आप कितनी जमीन इस्तेमाल करेंगे?',
      landA11y: 'जमीन का क्षेत्र लिखें',
      unitA11y: 'इकाई चुनें',
      acre: 'एकड़',
      hectare: 'हेक्टेयर',
      unitHelperPrefix: 'इकाई:',
      unitHelperSuffix: '1.5 जैसे दशमलव चलेंगे।',
      budgetQuestion: 'आपका उपलब्ध बजट क्या है?',
      budgetA11y: 'उपलब्ध बजट लिखें',
      budgetPlaceholder: '50,000',
      submit: 'खेती लागत अनुमान',
      submitting: 'अनुमान लग रहा है…',
      submitA11y: 'खेती लागत अनुमान',
      errorFallback: 'खेती लागत अनुमान नहीं बन सका।',
    },
    financialEstimate: {
      title: 'आपका लागत अनुमान',
      subtitle: 'देखें बजट कहाँ खर्च हो सकता है।',
      step: 'चरण 2 में से 2',
      estimatedCost: 'अनुमानित खेती लागत',
      availableBudget: 'उपलब्ध बजट',
      difference: 'अंतर',
      shortfallWord: 'कमी',
      remainingWord: 'बाकी',
      statusShortfall: 'कमी',
      statusManageable: 'संभव',
      statusComfortable: 'आरामदायक',
      statusShortfallMsg: 'आपके बजट में लगभग {amount} की कमी हो सकती है।',
      statusManageableMsg: 'आपका बजट इस अनुमान को कवर करता है, लगभग {amount} बचता है।',
      statusComfortableMsg: 'आपका बजट इस अनुमान को कवर करता है, लगभग {amount} बचता है।',
      coverageCaptionBudget: 'उपलब्ध बजट',
      coverageCaptionCost: 'अनुमानित लागत',
      coverageLabel: 'बजट कवरेज:',
      sectionTitle: 'पैसा कहाँ जा सकता है',
      supportTitleShortfall: 'बाकी लागत के लिए मदद चाहिए?',
      supportTitleOk: 'उपलब्ध सहायता देखें',
      supportBodyShortfall:
        'सरकारी योजनाएँ, सब्सिडी और आर्थिक सहायता देखें जो आपके खेत से मेल खाएँ।',
      supportBodyOk: 'बीमा, सब्सिडी या फसल सहायता के लिए आप अभी भी पात्र हो सकते हैं।',
      exploreSchemes: 'सरकारी योजनाएँ देखें',
      viewSchemes: 'सरकारी योजनाएँ',
      schemesA11y: 'सरकारी योजनाएँ देखें',
      adjust: 'जवाब बदलें',
      adjustA11y: 'जवाब बदलें',
      notice:
        'यह खेत बजट मॉडल का संकेतक अनुमान है — सेव जगह, मौसम, मिट्टी/भूजल और सुझाई खाद योजना से। असली लागत दाम और तरीकों से बदलती है।',
      basisPrefix: 'अनुमान आधार:',
      acre: 'एकड़',
      acres: 'एकड़',
      hectare: 'हेक्टेयर',
      hectares: 'हेक्टेयर',
      categoryLabels: {
        seeds: 'बीज',
        fertilizer: 'खाद',
        irrigation: 'सिंचाई',
        labour: 'मज़दूरी',
        pestManagement: 'कीट-रोग देखभाल',
        other: 'अन्य',
      },
      categoryNotes: {
        seeds: 'बीज खरीद और बुनियादी बीज उपचार का अनुमान।',
        fertilizer: 'बेसल और टॉप-ड्रेस खाद का अनुमान।',
        irrigation: 'पानी, पंपिंग और सिंचाई काम का अनुमान।',
        labour: 'खेत काम और किराए की मज़दूरी का अनुमान।',
        pestManagement: 'कीट-रोग सुरक्षा का अनुमान।',
        other: 'परिवहन, औजार और अन्य खर्च का अनुमान।',
      },
    },
    schemes: {
      title: 'सरकारी योजनाएँ',
      subtitle: 'आपके खेत के लिए शीर्ष पात्र योजनाएँ।',
      lede:
        'आपके खेत की शीर्ष योजनाएँ — पहले अखिल भारत, फिर आपका राज्य। पूरा विवरण के लिए कार्ड टैप करें।',
      readyNote: 'आपके खेत की शीर्ष योजनाएँ — पहले अखिल भारत, फिर आपका राज्य।',
      loading: 'पात्र योजनाएँ लोड हो रही हैं…',
      empty: 'आपकी जगह के लिए कोई पात्र योजना नहीं मिली।',
      emptySaveLocation:
        'आपकी जगह के लिए कोई पात्र योजना नहीं मिली। खेत की जगह सेव कर फिर कोशिश करें।',
      loadFailed: 'योजनाएँ नहीं खुलीं।',
      fromEstimate: 'आर्थिक अनुमान से',
      stateLabel: 'राज्य',
      casteLabel: 'जाति',
      location: 'जगह',
      caste: 'जाति',
      casteMissing: 'जाति नहीं बताई',
      nationalSection: 'अखिल भारत योजनाएँ',
      stateSection: 'योजनाएँ',
      allIndia: 'अखिल भारत',
      stateTag: 'राज्य',
      support: 'सहायता',
      supportFallback: 'राशि के लिए पूरा विवरण देखें',
      bodyFallback: 'सरकारी खेत सहायता योजना।',
      who: 'कौन आवेदन कर सकता है',
      whoFallback: 'पूरा विवरण देखें',
      tapHint: 'पूरा विवरण के लिए टैप करें',
      translating: 'योजनाएँ अनुवाद हो रही हैं…',
      translatedProgress: 'अनुवादित',
      of: 'में से',
      schemesWord: 'योजनाएँ',
      searchPlaceholder: 'कोई भी योजना खोजें…',
      searchA11y: 'सरकारी योजनाएँ खोजें',
      clearSearch: 'खोज साफ़ करें',
      noResults: 'आपकी खोज से कोई योजना नहीं मिली।',
      searching: 'योजनाएँ खोज रहा है…',
      searchFailed: 'योजना डेटाबेस नहीं खोज सका।',
      eligibleSection: 'आपके लिए शीर्ष योजनाएँ',
      resultsSection: 'खोज परिणाम',
      showAll: 'सभी देखें',
      showLess: 'कम दिखाएँ',
    },
    schemeDetail: {
      eyebrow: 'योजना विवरण',
      close: 'बंद',
      allIndia: 'अखिल भारत',
      allFarmers: 'सभी पात्र किसान',
      offers: 'क्या मिलता है',
      who: 'कौन आवेदन कर सकता है',
      about: 'इस योजना के बारे में',
      benefits: 'लाभ',
      exclusions: 'बाहर',
      apply: 'आवेदन कैसे करें',
      note: 'आवेदन से पहले आधिकारिक पेज पर नवीनतम पात्रता और सहायता राशि जाँच लें।',
      openOfficial: 'आधिकारिक पेज खोलें',
    },
  },
  gu: {
    pest: {
      title: 'જીવાત-રોગ તપાસ',
      subtitle: 'પાનની ફોટો મૂકો — રોગ વાંચીને ઇલાજનું સૂચન મળશે.',
      checkLead: 'બીમાર પાન સ્પષ્ટ દેખાય અને પ્રકાશ સારો હોય.',
      checkVisible: '✓ વિષય સ્પષ્ટ દેખાય છે',
      checkReady: '✓ સ્કેન માટે ફોટો તૈયાર છે',
      preparing: 'પાનની તપાસ થઈ રહી છે, રિપોર્ટ બની રહી છે…',
      scan: 'છોડ સ્કેન કરો',
      cameraNeeded: 'કેમેરા જોઈએ',
      galleryNeeded: 'ગેલરી જોઈએ',
      allowAccess: 'એક પાક ફોટો ઉમેરવા માટે પરવાનગી આપો.',
      scanFailed: 'સ્કેન ન થયું',
      diagnoseFailed: 'આ ફોટોથી તપાસ ન થઈ. ફરી પ્રયાસ કરો.',
      camera: 'કેમેરા',
      gallery: 'ગેલરી',
      cancel: 'રદ',
      photoSourceTitle: 'પાક ફોટો બદલો',
      photoSourceLede: 'નવી ફોટો લો અથવા ગેલરીમાંથી પસંદ કરો.',
      retake: 'ફરી લો',
      ok: 'ઠીક',
      back: 'પાછા',
      kicker: 'ફીલ્ડ લેન્સ',
      headline: 'બીમાર પાકની ફોટો લો',
      support: 'બીમાર ભાગ સ્પષ્ટ અને ફોકસમાં રાખો.',
      lensPreparing: 'તૈયાર થઈ રહ્યું છે…',
      photoReady: 'ફોટો તૈયાર',
      replace: 'બદલો',
      remove: 'કાઢો',
      takePicture: 'ફોટો લો',
      uploadPhoto: 'ફોટો અપલોડ',
      caption: 'આ ડેમોમાં ફોટો તમારા ડિવાઇસ પર જ રહે છે.',
    },
    pestResult: {
      title: 'પાક આરોગ્ય રિપોર્ટ',
      subtitleLive: 'પાન મોડેલથી વાંચીને ઇલાજનું સૂચન',
      subtitleDemo: 'પ્રારંભિક આકારણી',
      stripTitle: 'સ્કેન સારાંશ',
      probableIssue: 'સંભવિત સમસ્યા',
      date: 'તારીખ',
      confidence: 'મોડેલ વિશ્વાસ',
      stripHint: 'તીવ્ર રાસાયણિક છંટકાવ પહેલાં સ્થાનિક કૃષિ અધિકારીને પૂછો.',
      photoCaption: 'તમે સ્કેન કરેલી ફોટો',
      means: 'આનો અર્થ',
      treatment: 'ઇલાજ',
      prevention: 'નિવારણ',
      treatmentFallback: 'આ પાનની હાલત માટે સ્થાનિક કૃષિ સલાહ માનો.',
      safety:
        'આ રિપોર્ટ પાન રોગ મોડેલ અને સાદી ભાષાની સલાહ છે. લેબ સર્ટિફિકેટ નથી — પાક ઝડપથી ફેલાતો હોય તો ફીલ્ડ અધિકારી પાસે પુષ્ટિ કરાવો.',
      askAi: 'યોગ્ય સહયોગને પૂછો',
      checkAnother: 'બીજી ફોટો તપાસો',
      leafReport: 'પાન મોડેલ રિપોર્ટ',
      demoReport: 'ડેમો આકારણી',
      probableDisease: 'સંભવિત રોગ',
      confidenceLabel: 'વિશ્વાસ',
      severityLabel: 'ગંભીરતા',
      basisLive: 'CNN પાન વાંચન પર આધારિત, ખેતર માટે સાદી ભાષામાં.',
      basisDemo: 'તમારી ફોટો અને આપેલા સંદર્ભ પર આધારિત.',
      mediumConfidence: 'મધ્યમ વિશ્વાસ',
      lowConfidence: 'ઓછો વિશ્વાસ',
      high: 'ઊંચું',
      moderate: 'મધ્યમ',
      low: 'ઓછું',
    },
    fertilizerAdvice: {
      title: 'ખાતર સલાહ',
      subtitle: 'પાક અને વિસ્તાર મુજબ પોષક માર્ગદર્શન.',
      yourFarm: 'તમારું ખેતર',
      farmPrefix: 'ખેતર •',
      cropQuestion: 'તમે કયો પાક ઉગાડો છો?',
      selectCrop: 'પાક પસંદ કરો',
      selectCropA11y: 'પાક પસંદ કરો',
      plantsQuestion: 'તમે કેટલા છોડ ઉગાડો છો?',
      plantsPlaceholder: 'જેમ કે 500',
      plantsA11y: 'છોડની સંખ્યા લખો',
      plantsHelper: 'ખેતરમાં કુલ છોડની સંખ્યા લખો.',
      areaQuestion: 'કયા વિસ્તાર માટે સલાહ જોઈએ?',
      chooseAreaA11y: 'ખેતર વિસ્તાર પસંદ કરો',
      useSavedTitle: 'મારી હાલની જગ્યા વાપરો',
      useSavedSub: 'પ્રોફાઇલમાં સેવ કરેલી ખેતર જગ્યા વાપરો',
      drawMapTitle: 'નકશા પર દોરો',
      drawMapSub: 'ફક્ત આ સલાહ માટે — સેવ ખેતર બદલાશે નહીં',
      selectedArea: 'પસંદ વિસ્તાર:',
      chooseAreaHelper: 'ખેતર વિસ્તાર કેવી રીતે સેટ કરવો તે પસંદ કરો.',
      submit: 'ખાતર સલાહ લો',
      submitting: 'સલાહ આવી રહી છે…',
      submitA11y: 'ખાતર સલાહ લો',
      loading: 'ખાતર મોડેલ ચાલી રહ્યું છે…',
      noFarmTitle: 'હજુ ખેતરની જગ્યા નથી',
      noFarmBody:
        'પહેલા ખેતર સેવ કરો, અથવા નકશા પર દોરો — ફક્ત આ સલાહ માટે.',
      mapNeededTitle: 'નકશાની જગ્યા જોઈએ',
      mapNeededBody: 'નકશા પર ખેતર દોરો, પછી ઠીક દબાવો.',
      adviceOnly: '(ફક્ત આ સલાહ માટે)',
      alertTitle: 'ખાતર સલાહ',
      errorFallback: 'ખાતર સલાહ મળી નહીં. ફરી પ્રયાસ કરો.',
    },
    fertilizerResult: {
      title: 'તમારી પોષક યોજના',
      statusPill: 'મોડેલ આધારિત માર્ગદર્શન',
      areaMap: 'એક વારની નકશા જગ્યા ·',
      areaSaved: 'સેવ ખેતર ·',
      nutrientsTitle: 'સ્થાનિક માટી વિ પાક જરૂર',
      nutrientsSupport: 'સ્થાનિક ઉપલબ્ધ પોષક, પાક જરૂર અને મોડેલ માત્રાની સરખામણી.',
      soilAvailable: 'માટીમાં ઉપલબ્ધ',
      cropNeed: 'પાક જરૂર',
      difference: 'તફાવત',
      shortfall: 'ઊણપ',
      surplus: 'વધારે',
      balanced: 'સંતુલિત',
      modelDose: 'મોડેલ માત્રા',
      needLabel: 'જરૂર',
      unitKgHa: 'કિગ્રા/હે',
      whyNutrients: 'આ પોષક કેમ?',
      whyN: 'નાઇટ્રોજન પાન અને દાંડીની વૃદ્ધિમાં મદદ કરે છે.',
      whyP: 'ફોસ્ફરસ મૂળ અને ફૂલમાં મદદ કરે છે.',
      whyK: 'પોટાશ પાકની મજબૂતીમાં મદદ કરે છે.',
      fertilizerTitle: 'સૂચવેલું ખાતર',
      grade: 'ગ્રેડ:',
      whenTitle: 'ક્યારે નાખવું',
      whatNowTitle: 'હમણાં શું કરવું',
      whatNowSupport: 'ખાતર નાખતા પહેલાં અને પછીની સાવચેતીઓ.',
      organicTitle: 'જૈવિક વિકલ્પો જોઈએ?',
      organicSub: 'છાણ, કમ્પોસ્ટ અને જૈવ ખાતર',
      organicA11y: 'જૈવિક ખાતર વિકલ્પો જુઓ',
      safety:
        'અંતિમ ખાતર અને માત્રા માટી તપાસ અથવા સ્થાનિક કૃષિ સલાહથી પુષ્ટિ કરો.',
      addToPlan: 'મારી પાક યોજનામાં ઉમેરો',
      addToPlanA11y: 'પોષક યોજના પાક યોજનામાં ઉમેરો',
      savedNote: 'ડેમો માટે પોષક યોજના અહીં સેવ થઈ.',
      savedAlertTitle: 'સેવ થયું',
      adjust: 'પાક વિગત બદલો',
      adjustA11y: 'પાક વિગત બદલો',
      askAi: 'યોગ્ય સહયોગને પૂછો',
      askAiA11y: 'ખાતર સલાહ વિશે યોગ્ય સહયોગને પૂછો',
      levelHigh: 'ઊંચું',
      levelModerate: 'મધ્યમ',
      levelLow: 'ઓછું',
    },
    financialSupport: {
      title: 'આર્થિક સહાય',
      subtitle: 'ખેતી ખર્ચનો અંદાજ અને બજેટ સમજો.',
      step: 'પગલું 1 માંથી 2',
      intro: 'ત્રણ પ્રશ્નોથી જાણો — તમારું બજેટ પાક યોજના માટે પૂરતું છે કે નહીં.',
      cropQuestion: 'તમે કયો પાક ઉગાડવા માંગો છો?',
      selectCrop: 'પાક પસંદ કરો',
      selectCropA11y: 'પાક પસંદ કરો',
      landQuestion: 'તમે કેટલી જમીન વાપરશો?',
      landA11y: 'જમીનનો વિસ્તાર લખો',
      unitA11y: 'એકમ પસંદ કરો',
      acre: 'એકર',
      hectare: 'હેક્ટર',
      unitHelperPrefix: 'એકમ:',
      unitHelperSuffix: '1.5 જેવા દશાંશ ચાલશે.',
      budgetQuestion: 'તમારું ઉપલબ્ધ બજેટ શું છે?',
      budgetA11y: 'ઉપલબ્ધ બજેટ લખો',
      budgetPlaceholder: '50,000',
      submit: 'ખેતી ખર્ચ અંદાજ',
      submitting: 'અંદાજ થઈ રહ્યો છે…',
      submitA11y: 'ખેતી ખર્ચ અંદાજ',
      errorFallback: 'ખેતી ખર્ચ અંદાજ ન બની શક્યો.',
    },
    financialEstimate: {
      title: 'તમારો ખર્ચ અંદાજ',
      subtitle: 'જુઓ બજેટ ક્યાં ખર્ચ થઈ શકે.',
      step: 'પગલું 2 માંથી 2',
      estimatedCost: 'અંદાજિત ખેતી ખર્ચ',
      availableBudget: 'ઉપલબ્ધ બજેટ',
      difference: 'તફાવત',
      shortfallWord: 'ઊણપ',
      remainingWord: 'બાકી',
      statusShortfall: 'ઊણપ',
      statusManageable: 'શક્ય',
      statusComfortable: 'આરામદાયક',
      statusShortfallMsg: 'તમારા બજેટમાં લગભગ {amount}ની ઊણપ થઈ શકે.',
      statusManageableMsg: 'તમારું બજેટ આ અંદાજને કવર કરે છે, લગભગ {amount} બચે છે.',
      statusComfortableMsg: 'તમારું બજેટ આ અંદાજને કવર કરે છે, લગભગ {amount} બચે છે.',
      coverageCaptionBudget: 'ઉપલબ્ધ બજેટ',
      coverageCaptionCost: 'અંદાજિત ખર્ચ',
      coverageLabel: 'બજેટ કવરેજ:',
      sectionTitle: 'પૈસા ક્યાં જઈ શકે',
      supportTitleShortfall: 'બાકી ખર્ચ માટે મદદ જોઈએ?',
      supportTitleOk: 'ઉપલબ્ધ સહાય જુઓ',
      supportBodyShortfall:
        'સરકારી યોજનાઓ, સબસિડી અને આર્થિક સહાય જુઓ જે તમારા ખેતર સાથે મેળ ખાય.',
      supportBodyOk: 'વીમો, સબસિડી અથવા પાક સહાય માટે તમે હજુ પણ પાત્ર હોઈ શકો.',
      exploreSchemes: 'સરકારી યોજનાઓ જુઓ',
      viewSchemes: 'સરકારી યોજનાઓ',
      schemesA11y: 'સરકારી યોજનાઓ જુઓ',
      adjust: 'જવાબ બદલો',
      adjustA11y: 'જવાબ બદલો',
      notice:
        'આ ખેત બજેટ મોડેલનો સંકેત અંદાજ છે — સેવ જગ્યા, હવામાન, માટી/ભૂજળ અને સૂચવેલી ખાતર યોજનાથી. અસલ ખર્ચ ભાવ અને રીતથી બદલાય છે.',
      basisPrefix: 'અંદાજ આધાર:',
      acre: 'એકર',
      acres: 'એકર',
      hectare: 'હેક્ટર',
      hectares: 'હેક્ટર',
      categoryLabels: {
        seeds: 'બીજ',
        fertilizer: 'ખાતર',
        irrigation: 'સિંચાઈ',
        labour: 'મજૂરી',
        pestManagement: 'જીવાત-રોગ સંભાળ',
        other: 'અન્ય',
      },
      categoryNotes: {
        seeds: 'બીજ ખરીદ અને મૂળભૂત બીજ સારવારનો અંદાજ.',
        fertilizer: 'બેઝલ અને ટોપ-ડ્રેસ ખાતરનો અંદાજ.',
        irrigation: 'પાણી, પમ્પિંગ અને સિંચાઈ કામનો અંદાજ.',
        labour: 'ખેત કામ અને ભાડે મજૂરીનો અંદાજ.',
        pestManagement: 'જીવાત-રોગ સુરક્ષાનો અંદાજ.',
        other: 'પરિવહન, સાધનો અને અન્ય ખર્ચનો અંદાજ.',
      },
    },
    schemes: {
      title: 'સરકારી યોજનાઓ',
      subtitle: 'તમારા ખેતર માટે ટોચની પાત્ર યોજનાઓ.',
      lede:
        'તમારા ખેતરની ટોચની યોજનાઓ — પહેલા અખિલ ભારત, પછી તમારું રાજ્ય. પૂરી વિગત માટે કાર્ડ ટેપ કરો.',
      readyNote: 'તમારા ખેતરની ટોચની યોજનાઓ — પહેલા અખિલ ભારત, પછી તમારું રાજ્ય.',
      loading: 'પાત્ર યોજનાઓ લોડ થઈ રહી છે…',
      empty: 'તમારી જગ્યા માટે કોઈ પાત્ર યોજના મળી નથી.',
      emptySaveLocation:
        'તમારી જગ્યા માટે કોઈ પાત્ર યોજના મળી નથી. ખેતરની જગ્યા સેવ કરી ફરી પ્રયાસ કરો.',
      loadFailed: 'યોજનાઓ ખૂલી નહીં.',
      fromEstimate: 'આર્થિક અંદાજથી',
      stateLabel: 'રાજ્ય',
      casteLabel: 'જાતિ',
      location: 'જગ્યા',
      caste: 'જાતિ',
      casteMissing: 'જાતિ નથી કહી',
      nationalSection: 'અખિલ ભારત યોજનાઓ',
      stateSection: 'યોજનાઓ',
      allIndia: 'અખિલ ભારત',
      stateTag: 'રાજ્ય',
      support: 'સહાય',
      supportFallback: 'રકમ માટે પૂરી વિગત જુઓ',
      bodyFallback: 'સરકારી ખેત સહાય યોજના.',
      who: 'કોણ અરજી કરી શકે',
      whoFallback: 'પૂરી વિગત જુઓ',
      tapHint: 'પૂરી વિગત માટે ટેપ કરો',
      translating: 'યોજનાઓ અનુવાદ થઈ રહી છે…',
      translatedProgress: 'અનુવાદિત',
      of: 'માંથી',
      schemesWord: 'યોજનાઓ',
      searchPlaceholder: 'કોઈ પણ યોજના શોધો…',
      searchA11y: 'સરકારી યોજનાઓ શોધો',
      clearSearch: 'શોધ સાફ કરો',
      noResults: 'તમારી શોધ સાથે કોઈ યોજના મળી નથી.',
      searching: 'યોજનાઓ શોધી રહ્યા છીએ…',
      searchFailed: 'યોજના ડેટાબેઝ શોધી શક્યા નહીં.',
      eligibleSection: 'તમારા માટે ટોચની યોજનાઓ',
      resultsSection: 'શોધ પરિણામ',
      showAll: 'બધી જુઓ',
      showLess: 'ઓછી બતાવો',
    },
    schemeDetail: {
      eyebrow: 'યોજના વિગત',
      close: 'બંધ',
      allIndia: 'અખિલ ભારત',
      allFarmers: 'બધા પાત્ર ખેડૂતો',
      offers: 'શું મળે છે',
      who: 'કોણ અરજી કરી શકે',
      about: 'આ યોજના વિશે',
      benefits: 'લાભ',
      exclusions: 'બહાર',
      apply: 'અરજી કેવી રીતે કરવી',
      note: 'અરજી પહેલાં અધિકૃત પેજ પર નવીનતમ પાત્રતા અને સહાય રકમ ચકાસો.',
      openOfficial: 'અધિકૃત પેજ ખોલો',
    },
  },
};

export function getQuickHelpCopy(languageId: string): QuickHelpCopy {
  return QUICK_HELP[languageId] ?? QUICK_HELP.en;
}
