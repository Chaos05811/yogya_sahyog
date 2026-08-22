export type AskAiCopy = {
  title: string;
  subtitle: string;
  today: string;
  placeholder: string;
  listening: string;
  imageSelected: string;
  greetingTitle: string;
  greetingText: string;
  greetingPreview: string;
  createPlanPrompt: string;
  fieldPhotoPlan: string;
  attachedImage: string;
  conversationFallback: string;
  sendFailed: string;
  loadFailed: string;
  micStartFailed: string;
  micUnderstandFailed: string;
  planNeedMessage: string;
  planning: string;
  planFailed: string;
  deleteFailedTitle: string;
  deleteFailedBody: string;
  plainWordsRetry: string;
  chipCrop: string;
  chipRain: string;
  chipFertilizer: string;
  chipSchemes: string;
  chipIrrigate: string;
  drawerTitle: string;
  drawerSubtitle: string;
  newConversation: string;
  emptyTitle: string;
  emptyBody: string;
  active: string;
  todayTime: string;
  yesterday: string;
  deleteTitle: string;
  deleteBody: string;
  deleteConfirm: string;
  deleteCancel: string;
};

const ASK_AI: Record<string, AskAiCopy> = {
  en: {
    title: 'Ask Yogya Sahyog',
    subtitle: 'Your agricultural assistant',
    today: 'Today',
    placeholder: 'Ask about crops, weather or your plan...',
    listening: 'Listening... speak now',
    imageSelected: 'Image selected',
    greetingTitle: 'New conversation',
    greetingText: 'Namaste! 🌿\n\nHow can I help with your farm today?',
    greetingPreview: 'Namaste! How can I help with your farm today?',
    createPlanPrompt: 'Help me create a crop plan for my farm.',
    fieldPhotoPlan: 'Field photo plan',
    attachedImage: 'Attached crop image',
    conversationFallback: 'Conversation',
    sendFailed: 'Could not send.',
    loadFailed: 'Could not load this conversation. Check the connection and try again.',
    micStartFailed: 'Could not start the microphone.',
    micUnderstandFailed: 'Could not understand the audio.',
    planNeedMessage: 'Send a message first, then create a plan.',
    planning: 'Planning…',
    planFailed: 'Could not create plan.',
    deleteFailedTitle: 'Could not delete',
    deleteFailedBody: 'The conversation was not removed. Try again.',
    plainWordsRetry:
      'I have your farm result, but need to show it in plain words. Please ask the same question once more.',
    chipCrop: 'Best crop for my soil',
    chipRain: 'Will it rain tomorrow?',
    chipFertilizer: 'Recommend fertilizer',
    chipSchemes: 'Check government schemes',
    chipIrrigate: 'How should I irrigate?',
    drawerTitle: 'Recent chats',
    drawerSubtitle: 'Your agricultural conversations',
    newConversation: '+ New conversation',
    emptyTitle: 'No recent chats',
    emptyBody: 'Your conversations with Yogya Sahyog will appear here.',
    active: 'Active',
    todayTime: 'Today',
    yesterday: 'Yesterday',
    deleteTitle: 'Delete conversation?',
    deleteBody: 'This conversation will be removed from your recent chats.',
    deleteConfirm: 'Delete',
    deleteCancel: 'Cancel',
  },
  hi: {
    title: 'योग्य सहयोग से पूछें',
    subtitle: 'आपका कृषि सहायक',
    today: 'आज',
    placeholder: 'फसल, मौसम या योजना के बारे में पूछें...',
    listening: 'सुन रहा हूँ... अब बोलें',
    imageSelected: 'छवि चुनी गई',
    greetingTitle: 'नई बातचीत',
    greetingText: 'नमस्ते! 🌿\n\nआज आपके खेत में कैसे मदद करूँ?',
    greetingPreview: 'नमस्ते! आज आपके खेत में कैसे मदद करूँ?',
    createPlanPrompt: 'मेरे खेत के लिए फसल योजना बनाने में मदद करें।',
    fieldPhotoPlan: 'खेत फोटो योजना',
    attachedImage: 'फसल की छवि संलग्न',
    conversationFallback: 'बातचीत',
    sendFailed: 'भेज नहीं सके।',
    loadFailed: 'यह बातचीत लोड नहीं हो सकी। कनेक्शन जाँचें और फिर कोशिश करें।',
    micStartFailed: 'माइक्रोफ़ोन चालू नहीं हो सका।',
    micUnderstandFailed: 'आवाज़ समझ नहीं आई।',
    planNeedMessage: 'पहले संदेश भेजें, फिर योजना बनाएँ।',
    planning: 'योजना बन रही है…',
    planFailed: 'योजना नहीं बन सकी।',
    deleteFailedTitle: 'हटा नहीं सके',
    deleteFailedBody: 'बातचीत नहीं हटी। फिर कोशिश करें।',
    plainWordsRetry:
      'आपका खेत परिणाम मिल गया है, पर सादे शब्दों में दिखाना है। कृपया वही सवाल एक बार और पूछें।',
    chipCrop: 'मेरी मिट्टी के लिए सबसे अच्छी फसल',
    chipRain: 'क्या कल बारिश होगी?',
    chipFertilizer: 'खाद सुझाव दें',
    chipSchemes: 'सरकारी योजनाएँ देखें',
    chipIrrigate: 'सिंचाई कैसे करूँ?',
    drawerTitle: 'हाल की बातचीत',
    drawerSubtitle: 'आपकी कृषि बातचीत',
    newConversation: '+ नई बातचीत',
    emptyTitle: 'कोई हाल की बातचीत नहीं',
    emptyBody: 'योग्य सहयोग से आपकी बातचीत यहाँ दिखेगी।',
    active: 'सक्रिय',
    todayTime: 'आज',
    yesterday: 'कल',
    deleteTitle: 'बातचीत हटाएँ?',
    deleteBody: 'यह बातचीत आपकी हाल की सूची से हट जाएगी।',
    deleteConfirm: 'हटाएँ',
    deleteCancel: 'रद्द',
  },
  gu: {
    title: 'યોગ્ય સહયોગને પૂછો',
    subtitle: 'તમારો કૃષિ સહાયક',
    today: 'આજે',
    placeholder: 'પાક, હવામાન અથવા યોજના વિશે પૂછો...',
    listening: 'સાંભળું છું... હવે બોલો',
    imageSelected: 'છબી પસંદ થઈ',
    greetingTitle: 'નવી વાતચીત',
    greetingText: 'નમસ્તે! 🌿\n\nઆજે તમારા ખેતરમાં કેવી મદદ કરું?',
    greetingPreview: 'નમસ્તે! આજે તમારા ખેતરમાં કેવી મદદ કરું?',
    createPlanPrompt: 'મારા ખેતર માટે પાક યોજના બનાવવામાં મદદ કરો.',
    fieldPhotoPlan: 'ખેતર ફોટો યોજના',
    attachedImage: 'પાકની છબી જોડાઈ',
    conversationFallback: 'વાતચીત',
    sendFailed: 'મોકલી શક્યા નહીં.',
    loadFailed: 'આ વાતચીત લોડ થઈ નહીં. કનેક્શન તપાસો અને ફરી પ્રયાસ કરો.',
    micStartFailed: 'માઇક્રોફોન શરૂ થયો નહીં.',
    micUnderstandFailed: 'અવાજ સમજાયો નહીં.',
    planNeedMessage: 'પહેલા સંદેશ મોકલો, પછી યોજના બનાવો.',
    planning: 'યોજના બની રહી છે…',
    planFailed: 'યોજના બની શકી નહીં.',
    deleteFailedTitle: 'કાઢી શક્યા નહીં',
    deleteFailedBody: 'વાતચીત કાઢી નહીં. ફરી પ્રયાસ કરો.',
    plainWordsRetry:
      'તમારું ખેતર પરિણામ મળ્યું છે, પણ સાદા શબ્દોમાં બતાવવું છે. કૃપા કરીને એ જ પ્રશ્ન ફરી પૂછો.',
    chipCrop: 'મારી જમીન માટે શ્રેષ્ઠ પાક',
    chipRain: 'કાલે વરસાદ પડશે?',
    chipFertilizer: 'ખાતર સૂચવો',
    chipSchemes: 'સરકારી યોજનાઓ જુઓ',
    chipIrrigate: 'સિંચાઈ કેવી રીતે કરું?',
    drawerTitle: 'તાજેતરની વાતચીત',
    drawerSubtitle: 'તમારી કૃષિ વાતચીત',
    newConversation: '+ નવી વાતચીત',
    emptyTitle: 'કોઈ તાજેતરની વાતચીત નથી',
    emptyBody: 'યોગ્ય સહયોગ સાથેની તમારી વાતચીત અહીં દેખાશે.',
    active: 'સક્રિય',
    todayTime: 'આજે',
    yesterday: 'ગઈકાલે',
    deleteTitle: 'વાતચીત કાઢી નાખો?',
    deleteBody: 'આ વાતચીત તમારી તાજેતરની યાદીમાંથી કાઢી નાખાશે.',
    deleteConfirm: 'કાઢી નાખો',
    deleteCancel: 'રદ',
  },
};

export function getAskAiCopy(languageId: string): AskAiCopy {
  return ASK_AI[languageId] ?? ASK_AI.en;
}
