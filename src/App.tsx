import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Download,
  PanelLeftOpen,
  Plus,
  X,
} from 'lucide-react';
import { DICT } from './lib/i18n';
import {
  exportChatToMarkdown,
  loadActiveChatId,
  loadChats,
  loadCustomInstructions,
  loadLang,
  loadMode,
  loadTheme,
  saveActiveChatId,
  saveChats,
  saveCustomInstructions,
  saveLang,
  saveMode,
  saveTheme,
} from './lib/storage';
import type { Attachment, ChatMessage, ChatSession, Lang, SpeedMode, Theme } from './types/chat';
import { BrandMark } from './components/BrandMark';
import { Sidebar } from './components/Sidebar';
import { MessageList } from './components/MessageList';
import { Composer } from './components/Composer';

function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function deriveTitle(text: string, fallback: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return fallback;
  return clean.length > 44 ? `${clean.slice(0, 44)}…` : clean;
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => loadTheme());
  const [lang, setLang] = useState<Lang>(() => loadLang());
  const [mode, setMode] = useState<SpeedMode>(() => loadMode());
  const [chats, setChats] = useState<ChatSession[]>(() => loadChats());
  const [activeChatId, setActiveChatId] = useState<string | null>(() => loadActiveChatId());
  const [customInstructions, setCustomInstructions] = useState<string>(() =>
    loadCustomInstructions()
  );

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [instructionsModalOpen, setInstructionsModalOpen] = useState(false);
  const [draftInstructions, setDraftInstructions] = useState(customInstructions);

  const abortRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);

  const dict = DICT[lang];

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) || null,
    [chats, activeChatId]
  );

  // Sync theme to document root
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Sync language & direction to document root
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    saveLang(lang);
  }, [lang]);

  useEffect(() => {
    saveMode(mode);
  }, [mode]);

  useEffect(() => {
    saveActiveChatId(activeChatId);
  }, [activeChatId]);

  // Persist chats when not actively streaming chunks (keeps streaming ultra-fast)
  useEffect(() => {
    if (!isStreaming) {
      saveChats(chats);
    }
  }, [chats, isStreaming]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const atBottom = distanceFromBottom < 80;
    shouldAutoScrollRef.current = atBottom;
    setShowScrollBottom(!atBottom && el.scrollHeight > el.clientHeight + 120);
  };

  // Follow stream when user hasn't scrolled up
  useEffect(() => {
    if (shouldAutoScrollRef.current && activeChat?.messages.length) {
      const el = scrollContainerRef.current;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    }
  }, [activeChat?.messages, isStreaming]);

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  }, []);

  const createNewChat = useCallback(() => {
    if (isStreaming) stopStreaming();
    setActiveChatId(null);
    setInput('');
    setAttachments([]);
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }, [isStreaming, stopStreaming]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        createNewChat();
      } else if (e.key === 'Escape') {
        if (instructionsModalOpen) {
          setInstructionsModalOpen(false);
        } else if (isStreaming) {
          stopStreaming();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createNewChat, instructionsModalOpen, isStreaming, stopStreaming]);

  const streamCompletion = useCallback(
    async (
      targetChatId: string,
      historyMessages: ChatMessage[],
      assistantMsgId: string,
      selectedMode: SpeedMode
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsStreaming(true);
      shouldAutoScrollRef.current = true;

      const startedAt = performance.now();

      try {
        const response = await fetch('/api/chat/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            mode: selectedMode,
            systemInstruction: customInstructions,
            messages: historyMessages.map((m) => ({
              role: m.role,
              text: m.text,
              attachments: m.attachments?.map((a) => ({
                mimeType: a.mimeType,
                data: a.data,
              })),
            })),
          }),
        });

        if (!response.ok || !response.body) {
          throw new Error(`HTTP ${response.status}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulatedText = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split('\n\n');
          buffer = events.pop() ?? '';

          for (const rawEvent of events) {
            const lines = rawEvent.split('\n');
            for (const line of lines) {
              if (!line.startsWith('data: ')) continue;
              const jsonStr = line.slice(6).trim();
              if (!jsonStr) continue;

              let parsed: {
                text?: string;
                done?: boolean;
                error?: string;
                errorEn?: string;
              };
              try {
                parsed = JSON.parse(jsonStr);
              } catch {
                continue;
              }

              if (parsed.error) {
                const errText = lang === 'en' && parsed.errorEn ? parsed.errorEn : parsed.error;
                setChats((prev) =>
                  prev.map((c) =>
                    c.id !== targetChatId
                      ? c
                      : {
                          ...c,
                          updatedAt: Date.now(),
                          messages: c.messages.map((m) =>
                            m.id === assistantMsgId
                              ? { ...m, text: errText, error: true }
                              : m
                          ),
                        }
                  )
                );
                return;
              }

              if (parsed.text) {
                accumulatedText += parsed.text;
                const snapshot = accumulatedText;
                setChats((prev) =>
                  prev.map((c) =>
                    c.id !== targetChatId
                      ? c
                      : {
                          ...c,
                          updatedAt: Date.now(),
                          messages: c.messages.map((m) =>
                            m.id === assistantMsgId ? { ...m, text: snapshot } : m
                          ),
                        }
                  )
                );
              }
            }
          }
        }

        const elapsedMs = Math.round(performance.now() - startedAt);
        setChats((prev) =>
          prev.map((c) =>
            c.id !== targetChatId
              ? c
              : {
                  ...c,
                  updatedAt: Date.now(),
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, elapsedMs } : m
                  ),
                }
          )
        );
      } catch (err: unknown) {
        if ((err as Error)?.name === 'AbortError') {
          return;
        }
        const msg =
          lang === 'ar'
            ? 'تعذر الاتصال بالخادم. تأكد من اتصالك بالإنترنت وحاول مرة أخرى.'
            : 'Unable to reach the server. Check your connection and try again.';
        setChats((prev) =>
          prev.map((c) =>
            c.id !== targetChatId
              ? c
              : {
                  ...c,
                  updatedAt: Date.now(),
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, text: msg, error: true } : m
                  ),
                }
          )
        );
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsStreaming(false);
      }
    },
    [customInstructions, lang]
  );

  const sendMessage = useCallback(
    async (overrideText?: string) => {
      const textToSend = (overrideText ?? input).trim();
      const currentAttachments = overrideText ? [] : attachments;
      if (!textToSend && currentAttachments.length === 0) return;
      if (isStreaming) return;

      const now = Date.now();
      const userMsg: ChatMessage = {
        id: makeId(),
        role: 'user',
        text: textToSend,
        createdAt: now,
        attachments: currentAttachments.length > 0 ? currentAttachments : undefined,
      };
      const assistantMsg: ChatMessage = {
        id: makeId(),
        role: 'model',
        text: '',
        createdAt: now + 1,
      };

      if (!overrideText) {
        setInput('');
        setAttachments([]);
      }

      if (!activeChat) {
        const newChatId = makeId();
        const newSession: ChatSession = {
          id: newChatId,
          title: deriveTitle(textToSend || currentAttachments[0]?.name || '', dict.untitledChat),
          createdAt: now,
          updatedAt: now,
          mode,
          messages: [userMsg, assistantMsg],
        };
        setChats((prev) => [newSession, ...prev]);
        setActiveChatId(newChatId);
        await streamCompletion(newChatId, [userMsg], assistantMsg.id, mode);
      } else {
        const updatedHistory = [...activeChat.messages, userMsg];
        const nextTitle =
          activeChat.messages.length === 0
            ? deriveTitle(textToSend, dict.untitledChat)
            : activeChat.title;

        setChats((prev) =>
          prev.map((c) =>
            c.id !== activeChat.id
              ? c
              : {
                  ...c,
                  title: nextTitle,
                  updatedAt: now,
                  mode,
                  messages: [...updatedHistory, assistantMsg],
                }
          )
        );
        await streamCompletion(activeChat.id, updatedHistory, assistantMsg.id, mode);
      }
    },
    [activeChat, attachments, dict.untitledChat, input, isStreaming, mode, streamCompletion]
  );

  const handleRegenerate = useCallback(
    async (assistantMsgIndex: number) => {
      if (!activeChat || isStreaming) return;
      const historyUpToPrompt = activeChat.messages.slice(0, assistantMsgIndex);
      if (historyUpToPrompt.length === 0) return;

      const newAssistantMsg: ChatMessage = {
        id: makeId(),
        role: 'model',
        text: '',
        createdAt: Date.now(),
      };

      setChats((prev) =>
        prev.map((c) =>
          c.id !== activeChat.id
            ? c
            : {
                ...c,
                updatedAt: Date.now(),
                messages: [...historyUpToPrompt, newAssistantMsg],
              }
        )
      );

      await streamCompletion(activeChat.id, historyUpToPrompt, newAssistantMsg.id, mode);
    },
    [activeChat, isStreaming, mode, streamCompletion]
  );

  const handleEditUserMessage = useCallback(
    async (msgIndex: number, newText: string) => {
      if (!activeChat || isStreaming) return;
      const prior = activeChat.messages.slice(0, msgIndex);
      const original = activeChat.messages[msgIndex];
      const editedUserMsg: ChatMessage = {
        ...original,
        text: newText,
        createdAt: Date.now(),
      };
      const newAssistantMsg: ChatMessage = {
        id: makeId(),
        role: 'model',
        text: '',
        createdAt: Date.now() + 1,
      };
      const updatedHistory = [...prior, editedUserMsg];

      setChats((prev) =>
        prev.map((c) =>
          c.id !== activeChat.id
            ? c
            : {
                ...c,
                updatedAt: Date.now(),
                messages: [...updatedHistory, newAssistantMsg],
              }
        )
      );

      await streamCompletion(activeChat.id, updatedHistory, newAssistantMsg.id, mode);
    },
    [activeChat, isStreaming, mode, streamCompletion]
  );

  const handleCopy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore
    }
  }, []);

  const handleSelectChat = (id: string) => {
    if (isStreaming) stopStreaming();
    setActiveChatId(id);
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  const handleRenameChat = (id: string, title: string) => {
    setChats((prev) => prev.map((c) => (c.id === id ? { ...c, title } : c)));
  };

  const handleDeleteChat = (id: string) => {
    if (id === activeChatId) {
      if (isStreaming) stopStreaming();
      setActiveChatId(null);
    }
    setChats((prev) => prev.filter((c) => c.id !== id));
  };

  const handleClearAll = () => {
    if (isStreaming) stopStreaming();
    setChats([]);
    setActiveChatId(null);
  };

  const saveInstructions = () => {
    setCustomInstructions(draftInstructions);
    saveCustomInstructions(draftInstructions);
    setInstructionsModalOpen(false);
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-white dark:bg-[#0d0f12] text-slate-900 dark:text-slate-100">
      <Sidebar
        chats={chats}
        activeChatId={activeChatId}
        isOpen={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
        onSelectChat={handleSelectChat}
        onNewChat={createNewChat}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
        onClearAll={handleClearAll}
        onOpenInstructions={() => {
          setDraftInstructions(customInstructions);
          setInstructionsModalOpen(true);
        }}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
        dict={dict}
      />

      {/* Main Chat Viewport */}
      <main className="flex-1 flex flex-col min-w-0 h-full relative">
        {/* Top Bar (3-zone clean header) */}
        <header className="h-14 shrink-0 flex items-center justify-between gap-4 px-4 sm:px-6 border-b border-slate-200 dark:border-white/[0.07] bg-white/80 dark:bg-[#0d0f12]/80 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                title="Open sidebar"
                aria-label="Open sidebar"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.07] transition-colors shrink-0 cursor-pointer"
              >
                <PanelLeftOpen className={`w-4.5 h-4.5 ${lang === 'ar' ? 'scale-x-[-1]' : ''}`} />
              </button>
            )}

            <div className="flex items-center gap-2 min-w-0">
              {!sidebarOpen && <BrandMark className="w-6 h-6 shrink-0" />}
              <h1 dir="auto" className="text-sm font-semibold truncate text-slate-800 dark:text-slate-100">
                {activeChat ? activeChat.title : dict.brandName}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeChat && activeChat.messages.length > 0 && (
              <button
                type="button"
                onClick={() => exportChatToMarkdown(activeChat)}
                title={dict.exportMd}
                aria-label={dict.exportMd}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/[0.1] hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{dict.exportMd}</span>
              </button>
            )}

            <button
              type="button"
              onClick={createNewChat}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{dict.newChat}</span>
            </button>
          </div>
        </header>

        {/* Conversation Area or Empty Welcome */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto relative"
        >
          {!activeChat || activeChat.messages.length === 0 ? (
            <div className="min-h-full flex flex-col items-center justify-center px-4 py-10 max-w-3xl mx-auto">
              <div className="mb-5">
                <BrandMark className="w-12 h-12" />
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold text-center text-slate-900 dark:text-white tracking-tight text-balance mb-2.5">
                {dict.welcomeTitle}
              </h2>
              <p className="text-sm sm:text-base text-center text-slate-500 dark:text-slate-400 max-w-lg mb-8">
                {dict.welcomeSubtitle}
              </p>

              {/* 4 Prompt Starter Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                {dict.starters.map((starter) => (
                  <button
                    key={starter.title}
                    type="button"
                    onClick={() => sendMessage(starter.prompt)}
                    className="group text-start p-4 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] hover:bg-slate-100/80 dark:hover:bg-white/[0.05] hover:border-slate-300 dark:hover:border-white/20 transition-all cursor-pointer"
                  >
                    <div className="text-sm font-semibold text-slate-900 dark:text-white mb-1 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                      {starter.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {starter.subtitle}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <MessageList
              messages={activeChat.messages}
              isStreaming={isStreaming}
              onCopy={handleCopy}
              onRegenerate={handleRegenerate}
              onEditUserMessage={handleEditUserMessage}
              dict={dict}
            />
          )}
        </div>

        {/* Scroll to Bottom Floating Button */}
        {showScrollBottom && (
          <div className="absolute bottom-36 inset-x-0 flex justify-center pointer-events-none z-10">
            <button
              type="button"
              onClick={() => {
                shouldAutoScrollRef.current = true;
                scrollToBottom('smooth');
              }}
              aria-label={dict.scrollToBottom}
              title={dict.scrollToBottom}
              className="pointer-events-auto inline-flex items-center justify-center w-9 h-9 rounded-full bg-white dark:bg-[#1e232c] border border-slate-200 dark:border-white/15 shadow-md text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#272d38] transition-colors cursor-pointer"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Composer */}
        <Composer
          input={input}
          setInput={setInput}
          attachments={attachments}
          setAttachments={setAttachments}
          isStreaming={isStreaming}
          onSend={() => sendMessage()}
          onStop={stopStreaming}
          mode={mode}
          onChangeMode={setMode}
          lang={lang}
          dict={dict}
        />
      </main>

      {/* Custom Instructions Modal */}
      {instructionsModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setInstructionsModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#15181e] p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {dict.customInstructionsTitle}
              </h3>
              <button
                type="button"
                onClick={() => setInstructionsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                aria-label={dict.cancel}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {dict.customInstructionsDesc}
            </p>

            <textarea
              dir="auto"
              rows={5}
              value={draftInstructions}
              onChange={(e) => setDraftInstructions(e.target.value)}
              placeholder={dict.customInstructionsPlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0d0f12] p-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-500"
            />

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setInstructionsModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                {dict.cancel}
              </button>
              <button
                type="button"
                onClick={saveInstructions}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700 cursor-pointer"
              >
                {dict.save}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
