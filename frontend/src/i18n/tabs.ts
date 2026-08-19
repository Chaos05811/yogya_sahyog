export type TabsCopy = {
  home: string;
  news: string;
  knowledge: string;
  profile: string;
};

const TABS: Record<string, TabsCopy> = {
  en: {
    home: 'Home',
    news: 'News',
    knowledge: 'Knowledge',
    profile: 'Profile',
  },
  hi: {
    home: 'होम',
    news: 'समाचार',
    knowledge: 'ज्ञान',
    profile: 'प्रोफ़ाइल',
  },
  gu: {
    home: 'હોમ',
    news: 'સમાચાર',
    knowledge: 'જ્ઞાન',
    profile: 'પ્રોફાઇલ',
  },
};

export function getTabsCopy(languageId: string): TabsCopy {
  return TABS[languageId] ?? TABS.en;
}
