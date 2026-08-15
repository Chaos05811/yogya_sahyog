export type ChatRole = 'user' | 'assistant';

export type ChatAction = {
  label: string;
  type: 'create-plan';
};

export type ChatMessage = {
  id: string;
  role: ChatRole;
  text?: string;
  imageUri?: string;
  timestamp: string;
  action?: ChatAction;
  highlightedWords?: string[];
};

export type Conversation = {
  id: string;
  title: string;
  preview: string;
  updatedAt: number;
  messages: ChatMessage[];
};
