import React, { useState } from 'react';
import { Check, Download, Laptop, Share2, Smartphone, WifiOff, X } from 'lucide-react';
import type { AppLanguage } from '../types';
import { getLanguageDir } from '../utils/i18n';
import { type DevicePlatform, getPwaUiCopy } from '../utils/pwaHelpers';
import { buildWindowsShortcutContent } from '../utils/planAccess';

interface InstallBannerPopupProps {
  open: boolean;
  language: AppLanguage;
  platform: DevicePlatform;
  accent: string;
  onInstall: () => void;
  onDismiss: () => void;
}

export const InstallBannerPopup: React.FC<InstallBannerPopupProps> = ({
  open,
  language,
  platform,
  accent,
  onInstall,
  onDismiss,
}) => {
  if (!open) return null;
  const copy = getPwaUiCopy(language);
  const textDir = getLanguageDir(language);
  const isMobile = platform === 'ios' || platform === 'android';

  return (
    <div
      role="dialog"
      aria-label={copy.popupTitle}
      dir={textDir}
      className="fixed bottom-3.5 left-3 right-3 sm:left-auto sm:right-5 sm:bottom-5 sm:w-[370px] z-[45] srain-install-slide-up"
    >
      <div className="rounded-2xl bg-[#1b2027]/96 backdrop-blur-xl border border-white/[0.16] shadow-[0_20px_50px_rgba(0,0,0,0.6)] p-3.5 flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-white p-1 shrink-0 shadow-md flex items-center justify-center overflow-hidden">
          <img
            src="/pwa-192x192.png"
            alt="SRAIN ECHO"
            className="w-full h-full object-contain"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h2 className="text-xs sm:text-sm font-extrabold text-[#f4f5f7] truncate">
              {copy.popupTitle}
            </h2>
            <span
              className="px-1.5 py-[1px] rounded text-[9px] font-extrabold tracking-wider shrink-0"
              style={{ backgroundColor: `${accent}26`, color: accent }}
            >
              {copy.installBadge}
            </span>
          </div>
          <p className="text-[11px] text-[#aeb6c3] leading-snug mt-0.5 line-clamp-2">
            {isMobile ? copy.popupDescMobile : copy.popupDescDesktop}
          </p>
        </div>

        <div className="flex flex-col gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onInstall}
            className="px-3.5 min-h-[34px] rounded-xl text-[11px] font-extrabold text-[#0b131c] inline-flex items-center justify-center gap-1 hover:brightness-110 transition-all shadow"
            style={{ backgroundColor: accent }}
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.installBtn}</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="px-3 min-h-[26px] rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-[10px] font-semibold text-[#cbd5e1]"
          >
            {copy.laterBtn}
          </button>
        </div>
      </div>
    </div>
  );
};

interface InstallGuideModalProps {
  open: boolean;
  language: AppLanguage;
  platform: DevicePlatform;
  accent: string;
  isInstalled?: boolean;
  isInstallable?: boolean;
  onTriggerInstall?: () => Promise<boolean> | void;
  onNotify?: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
  onClose: () => void;
}

export const InstallGuideModal: React.FC<InstallGuideModalProps> = ({
  open,
  language,
  platform,
  accent,
  isInstalled = false,
  isInstallable = false,
  onTriggerInstall,
  onNotify,
  onClose,
}) => {
  const [actionFeedback, setActionFeedback] = useState<{ id: string; text: string } | null>(null);

  if (!open) return null;
  const copy = getPwaUiCopy(language);
  const textDir = getLanguageDir(language);

  const showFeedback = (id: string, text: string) => {
    setActionFeedback({ id, text });
    onNotify?.(text, 'ok');
    window.setTimeout(() => {
      setActionFeedback((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  };

  const copyAppLink = async () => {
    const url = typeof window !== 'undefined' ? window.location.origin : '';
    try {
      if (navigator.clipboard?.writeText && url) {
        await navigator.clipboard.writeText(url);
        return true;
      }
    } catch {
      // Fallback ignored
    }
    return false;
  };

  const triggerWindowsShortcutDownload = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const content = buildWindowsShortcutContent(origin);
    const blob = new Blob([content], { type: 'application/internet-shortcut' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'SRAIN_ECHO_Studio.url';
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  const handleCardAction = async (id: 'android' | 'ios' | 'windows') => {
    if (id === 'windows') {
      if (isInstallable && onTriggerInstall) {
        const installed = await onTriggerInstall();
        if (installed) {
          showFeedback('windows', copy.installedToast);
          return;
        }
      }
      triggerWindowsShortcutDownload();
      showFeedback('windows', 'Windows launcher downloaded (SRAIN_ECHO_Studio.url)');
      return;
    }

    if (id === 'android') {
      if (isInstallable && onTriggerInstall) {
        const installed = await onTriggerInstall();
        if (installed) {
          showFeedback('android', copy.installedToast);
          return;
        }
      }
      const copied = await copyAppLink();
      showFeedback(
        'android',
        copied
          ? 'Link copied — open Chrome ⋮ → Install app'
          : 'Open Chrome ⋮ menu → Install app',
      );
      return;
    }

    const copied = await copyAppLink();
    showFeedback(
      'ios',
      copied
        ? 'Link copied — Safari Share → Add to Home Screen'
        : 'Tap Safari Share → Add to Home Screen',
    );
  };

  const cards: Array<{
    id: 'android' | 'ios' | 'windows';
    icon: typeof Smartphone;
    title: string;
    step: string;
    ctaLabel: string;
    highlight: boolean;
  }> = [
    {
      id: 'android',
      icon: Smartphone,
      title: copy.guideAndroidTitle,
      step: copy.guideAndroidStep,
      ctaLabel: isInstallable ? 'Install Now' : 'Copy Link',
      highlight: platform === 'android',
    },
    {
      id: 'ios',
      icon: Share2,
      title: copy.guideIosTitle,
      step: copy.guideIosStep,
      ctaLabel: 'Copy Link',
      highlight: platform === 'ios',
    },
    {
      id: 'windows',
      icon: Laptop,
      title: copy.guideWinTitle,
      step: copy.guideWinStep,
      ctaLabel: isInstallable ? 'Install PC App' : 'Download .url',
      highlight: platform === 'windows' || platform === 'desktop',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-guide-title"
      dir={textDir}
      className="fixed inset-0 z-[75] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-[#1f2227] border border-white/[0.14] shadow-2xl p-5 space-y-4 max-h-[88dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white p-1 shrink-0 shadow">
              <img
                src="/pwa-192x192.png"
                alt="SRAIN ECHO"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <h2 id="install-guide-title" className="text-base font-extrabold text-[#f4f5f7]">
                {copy.guideTitle}
              </h2>
              <p className="text-[11px] text-[#a1a7b3] leading-snug mt-0.5">
                {copy.guideSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install guide"
            className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.16] flex items-center justify-center text-[#d1d5db] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isInstalled && (
          <div className="rounded-xl bg-emerald-500/12 border border-emerald-400/35 px-3 py-2.5 text-[11px] font-medium text-emerald-200 leading-relaxed">
            {copy.alreadyInstalledNote}
          </div>
        )}

        <div className="space-y-2.5">
          {cards.map((card) => {
            const Icon = card.icon;
            const feedback = actionFeedback?.id === card.id ? actionFeedback.text : null;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => void handleCardAction(card.id)}
                className="w-full text-start rounded-xl p-3 bg-[#15181c] hover:bg-[#1c2128] active:scale-[0.99] transition-all border flex items-start gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                style={{
                  borderColor: feedback
                    ? 'rgba(52, 211, 153, 0.7)'
                    : card.highlight
                      ? `${accent}88`
                      : 'rgba(255,255,255,0.08)',
                }}
              >
                <span
                  className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center mt-0.5"
                  style={{
                    backgroundColor: feedback
                      ? 'rgba(52, 211, 153, 0.2)'
                      : card.highlight
                        ? `${accent}26`
                        : 'rgba(255,255,255,0.07)',
                    color: feedback ? '#34d399' : card.highlight ? accent : '#cbd5e1',
                  }}
                >
                  {feedback ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-[#f4f5f7] truncate">{card.title}</div>
                    <span
                      className="px-2 py-0.5 rounded-full text-[9px] font-extrabold tracking-wide shrink-0 whitespace-nowrap"
                      style={{
                        backgroundColor: feedback
                          ? 'rgba(52, 211, 153, 0.2)'
                          : `${accent}24`,
                        color: feedback ? '#34d399' : accent,
                      }}
                    >
                      {feedback ? 'Done' : card.ctaLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#a1a7b3] leading-relaxed mt-0.5">
                    {feedback || card.step}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[42px] rounded-xl text-xs font-extrabold text-[#0b131c] hover:brightness-110 transition-all"
          style={{ backgroundColor: accent }}
        >
          {copy.closeBtn}
        </button>
      </div>
    </div>
  );
};

export const OfflineBadge: React.FC<{ isOnline: boolean; language: AppLanguage }> = ({
  isOnline,
  language,
}) => {
  if (isOnline) return null;
  const copy = getPwaUiCopy(language);
  return (
    <div
      role="status"
      className="fixed top-16 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-[#181202] text-[11px] font-bold shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5" />
      <span>{copy.offlineLabel}</span>
    </div>
  );
};
