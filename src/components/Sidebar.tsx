import React, { useMemo, useState } from 'react';
import {
  Check,
  Globe,
  MessageSquare,
  Moon,
  PanelLeftClose,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type { ChatSession, Lang, Theme } from '../types/chat';
import type { CopyDict } from '../lib/i18n';
import { BrandMark } from './BrandMark';

interface SidebarProps {
  chats: ChatSession[];
  activeChatId: string | null;
  isOpen: boolean;
  onCloseMobile: () => void;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
  onRenameChat: (id: string, title: string) => void;
  onDeleteChat: (id: string) => void;
  onClearAll: () => void;
  onOpenInstructions: () => void;
  theme: Theme;
  onToggleTheme: () => void;
  lang: Lang;
  onToggleLang: () => void;
  dict: CopyDict;
}

export const Sidebar: React.FC<SidebarProps> = ({
  chats,
  activeChatId,
  isOpen,
  onCloseMobile,
  onSelectChat,
  onNewChat,
  onRenameChat,
  onDeleteChat,
  onClearAll,
  onOpenInstructions,
  theme,
  onToggleTheme,
  lang,
  onToggleLang,
  dict,
}) => {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const groupedChats = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = query
      ? chats.filter(
          (c) =>
            c.title.toLowerCase().includes(query) ||
            c.messages.some((m) => m.text.toLowerCase().includes(query))
        )
      : chats;

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 86_400_000;
    const startOf7Days = startOfToday - 7 * 86_400_000;

    const groups: Array<{ label: string; items: ChatSession[] }> = [
      { label: dict.today, items: [] },
      { label: dict.yesterday, items: [] },
      { label: dict.last7Days, items: [] },
      { label: dict.older, items: [] },
    ];

    for (const chat of filtered) {
      if (chat.updatedAt >= startOfToday) groups[0].items.push(chat);
      else if (chat.updatedAt >= startOfYesterday) groups[1].items.push(chat);
      else if (chat.updatedAt >= startOf7Days) groups[2].items.push(chat);
      else groups[3].items.push(chat);
    }

    return groups.filter((g) => g.items.length > 0);
  }, [chats, search, dict]);

  const startRename = (chat: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(chat.id);
    setEditValue(chat.title);
  };

  const commitRename = (id: string) => {
    const trimmed = editValue.trim();
    if (trimmed) {
      onRenameChat(id, trimmed);
    }
    setEditingId(null);
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed md:static inset-y-0 start-0 z-40 flex flex-col w-[268px] shrink-0 bg-slate-50 dark:bg-[#14171c] border-e border-slate-200 dark:border-white/[0.08] transition-transform duration-200 ease-out ${
          isOpen
            ? 'translate-x-0'
            : 'hidden md:hidden'
        }`}
        aria-label={dict.brandName}
      >
        {/* Top Brand + New Chat */}
        <div className="flex items-center justify-between gap-2 px-3.5 py-3 border-b border-slate-200 dark:border-white/[0.07]">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandMark className="w-7 h-7 shrink-0" />
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
              {dict.brandName}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onNewChat}
              title={dict.newChat}
              aria-label={dict.newChat}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <Plus className="w-4.5 h-4.5" />
            </button>
            <button
              type="button"
              onClick={onCloseMobile}
              title="Close sidebar"
              aria-label="Close sidebar"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <PanelLeftClose className={`w-4.5 h-4.5 ${lang === 'ar' ? 'scale-x-[-1]' : ''}`} />
            </button>
          </div>
        </div>

        {/* Search Input */}
        <div className="px-3 pt-3 pb-2">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={dict.searchChats}
              className="w-full ps-9 pe-8 py-2 text-xs rounded-lg bg-white dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-teal-500 dark:focus:border-teal-400 transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute end-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Chat History List */}
        <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-4">
          {groupedChats.length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-slate-400 dark:text-slate-500">
              {search.trim() ? dict.noMatchingChats : dict.noChatsYet}
            </div>
          ) : (
            groupedChats.map((group) => (
              <div key={group.label}>
                <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                  {group.label}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((chat) => {
                    const isActive = chat.id === activeChatId;
                    const isEditing = editingId === chat.id;

                    return (
                      <div
                        key={chat.id}
                        onClick={() => {
                          if (!isEditing) {
                            onSelectChat(chat.id);
                          }
                        }}
                        className={`group relative flex items-center gap-2 px-2.5 py-2 rounded-lg text-[13px] cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-slate-200/80 dark:bg-white/[0.09] text-slate-900 dark:text-white font-medium'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-white/[0.05] hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <MessageSquare className="w-3.5 h-3.5 shrink-0 text-slate-400 dark:text-slate-500" />

                        {isEditing ? (
                          <div
                            className="flex items-center gap-1 flex-1 min-w-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="text"
                              autoFocus
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename(chat.id);
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              onBlur={() => commitRename(chat.id)}
                              className="w-full px-1.5 py-0.5 text-xs rounded bg-white dark:bg-slate-900 border border-teal-500 text-slate-900 dark:text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => commitRename(chat.id)}
                              className="p-1 text-teal-600 dark:text-teal-400 cursor-pointer"
                              aria-label={dict.save}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <span dir="auto" className="flex-1 truncate">
                              {chat.title || dict.untitledChat}
                            </span>

                            <div
                              className={`flex items-center gap-0.5 shrink-0 transition-opacity ${
                                isActive
                                  ? 'opacity-100'
                                  : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={(e) => startRename(chat, e)}
                                title={dict.rename}
                                aria-label={dict.rename}
                                className="p-1 rounded hover:bg-slate-300/60 dark:hover:bg-white/10 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteChat(chat.id);
                                }}
                                title={dict.delete}
                                aria-label={dict.delete}
                                className="p-1 rounded hover:bg-red-500/15 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Bottom Utilities */}
        <div className="p-2.5 border-t border-slate-200 dark:border-white/[0.07] space-y-1">
          <button
            type="button"
            onClick={onOpenInstructions}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span className="truncate">{dict.customInstructions}</span>
          </button>

          {chats.length > 0 && (
            <div className="flex items-center gap-1">
              {confirmClear ? (
                <div className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-xs">
                  <span className="text-red-700 dark:text-red-300 font-medium truncate">
                    {dict.confirmClearAll}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onClearAll();
                        setConfirmClear(false);
                      }}
                      className="px-2 py-1 rounded bg-red-600 text-white hover:bg-red-700 font-medium cursor-pointer"
                    >
                      {dict.delete}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-2 py-1 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10 cursor-pointer"
                    >
                      {dict.cancel}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 shrink-0" />
                  <span className="truncate">{dict.clearAll}</span>
                </button>
              )}
            </div>
          )}

          <div className="flex items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={onToggleTheme}
              className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20 transition-colors whitespace-nowrap cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 shrink-0" />
                  <span>{dict.themeLight}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 shrink-0" />
                  <span>{dict.themeDark}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleLang}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>{dict.langToggle}</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
