export type SpeedMode = 'instant' | 'fast' | 'deep';

export type Lang = 'ar' | 'en';

export type Theme = 'dark' | 'light';

export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  data: string;
  previewUrl: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  createdAt: number;
  attachments?: Attachment[];
  error?: boolean;
  elapsedMs?: number;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
  mode: SpeedMode;
}
