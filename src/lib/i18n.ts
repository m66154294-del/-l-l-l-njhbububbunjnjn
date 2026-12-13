import type { Lang, SpeedMode } from '../types/chat';

export interface StarterPrompt {
  title: string;
  subtitle: string;
  prompt: string;
}

export interface CopyDict {
  brandName: string;
  newChat: string;
  searchChats: string;
  noChatsYet: string;
  noMatchingChats: string;
  today: string;
  yesterday: string;
  last7Days: string;
  older: string;
  rename: string;
  delete: string;
  save: string;
  cancel: string;
  clearAll: string;
  confirmClearAll: string;
  exportMd: string;
  customInstructions: string;
  customInstructionsTitle: string;
  customInstructionsDesc: string;
  customInstructionsPlaceholder: string;
  themeDark: string;
  themeLight: string;
  langToggle: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  inputPlaceholder: string;
  send: string;
  stop: string;
  attachImage: string;
  voiceInput: string;
  voiceListening: string;
  copy: string;
  copied: string;
  copyCode: string;
  regenerate: string;
  edit: string;
  retry: string;
  scrollToBottom: string;
  disclaimer: string;
  untitledChat: string;
  thinkingLabel: string;
  modes: Record<SpeedMode, { label: string; hint: string }>;
  starters: StarterPrompt[];
}

export const DICT: Record<Lang, CopyDict> = {
  ar: {
    brandName: 'حوار',
    newChat: 'محادثة جديدة',
    searchChats: 'بحث في المحادثات...',
    noChatsYet: 'لا توجد محادثات محفوظة بعد',
    noMatchingChats: 'لا توجد محادثات مطابقة',
    today: 'اليوم',
    yesterday: 'أمس',
    last7Days: 'آخر 7 أيام',
    older: 'أقدم',
    rename: 'إعادة تسمية',
    delete: 'حذف',
    save: 'حفظ',
    cancel: 'إلغاء',
    clearAll: 'مسح السجل',
    confirmClearAll: 'تأكيد مسح الكل؟',
    exportMd: 'تصدير Markdown',
    customInstructions: 'تعليمات مخصصة',
    customInstructionsTitle: 'التعليمات المخصصة للمساعد',
    customInstructionsDesc: 'أضف أسلوب الرد المفضل لديك أو مجال عملك ليتم تطبيقه تلقائياً في كل محادثة.',
    customInstructionsPlaceholder: 'مثال: أجب دائماً باختصار وبأسلوب عملي، وقدم أمثلة برمجية بـ TypeScript...',
    themeDark: 'الوضع الداكن',
    themeLight: 'الوضع الفاتح',
    langToggle: 'English',
    welcomeTitle: 'كيف يمكنني مساعدتك اليوم؟',
    welcomeSubtitle: 'اسألني أي شيء، اكتب كوداً، لخّص ملفات أو حلّل صوراً بسرعة فائقة.',
    inputPlaceholder: 'اكتب رسالتك هنا... (Enter للإرسال، Shift+Enter لسطر جديد)',
    send: 'إرسال',
    stop: 'إيقاف',
    attachImage: 'إرفاق صورة',
    voiceInput: 'إدخال صوتي',
    voiceListening: 'جارٍ الاستماع...',
    copy: 'نسخ',
    copied: 'تم النسخ',
    copyCode: 'نسخ الكود',
    regenerate: 'إعادة التوليد',
    edit: 'تعديل',
    retry: 'إعادة المحاولة',
    scrollToBottom: 'النزول للأسفل',
    disclaimer: 'يتم حفظ المحادثات محلياً في متصفحك. تحقق دائماً من المعلومات المهمة.',
    untitledChat: 'محادثة جديدة',
    thinkingLabel: 'جارٍ الكتابة...',
    modes: {
      instant: { label: 'فائق السرعة', hint: 'ردود لحظية للأسئلة السريعة' },
      fast: { label: 'سريع', hint: 'توازن مثالي بين السرعة والذكاء' },
      deep: { label: 'عميق', hint: 'تحليل أعمق للبرمجة والمسائل المعقدة' },
    },
    starters: [
      {
        title: 'كتابة كود برمجي',
        subtitle: 'بناء دالة أو حل خطأ برمجي بسرعة',
        prompt: 'اكتب لي دالة TypeScript سريعة ونظيفة للتحقق من صحة البريد الإلكتروني مع أمثلة استخدام.',
      },
      {
        title: 'صياغة احترافية',
        subtitle: 'رسالة بريد إلكتروني أو منشور واضح',
        prompt: 'اكتب لي رسالة بريد إلكتروني احترافية ومختصرة لمتابعة عرض عمل بعد مقابلة شخصية.',
      },
      {
        title: 'تلخيص وتبسيط',
        subtitle: 'تحويل الأفكار المعقدة لنقاط مركزة',
        prompt: 'اشرح لي كيف تعمل واجهات برمجة التطبيقات (APIs) بأسلوب بسيط مع تشبيه من الواقع.',
      },
      {
        title: 'عصف ذهني وخطة',
        subtitle: 'أفكار مشاريع وخطوات تنفيذ عملية',
        prompt: 'أعطني خطة عملية من 5 خطوات لإطلاق متجر إلكتروني ناجح بأقل تكلفة ممكنة.',
      },
    ],
  },
  en: {
    brandName: 'Hewar',
    newChat: 'New chat',
    searchChats: 'Search conversations...',
    noChatsYet: 'No saved conversations yet',
    noMatchingChats: 'No matching conversations',
    today: 'Today',
    yesterday: 'Yesterday',
    last7Days: 'Previous 7 days',
    older: 'Older',
    rename: 'Rename',
    delete: 'Delete',
    save: 'Save',
    cancel: 'Cancel',
    clearAll: 'Clear history',
    confirmClearAll: 'Confirm clear all?',
    exportMd: 'Export Markdown',
    customInstructions: 'Custom instructions',
    customInstructionsTitle: 'Custom Assistant Instructions',
    customInstructionsDesc: 'Define your preferred tone, role, or formatting preferences applied across every chat.',
    customInstructionsPlaceholder: 'Example: Keep responses concise, prefer TypeScript examples, and highlight edge cases...',
    themeDark: 'Dark mode',
    themeLight: 'Light mode',
    langToggle: 'العربية',
    welcomeTitle: 'How can I help you today?',
    welcomeSubtitle: 'Ask anything, write and debug code, summarize ideas, or analyze images with live streaming.',
    inputPlaceholder: 'Message Hewar... (Enter to send, Shift+Enter for new line)',
    send: 'Send',
    stop: 'Stop',
    attachImage: 'Attach image',
    voiceInput: 'Voice input',
    voiceListening: 'Listening...',
    copy: 'Copy',
    copied: 'Copied',
    copyCode: 'Copy code',
    regenerate: 'Regenerate',
    edit: 'Edit',
    retry: 'Retry',
    scrollToBottom: 'Scroll to bottom',
    disclaimer: 'Conversations are stored locally in your browser. Verify important details.',
    untitledChat: 'New chat',
    thinkingLabel: 'Writing...',
    modes: {
      instant: { label: 'Instant', hint: 'Lowest latency for everyday questions' },
      fast: { label: 'Fast', hint: 'Balanced speed and reasoning' },
      deep: { label: 'Deep', hint: 'Deeper analysis for coding and logic' },
    },
    starters: [
      {
        title: 'Write clean code',
        subtitle: 'Build a utility or debug logic fast',
        prompt: 'Write a clean TypeScript debounce hook for React with proper cleanup and usage example.',
      },
      {
        title: 'Draft a clear email',
        subtitle: 'Polished follow-up or project update',
        prompt: 'Draft a concise, professional follow-up email after a product discovery call.',
      },
      {
        title: 'Explain simply',
        subtitle: 'Break down technical concepts clearly',
        prompt: 'Explain how Server-Sent Events (SSE) differ from WebSockets with a practical example.',
      },
      {
        title: 'Action plan',
        subtitle: 'Turn an idea into 5 concrete steps',
        prompt: 'Give me a practical 5-step launch checklist for a small SaaS MVP.',
      },
    ],
  },
};
