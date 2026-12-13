import React, { useState } from 'react';
import { Check, Copy, Pencil, RefreshCw, RotateCcw } from 'lucide-react';
import type { ChatMessage } from '../types/chat';
import type { CopyDict } from '../lib/i18n';
import { BrandMark } from './BrandMark';
import { MarkdownRenderer } from './MarkdownRenderer';

interface MessageListProps {
  messages: ChatMessage[];
  isStreaming: boolean;
  onCopy: (text: string) => void;
  onRegenerate: (assistantMsgIndex: number) => void;
  onEditUserMessage: (msgIndex: number, newText: string) => void;
  dict: CopyDict;
}

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  isStreaming,
  onCopy,
  onRegenerate,
  onEditUserMessage,
  dict,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const handleCopyClick = (id: string, text: string) => {
    onCopy(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {messages.map((msg, idx) => {
        const isLast = idx === messages.length - 1;
        const isUser = msg.role === 'user';
        const isEditing = editingId === msg.id;

        if (isUser) {
          return (
            <div key={msg.id} className="group flex flex-col items-end">
              <div className="max-w-[88%] sm:max-w-[78%] space-y-2">
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="flex flex-wrap justify-end gap-2">
                    {msg.attachments.map((att) => (
                      <img
                        key={att.id}
                        src={att.previewUrl}
                        alt={att.name}
                        className="max-h-56 rounded-xl border border-slate-200 dark:border-white/10 object-cover"
                      />
                    ))}
                  </div>
                )}

                {isEditing ? (
                  <div className="w-full min-w-[260px] sm:min-w-[380px] rounded-2xl border border-teal-500 bg-white dark:bg-[#171a21] p-3 space-y-2.5">
                    <textarea
                      dir="auto"
                      rows={3}
                      autoFocus
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          if (editText.trim()) {
                            onEditUserMessage(idx, editText.trim());
                            setEditingId(null);
                          }
                        }
                        if (e.key === 'Escape') {
                          setEditingId(null);
                        }
                      }}
                      className="w-full resize-none bg-transparent text-[15px] text-slate-900 dark:text-slate-100 focus:outline-none"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                      >
                        {dict.cancel}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (editText.trim()) {
                            onEditUserMessage(idx, editText.trim());
                            setEditingId(null);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700 cursor-pointer"
                      >
                        {dict.send}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    dir="auto"
                    className="rounded-2xl bg-slate-100 dark:bg-[#1f242d] border border-slate-200/70 dark:border-white/[0.06] px-4 py-3 text-[15px] leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-wrap"
                  >
                    {msg.text}
                  </div>
                )}
              </div>

              {!isEditing && !isStreaming && (
                <div className="flex items-center gap-1 mt-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => handleCopyClick(msg.id, msg.text)}
                    title={dict.copy}
                    aria-label={dict.copy}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {copiedId === msg.id ? (
                      <Check className="w-3.5 h-3.5 text-teal-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(msg.id);
                      setEditText(msg.text);
                    }}
                    title={dict.edit}
                    aria-label={dict.edit}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        }

        // Model (Assistant) Message
        const activeStream = isStreaming && isLast;
        const showEmptyLoader = activeStream && !msg.text;

        return (
          <div key={msg.id} className="group flex items-start gap-3.5">
            <div className="pt-0.5 shrink-0">
              <BrandMark className="w-7 h-7" />
            </div>

            <div className="flex-1 min-w-0">
              {msg.error ? (
                <div className="rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300 space-y-2.5">
                  <p dir="auto">{msg.text}</p>
                  {!isStreaming && (
                    <button
                      type="button"
                      onClick={() => onRegenerate(idx)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-700 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{dict.retry}</span>
                    </button>
                  )}
                </div>
              ) : showEmptyLoader ? (
                <div className="flex items-center gap-2 py-2 text-sm text-slate-500 dark:text-slate-400">
                  <span>{dict.thinkingLabel}</span>
                  <span className="streaming-cursor" aria-hidden="true" />
                </div>
              ) : (
                <MarkdownRenderer content={msg.text} isStreaming={activeStream} dict={dict} />
              )}

              {!activeStream && !msg.error && msg.text && (
                <div className="flex items-center gap-2 mt-2 text-xs text-slate-400 dark:text-slate-500">
                  <button
                    type="button"
                    onClick={() => handleCopyClick(msg.id, msg.text)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    {copiedId === msg.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-teal-500" />
                        <span className="text-teal-600 dark:text-teal-400">{dict.copied}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{dict.copy}</span>
                      </>
                    )}
                  </button>

                  {!isStreaming && (
                    <button
                      type="button"
                      onClick={() => onRegenerate(idx)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{dict.regenerate}</span>
                    </button>
                  )}

                  {typeof msg.elapsedMs === 'number' && msg.elapsedMs > 0 && (
                    <span className="tabular-nums text-[11px] ms-auto">
                      {(msg.elapsedMs / 1000).toFixed(1)}s
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
