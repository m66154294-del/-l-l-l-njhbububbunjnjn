import type { ChatSession, Lang, SpeedMode, Theme } from '../types/chat';

const CHATS_KEY = 'hewar_chats_v1';
const ACTIVE_CHAT_KEY = 'hewar_active_chat_v1';
const THEME_KEY = 'hewar_theme_v1';
const LANG_KEY = 'hewar_lang_v1';
const MODE_KEY = 'hewar_mode_v1';
const INSTRUCTIONS_KEY = 'hewar_instructions_v1';

export function loadChats(): ChatSession[] {
  try {
    const raw = localStorage.getItem(CHATS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveChats(chats: ChatSession[]): void {
  try {
    localStorage.setItem(CHATS_KEY, JSON.stringify(chats));
  } catch {
    // If localStorage quota is full due to image attachments, strip base64 payloads from older chats
    try {
      const trimmed = chats.slice(0, 40).map((chat, idx) =>
        idx === 0
          ? chat
          : {
              ...chat,
              messages: chat.messages.map((m) => ({
                ...m,
                attachments: undefined,
              })),
            }
      );
      localStorage.setItem(CHATS_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore storage error gracefully
    }
  }
}

export function loadActiveChatId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_CHAT_KEY);
  } catch {
    return null;
  }
}

export function saveActiveChatId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_CHAT_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_CHAT_KEY);
    }
  } catch {
    // Ignore
  }
}

export function loadTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

export function loadLang(): Lang {
  try {
    return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

export function saveLang(lang: Lang): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Ignore
  }
}

export function loadMode(): SpeedMode {
  try {
    const v = localStorage.getItem(MODE_KEY);
    if (v === 'instant' || v === 'fast' || v === 'deep') return v;
    return 'instant';
  } catch {
    return 'instant';
  }
}

export function saveMode(mode: SpeedMode): void {
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    // Ignore
  }
}

export function loadCustomInstructions(): string {
  try {
    return localStorage.getItem(INSTRUCTIONS_KEY) || '';
  } catch {
    return '';
  }
}

export function saveCustomInstructions(text: string): void {
  try {
    localStorage.setItem(INSTRUCTIONS_KEY, text);
  } catch {
    // Ignore
  }
}

export function exportChatToMarkdown(chat: ChatSession): void {
  const lines: string[] = [`# ${chat.title}`, ''];
  for (const msg of chat.messages) {
    const speaker = msg.role === 'user' ? 'User' : 'Assistant';
    lines.push(`## ${speaker}`);
    lines.push('');
    lines.push(msg.text);
    lines.push('');
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${chat.title.replace(/[^a-zA-Z0-9\u0600-\u06FF_-]+/g, '-').slice(0, 48) || 'chat'}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
