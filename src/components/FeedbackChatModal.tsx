import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  MessageSquareText,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  FeedbackCategory,
  FeedbackMessage,
  SessionUser,
} from '../types';
import { getChatUiCopy } from '../utils/aboutCopy';
import { getLanguageDir } from '../utils/i18n';

interface FeedbackChatModalProps {
  open: boolean;
  language: AppLanguage;
  accent: string;
  sessionUser: SessionUser | null;
  messages: FeedbackMessage[];
  onClose: () => void;
  onSubmit: (params: {
    senderName: string;
    senderEmail?: string;
    category: FeedbackCategory;
    rating: number;
    text: string;
  }) => void;
}

const CATEGORIES: FeedbackCategory[] = ['suggestion', 'bug', 'feature', 'review'];

function formatShortTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const FeedbackChatModal: React.FC<FeedbackChatModalProps> = ({
  open,
  language,
  accent,
  sessionUser,
  messages,
  onClose,
  onSubmit,
}) => {
  const copy = getChatUiCopy(language);
  const dir = getLanguageDir(language);

  const [category, setCategory] = useState<FeedbackCategory>('review');
  const [rating, setRating] = useState(5);
  const [senderName, setSenderName] = useState('');
  const [text, setText] = useState('');

  useEffect(() => {
    setSenderName(sessionUser?.name || '');
    setText('');
  }, [sessionUser?.gmail, sessionUser?.name]);

  useEffect(() => {
    if (!open) return;
    setSenderName((prev) => prev || sessionUser?.name || '');
  }, [open, sessionUser?.name]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    onSubmit({
      senderName: senderName.trim() || sessionUser?.name || 'Studio User',
      senderEmail: sessionUser?.gmail,
      category,
      rating,
      text: clean,
    });
    setText('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/78 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-chat-title"
      dir={dir}
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#1d2024] border border-white/[0.12] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-start justify-between gap-3 bg-[#181a1e]">
          <div className="flex items-start gap-2.5 min-w-0">
            <span
              className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center mt-0.5"
              style={{ backgroundColor: `${accent}24`, color: accent }}
            >
              <MessageSquareText className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 id="feedback-chat-title" className="text-base font-extrabold text-[#f4f5f7] leading-snug">
                {copy.title}
              </h2>
              <p className="text-[11px] text-[#a1a7b3] leading-relaxed mt-0.5">
                {copy.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/[0.08] text-[#a1a7b3] shrink-0"
            aria-label="Close feedback chat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Thread History */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#15171a]">
          {messages.length === 0 ? (
            <div className="rounded-2xl bg-[#1e2126] border border-white/[0.07] p-6 text-center space-y-1.5 my-2">
              <Sparkles className="w-6 h-6 mx-auto" style={{ color: accent }} />
              <div className="text-sm font-bold text-[#f4f5f7]">{copy.emptyTitle}</div>
              <p className="text-xs text-[#9ea6b2] leading-relaxed">{copy.emptyDesc}</p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className="rounded-2xl bg-[#1f2228] border border-white/[0.08] p-3.5 space-y-2.5"
              >
                {/* User Message */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-extrabold text-[#f4f5f7]">
                        {msg.senderName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white/[0.09] text-[10px] font-bold text-[#d1d5db]">
                        {copy.categories[msg.category]}
                      </span>
                      {msg.resolved && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-[10px] font-bold text-emerald-300">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{copy.resolvedTag}</span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 mt-1" aria-label={`${msg.rating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3 h-3 ${
                            s <= msg.rating
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-white/20'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <span className="text-[10px] text-[#8b93a0] whitespace-nowrap shrink-0 font-mono-tabular">
                    {formatShortTime(msg.createdAt)}
                  </span>
                </div>

                <p className="text-xs sm:text-[13px] text-[#eef0f3] leading-relaxed whitespace-pre-wrap break-words">
                  {msg.text}
                </p>

                {/* Official Instant Auto-Reply */}
                <div
                  className="rounded-xl p-2.5 border text-[11px] leading-relaxed space-y-1"
                  style={{
                    backgroundColor: `${accent}14`,
                    borderColor: `${accent}44`,
                  }}
                >
                  <div className="inline-flex items-center gap-1 font-extrabold" style={{ color: accent }}>
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>{copy.autoReplyTag}</span>
                  </div>
                  <p className="text-[#dce7eb]">{msg.autoReply}</p>
                </div>

                {/* Real Admin Reply */}
                {msg.adminReply && (
                  <div className="rounded-xl p-2.5 bg-amber-500/14 border border-amber-400/40 text-[11px] leading-relaxed space-y-1">
                    <div className="inline-flex items-center gap-1 font-extrabold text-[#facc15]">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>{copy.adminReplyTag}</span>
                    </div>
                    <p className="text-amber-50 whitespace-pre-wrap break-words">
                      {msg.adminReply}
                    </p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Compose Form */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-white/[0.08] bg-[#1a1d21] space-y-3"
        >
          {/* Category row */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors border ${
                    active
                      ? 'text-[#0c1418] border-transparent'
                      : 'bg-white/[0.06] text-[#c5cbd4] border-white/[0.08] hover:bg-white/[0.12]'
                  }`}
                  style={active ? { backgroundColor: accent } : undefined}
                >
                  {copy.categories[cat]}
                </button>
              );
            })}
          </div>

          {/* Star Rating Row */}
          <div className="flex items-center justify-between gap-2 rounded-xl bg-[#121417] border border-white/[0.08] px-3 py-2">
            <span className="text-[11px] font-semibold text-[#b4bac4]">
              {copy.ratingLabel}
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-0.5 transition-transform active:scale-90"
                  aria-label={`${star} star${star > 1 ? 's' : ''}`}
                >
                  <Star
                    className={`w-5 h-5 ${
                      star <= rating
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-white/25'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            placeholder={copy.namePlaceholder}
            maxLength={60}
            className="w-full min-h-[40px] rounded-xl bg-[#121417] border border-white/[0.1] px-3 text-xs text-[#f4f5f7] placeholder:text-[#7c8490]"
          />

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={copy.messagePlaceholder}
            rows={2}
            maxLength={600}
            required
            className="w-full rounded-xl bg-[#121417] border border-white/[0.1] px-3 py-2.5 text-xs sm:text-sm text-[#f4f5f7] placeholder:text-[#7c8490] resize-none"
          />

          <button
            type="submit"
            disabled={!text.trim()}
            className="w-full min-h-[44px] rounded-xl text-xs sm:text-sm font-extrabold text-[#0b151a] inline-flex items-center justify-center gap-2 transition-opacity disabled:opacity-45"
            style={{ backgroundColor: accent }}
          >
            <Send className="w-4 h-4" />
            <span>{copy.sendBtn}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
