import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Conversation } from '../types/chat';

const STORAGE_KEY = '@yogya_sahyog_recent_chats';

export const SEED_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-1',
    title: 'Suitable crop for 2 acres',
    preview: 'The best crop depends on your soil, season and budget...',
    updatedAt: Date.now(),
    messages: [
      {
        id: '1',
        role: 'assistant',
        text: 'Namaste! 🌿\n\nHow can I help with your farm today?',
        timestamp: '9:31 AM',
      },
      {
        id: '2',
        role: 'user',
        text: 'Which crop is suitable for my 2-acre farm?',
        timestamp: '9:32 AM',
      },
      {
        id: '3',
        role: 'assistant',
        text: 'For a 2-acre farm in Ahmedabad, the best crop depends on your soil, season, weather and budget.\n\nShare a few details and I’ll suggest the most suitable options and a practical crop plan for you.',
        timestamp: '9:33 AM',
        action: {
          label: 'Create crop plan',
          type: 'create-plan',
        },
      },
    ],
  },
  {
    id: 'conv-2',
    title: 'Fertilizer for rice',
    preview: 'For rice during vegetative growth, balanced nitrogen is key...',
    updatedAt: Date.now() - 86400000, // Yesterday
    messages: [
      {
        id: '201',
        role: 'assistant',
        text: 'Namaste! 🌿\n\nHow can I help with your farm today?',
        timestamp: 'Yesterday, 4:15 PM',
      },
      {
        id: '202',
        role: 'user',
        text: 'Which fertilizer should I use for my rice crop?',
        timestamp: 'Yesterday, 4:16 PM',
      },
      {
        id: '203',
        role: 'assistant',
        text: 'For rice during vegetative growth, balanced nitrogen is key. Apply urea in split doses along with zinc sulphate if soil test shows deficiency.',
        timestamp: 'Yesterday, 4:17 PM',
      },
    ],
  },
  {
    id: 'conv-3',
    title: 'Rain and irrigation',
    preview: 'Delay irrigation if heavy rainfall is expected tomorrow...',
    updatedAt: Date.now() - 86400000 * 3, // 3 days ago
    messages: [
      {
        id: '301',
        role: 'assistant',
        text: 'Namaste! 🌿\n\nHow can I help with your farm today?',
        timestamp: '12 Aug, 10:00 AM',
      },
      {
        id: '302',
        role: 'user',
        text: 'Will it rain tomorrow? Should I irrigate?',
        timestamp: '12 Aug, 10:01 AM',
      },
      {
        id: '303',
        role: 'assistant',
        text: 'Delay irrigation if heavy rainfall is expected tomorrow in your district. Check local forecast before opening canal gates.',
        timestamp: '12 Aug, 10:02 AM',
      },
    ],
  },
  {
    id: 'conv-4',
    title: 'Government farming schemes',
    preview: 'These schemes may be available in Gujarat for subsidy...',
    updatedAt: Date.now() - 86400000 * 5, // 5 days ago
    messages: [
      {
        id: '401',
        role: 'assistant',
        text: 'Namaste! 🌿\n\nHow can I help with your farm today?',
        timestamp: '10 Aug, 2:30 PM',
      },
      {
        id: '402',
        role: 'user',
        text: 'Which government farming schemes are available for me?',
        timestamp: '10 Aug, 2:31 PM',
      },
      {
        id: '403',
        role: 'assistant',
        text: 'These schemes may be available in Gujarat for subsidy: PM-KISAN, Subsidized Drip Irrigation Scheme, and Soil Health Card subsidies.',
        timestamp: '10 Aug, 2:32 PM',
      },
    ],
  },
];

export async function loadRecentChats(): Promise<Conversation[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // Seed default conversations on first run
      await saveRecentChats(SEED_CONVERSATIONS);
      return SEED_CONVERSATIONS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return SEED_CONVERSATIONS;
  } catch (error) {
    console.warn('Failed to load recent chats from storage:', error);
    return SEED_CONVERSATIONS;
  }
}

export async function saveRecentChats(chats: Conversation[]): Promise<void> {
  try {
    const dataToSave = chats.map((conv) => ({
      ...conv,
      messages: conv.messages.map((msg) => ({
        ...msg,
        // Avoid storing temporary local file URIs permanently if they might expire
        imageUri: msg.imageUri?.startsWith('file://') ? msg.imageUri : msg.imageUri,
      })),
    }));
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
  } catch (error) {
    console.warn('Failed to save recent chats to storage:', error);
  }
}
