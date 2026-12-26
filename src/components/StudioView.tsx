import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Download,
  RotateCcw,
  Sparkles,
  Square,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  AppSettings,
  IconStyle,
} from '../types';
import { CREATOR_INFO } from '../data/presets';
import { formatDuration } from '../utils/audioExport';
import { getLanguageDir, getTranslations } from '../utils/i18n';
import { getPwaUiCopy } from '../utils/pwaHelpers';
import type { LiveVisualizerFrame } from '../utils/visualizerMath';
import { StudioVisualizer } from './StudioVisualizer';

interface StudioViewProps {
  language: AppLanguage;
  settings: AppSettings;
  accent: string;
  iconStyle: IconStyle;
  showDeveloperCredit: boolean;
  isRecording: boolean;
  isPaused?: boolean;
  isPlaying: boolean;
  elapsedSec: number;
  getAudioFrame: () => LiveVisualizerFrame | null;
  statusMessage: string;
  micError: string;
  hasUnsavedTake: boolean;
  takeSaved: boolean;
  onStartRecord: () => void;
  onStopRecord: () => void;
  onStopAll: () => void;
  onStarTake: () => void;
  onReplayTake: () => void;
  onOpenAbout: () => void;
  showInstallDock?: boolean;
  onInstallApp?: () => void;
  onDismissInstallDock?: () => void;
}

const TICKER_WORDS = ['STUDIO', 'PRO', 'INFO', 'DEV'];

/**
 * Custom classic ECHO red-and-white wavy-striped capsule studio microphone SVG.
 */
const ClassicStripeMicIcon: React.FC<{ isRecording: boolean }> = ({ isRecording }) => (
  <svg
    viewBox="0 0 80 86"
    className="w-[70px] h-[70px] sm:w-[82px] sm:h-[82px]"
    aria-hidden="true"
  >
    <defs>
      <clipPath id="srainMicCapsuleClip">
        <rect x="23" y="8" width="34" height="46" rx="17" ry="17" />
      </clipPath>
    </defs>

    <rect
      x="22"
      y="7"
      width="36"
      height="48"
      rx="18"
      ry="18"
      fill={isRecording ? '#b91c1c' : '#dc4c3f'}
      stroke="#ffffff"
      strokeWidth="3.5"
    />

    <g
      clipPath="url(#srainMicCapsuleClip)"
      fill="none"
      stroke="#ffffff"
      strokeWidth="2.8"
      strokeLinecap="round"
    >
      <path d="M18 18 Q 28 12, 40 18 T 62 18" />
      <path d="M18 28 Q 28 22, 40 28 T 62 28" />
      <path d="M18 38 Q 28 32, 40 38 T 62 38" />
      <path d="M18 48 Q 28 42, 40 48 T 62 48" />
    </g>

    <path
      d="M15 39 C 15 56, 25 65, 40 65 C 55 65, 65 56, 65 39"
      fill="none"
      stroke="#ffffff"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <line x1="40" y1="65" x2="40" y2="79" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
    <line x1="27" y1="79" x2="53" y2="79" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
  </svg>
);

/**
 * Unique bespoke geometric monogram badge for the hidden corner developer trigger.
 */
const UniqueDevEmblem: React.FC<{ accent: string }> = ({ accent }) => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 relative z-10" aria-hidden="true">
    <path
      d="M12 2.5 L20.5 7.2 V16.8 L12 21.5 L3.5 16.8 V7.2 Z"
      fill="#161a1e"
      stroke={accent}
      strokeWidth="1.6"
    />
    <path
      d="M12 6.8 L13.4 10.6 L17.2 12 L13.4 13.4 L12 17.2 L10.6 13.4 L6.8 12 L10.6 10.6 Z"
      fill="#facc15"
    />
  </svg>
);

export const StudioView: React.FC<StudioViewProps> = ({
  language,
  settings,
  accent,
  iconStyle,
  showDeveloperCredit,
  isRecording,
  isPaused = false,
  isPlaying,
  elapsedSec,
  getAudioFrame,
  statusMessage,
  micError,
  hasUnsavedTake,
  takeSaved,
  onStartRecord,
  onStopRecord,
  onStopAll,
  onStarTake,
  onReplayTake,
  onOpenAbout,
  showInstallDock = false,
  onInstallApp,
  onDismissInstallDock,
}) => {
  const [devPopupOpen, setDevPopupOpen] = useState(false);
  const [tickerIdx, setTickerIdx] = useState(0);
  const [installWordIdx, setInstallWordIdx] = useState(0);
  const t = getTranslations(language);
  const pwaCopy = getPwaUiCopy(language);
  const isHold = settings.recordMode === 'hold';
  const btnShapeClass = iconStyle === 'pill' ? 'rounded-[32px]' : 'rounded-full';
  const btnRingClass =
    iconStyle === 'studio'
      ? 'ring-2 ring-white/25 ring-offset-4 ring-offset-transparent'
      : '';

  useEffect(() => {
    const id = window.setInterval(() => {
      setTickerIdx((prev) => (prev + 1) % TICKER_WORDS.length);
    }, 2600);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!showInstallDock) return;
    const id = window.setInterval(() => {
      setInstallWordIdx((prev) => (prev + 1) % pwaCopy.installTickerWords.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, [showInstallDock, pwaCopy.installTickerWords.length]);

  const upperStatus =
    language === 'ur' || language === 'ar' ? statusMessage : statusMessage.toUpperCase();

  return (
    <div className="min-h-[calc(100dvh-64px)] w-full flex flex-col items-center justify-between px-3.5 sm:px-4 pt-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] select-none relative overflow-x-clip">
      {/* Pure Full-Page Classic 4-Button Studio Deck */}
      <section className="flex-1 w-full max-w-md flex flex-col items-center justify-center py-1" dir="ltr">
        {/* Timer & Status */}
        <div
          className={`font-timer-clean text-[52px] min-[380px]:text-[58px] leading-none sm:text-[74px] font-extrabold tracking-[0.04em] transition-colors ${
            isPaused ? 'text-amber-300' : 'text-[#f4f5f7]'
          }`}
          aria-live="polite"
        >
          {formatDuration(elapsedSec)}
        </div>

        <div
          dir={getLanguageDir(language)}
          className={`mt-2.5 w-full max-w-sm text-[11px] sm:text-xs font-semibold tracking-[0.12em] text-center leading-relaxed px-2 ${
            isPaused ? 'text-amber-300' : 'text-[#b4bac4]'
          }`}
        >
          {upperStatus}
        </div>

        {/* Live Stereo Peak Meters & Frequency Spectrum Bars */}
        <StudioVisualizer
          accent={accent}
          isRecording={isRecording && !isPaused}
          isPlaying={isPlaying}
          getAudioFrame={getAudioFrame}
        />

        {/* Mic Error Banner (only when hardware mic fails) */}
        {micError && (
          <div className="mt-3 w-full max-w-sm rounded-2xl bg-red-950/80 border border-red-500/40 px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-red-100">
            <span className="truncate">{micError}</span>
            <button
              type="button"
              onClick={onStartRecord}
              className="px-3 py-1 rounded-lg bg-red-500 hover:bg-red-400 text-white font-semibold shrink-0"
            >
              {t.retry}
            </button>
          </div>
        )}

        {/* Classic 3-Button Row: STOP | STAR | REPLAY */}
        <div className="mt-4 min-[380px]:mt-5 sm:mt-8 grid grid-cols-3 gap-3 min-[380px]:gap-3.5 sm:gap-7 w-full max-w-[330px] min-[380px]:max-w-[344px] sm:max-w-[404px] place-items-center">
          <button
            type="button"
            onClick={onStopAll}
            disabled={!isRecording && !isPlaying}
            className={`w-[88px] h-[88px] min-[380px]:w-[96px] min-[380px]:h-[96px] sm:w-[114px] sm:h-[114px] flex flex-col items-center justify-center gap-1.5 font-extrabold tracking-[0.08em] text-[11px] min-[380px]:text-xs transition-all active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 ${btnShapeClass} ${
              isRecording || isPlaying
                ? 'text-[#141719] shadow-xl'
                : 'text-[#8ba0a4] bg-[#365154]/80 cursor-not-allowed'
            }`}
            style={isRecording || isPlaying ? { backgroundColor: accent } : undefined}
            aria-label="Stop recording or playback"
          >
            <Square className="w-6 h-6 min-[380px]:w-7 min-[380px]:h-7 stroke-[2.2]" />
            <span>{t.stop}</span>
          </button>

          <button
            type="button"
            onClick={onStarTake}
            disabled={!hasUnsavedTake}
            className={`w-[88px] h-[88px] min-[380px]:w-[96px] min-[380px]:h-[96px] sm:w-[114px] sm:h-[114px] flex flex-col items-center justify-center gap-1.5 font-extrabold tracking-[0.08em] text-[11px] min-[380px]:text-xs transition-all active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 ${btnShapeClass} ${
              hasUnsavedTake
                ? 'shadow-xl text-white'
                : 'text-[#8ba0a4] bg-[#365154]/80 cursor-not-allowed'
            }`}
            style={hasUnsavedTake ? { backgroundColor: accent } : undefined}
            aria-label={takeSaved ? 'Recording saved' : 'Star and save recording'}
          >
            <Star
              className="w-6 h-6 min-[380px]:w-7 min-[380px]:h-7 stroke-[2.2]"
              fill={takeSaved ? '#facc15' : 'none'}
              stroke={takeSaved ? '#facc15' : 'currentColor'}
            />
            <span style={{ color: takeSaved ? '#facc15' : undefined }}>
              {takeSaved ? t.saved : t.star}
            </span>
          </button>

          <button
            type="button"
            onClick={onReplayTake}
            disabled={!hasUnsavedTake}
            className={`w-[88px] h-[88px] min-[380px]:w-[96px] min-[380px]:h-[96px] sm:w-[114px] sm:h-[114px] flex flex-col items-center justify-center gap-1.5 font-extrabold tracking-[0.08em] text-[11px] min-[380px]:text-xs transition-all active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 ${btnShapeClass} ${
              hasUnsavedTake
                ? 'shadow-xl text-white'
                : 'text-[#8ba0a4] bg-[#365154]/80 cursor-not-allowed'
            }`}
            style={hasUnsavedTake ? { backgroundColor: accent } : undefined}
            aria-label="Replay current take"
          >
            <RotateCcw className="w-6 h-6 min-[380px]:w-7 min-[380px]:h-7 stroke-[2.2]" />
            <span>{t.replay}</span>
          </button>
        </div>

        {/* Iconic Large Bottom Circular RECORD Button */}
        <button
          type="button"
          onClick={isHold ? undefined : () => (isRecording ? onStopRecord() : onStartRecord())}
          onPointerDown={
            isHold
              ? (e) => {
                  e.preventDefault();
                  if (!isRecording) onStartRecord();
                }
              : undefined
          }
          onPointerUp={
            isHold
              ? () => {
                  if (isRecording) onStopRecord();
                }
              : undefined
          }
          onPointerLeave={
            isHold
              ? () => {
                  if (isRecording) onStopRecord();
                }
              : undefined
          }
          onPointerCancel={
            isHold
              ? () => {
                  if (isRecording) onStopRecord();
                }
              : undefined
          }
          className={`mt-4 min-[380px]:mt-5 sm:mt-8 w-[134px] h-[134px] min-[380px]:w-[144px] min-[380px]:h-[144px] sm:w-[172px] sm:h-[172px] flex flex-col items-center justify-center gap-1.5 transition-transform active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/35 ${btnShapeClass} ${btnRingClass} ${
            isRecording && !isPaused ? 'record-pulse' : 'shadow-2xl'
          }`}
          style={{
            backgroundColor: isRecording ? (isPaused ? '#f59e0b' : '#ef4444') : accent,
          }}
          aria-label={isRecording ? 'Stop recording' : 'Start recording'}
        >
          <ClassicStripeMicIcon isRecording={isRecording && !isPaused} />
          <span className="text-xs sm:text-[13px] font-extrabold tracking-[0.12em] text-[#111618] uppercase">
            {isRecording ? t.stopRec : isHold ? t.hold : t.record}
          </span>
        </button>
      </section>

      {/* Bottom-LEFT unique glowing emblem + left-to-right sliding Install App dock */}
      <footer className="w-full max-w-6xl flex items-center justify-start pt-2" dir="ltr">
        <div className="relative flex items-center max-w-full min-w-0">
          {showDeveloperCredit ? (
            <button
              type="button"
              onClick={onOpenAbout}
              className="relative z-20 inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-[#181b1f]/95 border border-white/[0.14] hover:border-white/[0.25] transition-all shadow-lg shrink-0"
              aria-label={`Open Developer profile — ${CREATOR_INFO.name}`}
            >
              <span className="relative srain-emblem-ring w-7 h-7 rounded-full flex items-center justify-center shrink-0">
                <span className="w-full h-full rounded-full bg-[#161a1e] flex items-center justify-center relative z-10">
                  <UniqueDevEmblem accent={accent} />
                </span>
              </span>
              {!showInstallDock && (
                <span className="text-[11px] font-semibold text-[#e5e7eb] whitespace-nowrap">
                  Developer: {CREATOR_INFO.name}
                </span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setDevPopupOpen(true)}
              className={`group relative z-20 inline-flex items-center gap-2 pl-1 py-1 rounded-full bg-[#181b1f]/92 hover:bg-[#1e2228] border border-white/[0.14] backdrop-blur-md shadow-lg transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30 shrink-0 ${
                showInstallDock ? 'pr-1' : 'pr-2.5'
              }`}
              aria-label="Open developer badge popup"
            >
              <span className="relative srain-emblem-ring w-7 h-7 rounded-full flex items-center justify-center shrink-0">
                <span className="w-full h-full rounded-full bg-[#14171a] flex items-center justify-center relative z-10">
                  <UniqueDevEmblem accent={accent} />
                </span>
              </span>
              {!showInstallDock && (
                <span
                  key={tickerIdx}
                  className="srain-ticker-word text-[10px] font-extrabold tracking-[0.14em] w-[42px] text-left"
                  style={{ color: accent }}
                >
                  {TICKER_WORDS[tickerIdx]}
                </span>
              )}
            </button>
          )}

          {/* Sliding Arrow-Connected Install Bar emerging Left -> Right directly out of the Developer Emblem */}
          {onInstallApp && (
            <div
              id="install-slide-dock"
              role="region"
              aria-label={pwaCopy.popupTitle}
              aria-hidden={!showInstallDock}
              className={`relative z-10 flex items-center overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                showInstallDock
                  ? 'max-w-[calc(100vw-60px)] sm:max-w-[430px] opacity-100 -ml-2 pl-3 pr-1.5 py-1 pointer-events-auto border border-white/[0.18] rounded-r-full srain-install-dock-glow shadow-[0_12px_30px_rgba(0,0,0,0.52)]'
                  : 'max-w-0 opacity-0 -ml-4 pl-0 pr-0 py-1 pointer-events-none border border-transparent rounded-r-full'
              }`}
            >
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 whitespace-nowrap">
                <span
                  aria-hidden="true"
                  className="inline-flex items-center justify-center w-5 h-5 rounded-full shrink-0 srain-arrow-glide"
                  style={{ color: accent }}
                >
                  <ArrowRight className="w-3.5 h-3.5 stroke-[2.8]" />
                </span>

                <span className="w-6 h-6 rounded-md bg-white p-0.5 shrink-0 shadow flex items-center justify-center overflow-hidden">
                  <img
                    src="/pwa-192x192.png"
                    alt="SRAIN ECHO"
                    className="w-full h-full object-contain"
                  />
                </span>

                <span
                  key={installWordIdx}
                  className="text-[11px] sm:text-xs font-extrabold text-[#f4f5f7] min-w-[54px] max-w-[92px] truncate srain-ai-word-pop"
                >
                  {pwaCopy.installTickerWords[installWordIdx % pwaCopy.installTickerWords.length]}
                </span>

                <button
                  type="button"
                  tabIndex={showInstallDock ? 0 : -1}
                  onClick={onInstallApp}
                  className="px-2.5 sm:px-3 min-h-[28px] rounded-full text-[11px] font-extrabold text-[#07191c] inline-flex items-center gap-1 shrink-0 hover:brightness-110 active:scale-95 transition-all shadow"
                  style={{ backgroundColor: accent }}
                >
                  <Download className="w-3 h-3 shrink-0" />
                  <span>{pwaCopy.installBtn}</span>
                </button>

                <button
                  type="button"
                  tabIndex={showInstallDock ? 0 : -1}
                  onClick={onDismissInstallDock}
                  aria-label={pwaCopy.skip}
                  className="px-2 min-h-[28px] rounded-full bg-white/[0.1] hover:bg-white/[0.2] text-[10px] font-bold text-[#e2e8f0] inline-flex items-center gap-0.5 shrink-0 active:scale-95 transition-all"
                >
                  <span>{pwaCopy.skip}</span>
                  <X className="w-3 h-3 shrink-0" />
                </button>
              </div>
            </div>
          )}
        </div>
      </footer>

      {/* Sleek Developer Identity Popup — tap name to open full details */}
      {devPopupOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dev-popup-title"
          onClick={() => setDevPopupOpen(false)}
        >
          <div
            className="w-full max-w-xs rounded-3xl bg-[#1d2024] border border-white/[0.14] p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#facc15]" />
                <span id="dev-popup-title" className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#a1a7b3]">
                  Creator Badge
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDevPopupOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/[0.1] text-[#9ca3af] hover:text-white"
                aria-label="Close developer popup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setDevPopupOpen(false);
                onOpenAbout();
              }}
              className="w-full rounded-2xl bg-[#14171a] hover:bg-[#191d22] border border-white/[0.1] p-4 flex items-center justify-between gap-3 text-left transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="relative srain-emblem-ring w-11 h-11 rounded-full flex items-center justify-center shrink-0">
                  <span className="w-full h-full rounded-full bg-[#161a1e] flex items-center justify-center relative z-10">
                    <UserCheck className="w-5 h-5" style={{ color: accent }} />
                  </span>
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.1em]" style={{ color: accent }}>
                    Developer
                  </div>
                  <div className="text-base font-extrabold text-[#f4f5f7] truncate">
                    {CREATOR_INFO.name}
                  </div>
                  <div className="text-[11px] text-[#9ca3af] mt-0.5">
                    Tap to open full details
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-[#9ca3af] group-hover:text-white shrink-0" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
