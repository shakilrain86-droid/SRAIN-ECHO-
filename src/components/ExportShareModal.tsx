import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Film,
  HardDrive,
  Loader2,
  Mail,
  MessageCircle,
  Send,
  Share2,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  AppSettings,
  ExportFormat,
  ExportMode,
  PresetItem,
  RecordingItem,
  RenderedExportResult,
  UserPermissions,
  UserTier,
} from '../types';
import {
  PRESET_GROUPS,
  getPresetById,
} from '../data/presets';
import {
  type AccessPlan,
  getMinimumPlanForPreset,
  getPlanMeta,
  isPresetUnlockedForPlan,
} from '../utils/planAccess';
import {
  buildSocialCaption,
  calculatePresetTailSeconds,
  estimateExportSizeBytes,
  formatBytes,
  formatDuration,
} from '../utils/audioExport';
import {
  renderExportResult,
  renderSocialVideoCard,
  triggerSafeDownload,
} from '../utils/audioEngine';
import { getExtraUiCopy } from '../utils/aboutCopy';
import { getTranslations } from '../utils/i18n';

interface ExportShareModalProps {
  open: boolean;
  recording: RecordingItem | null;
  initialPresetId: string;
  settings: AppSettings;
  perms: UserPermissions;
  tier: UserTier;
  activePlan?: AccessPlan;
  isAdmin: boolean;
  accent: string;
  language: AppLanguage;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
  onLockedPreset: (preset: PresetItem) => void;
  onSaveToDrive?: (result: RenderedExportResult) => Promise<void>;
  onSendViaGmail?: (result: RenderedExportResult, recipientEmail: string, caption: string) => Promise<void>;
}

export const ExportShareModal: React.FC<ExportShareModalProps> = ({
  open,
  recording,
  initialPresetId,
  settings,
  perms,
  tier,
  activePlan,
  isAdmin,
  accent,
  language,
  onClose,
  onNotify,
  onLockedPreset,
  onSaveToDrive,
  onSendViaGmail,
}) => {
  const t = getTranslations(language);
  const extra = getExtraUiCopy(language);
  const [mode, setMode] = useState<ExportMode>('effect');
  const [format, setFormat] = useState<ExportFormat>(settings.exportFormat || 'mp3');
  const [presetId, setPresetId] = useState<string>(initialPresetId || 'basic_echo');
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState('');
  const [rendered, setRendered] = useState<RenderedExportResult | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [videoBusy, setVideoBusy] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoResult, setVideoResult] = useState<{ url: string; filename: string } | null>(null);
  const [driveSaving, setDriveSaving] = useState(false);
  const [gmailOpen, setGmailOpen] = useState(false);
  const [gmailTo, setGmailTo] = useState('');
  const [gmailConfirm, setGmailConfirm] = useState(false);
  const [gmailSending, setGmailSending] = useState(false);

  const prevUrlRef = useRef<string | null>(null);
  const prevVideoUrlRef = useRef<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const pausePreviewAudio = () => {
    const el = audioRef.current;
    if (el && !el.paused) {
      try {
        el.pause();
      } catch {
        // Ignore
      }
    }
  };

  const resolvedPlan: AccessPlan = activePlan ?? (isAdmin ? 'lifetime' : tier === 'pro' ? '1m' : tier);

  useEffect(() => {
    if (!open) return;
    const initial = getPresetById(initialPresetId);
    const unlocked = isPresetUnlockedForPlan(initial, resolvedPlan, isAdmin);
    const safePreset = unlocked && initial.id !== 'original' ? initial.id : 'basic_echo';
    setPresetId(safePreset);
    setMode('effect');
    setFormat(settings.exportFormat || 'mp3');
    setVideoResult(null);
    setVideoProgress(0);
  }, [open, initialPresetId, recording?.id, settings.exportFormat, resolvedPlan, isAdmin]);

  useEffect(() => {
    if (!open || !recording) return;
    let cancelled = false;
    const activePreset =
      mode === 'original' ? getPresetById('original') : getPresetById(presetId);

    const run = async () => {
      setRendering(true);
      setRenderError('');
      try {
        const res = await renderExportResult(
          recording,
          activePreset,
          settings,
          perms,
          format,
          mode,
        );
        if (cancelled) {
          URL.revokeObjectURL(res.url);
          return;
        }
        if (prevUrlRef.current && prevUrlRef.current !== res.url) {
          URL.revokeObjectURL(prevUrlRef.current);
        }
        prevUrlRef.current = res.url;
        setRendered(res);
      } catch (err) {
        if (!cancelled) {
          setRendered(null);
          setRenderError(err instanceof Error ? err.message : 'Could not render audio preview.');
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [open, recording, mode, format, presetId, settings, perms]);

  useEffect(() => {
    if (!open) {
      pausePreviewAudio();
      return;
    }
    pausePreviewAudio();
  }, [open, mode, format, presetId, recording?.id]);

  useEffect(() => {
    return () => {
      pausePreviewAudio();
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      if (prevVideoUrlRef.current) URL.revokeObjectURL(prevVideoUrlRef.current);
    };
  }, []);

  if (!open || !recording) return null;

  const activePreset =
    mode === 'original' ? getPresetById('original') : getPresetById(presetId);
  const tailSec = calculatePresetTailSeconds(activePreset, {
    mode,
    echoEnabled: perms.echoAllowed && settings.echoEnabled,
    reverbEnabled: perms.echoAllowed && settings.reverb,
    customDelay:
      activePreset.id === 'studio_vocal' || activePreset.id === settings.selectedPresetId
        ? settings.echoDelay
        : activePreset.delay,
  });
  const estimatedBytes = rendered
    ? rendered.sizeBytes
    : estimateExportSizeBytes(recording.duration, format, tailSec);
  const caption = buildSocialCaption(
    recording.name,
    activePreset.name,
    rendered?.durationSec ?? recording.duration + tailSec,
  );

  const handleDownload = () => {
    if (!rendered) return;
    triggerSafeDownload(rendered.blob, rendered.filename);
    onNotify(`${t.toastDownloaded} ${rendered.filename}`, 'ok');
  };

  const handleNativeShare = async () => {
    if (!rendered) return;
    const file = new File([rendered.blob], rendered.filename, {
      type: rendered.mimeType,
    });
    if (
      typeof navigator !== 'undefined' &&
      navigator.share &&
      navigator.canShare?.({ files: [file] })
    ) {
      try {
        await navigator.share({
          files: [file],
          title: rendered.filename,
          text: caption,
        });
        onNotify(t.toastShared, 'ok');
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    handleDownload();
    try {
      await navigator.clipboard?.writeText(caption);
    } catch {
      // Ignore
    }
    onNotify(t.toastShareFallback, 'warn');
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard?.writeText(caption);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = caption;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopiedCaption(true);
    onNotify(t.toastCaptionCopied, 'ok');
    window.setTimeout(() => setCopiedCaption(false), 1800);
  };

  const handleCreateVideoCard = async () => {
    if (!rendered || videoBusy) return;
    setVideoBusy(true);
    setVideoProgress(0);
    try {
      const video = await renderSocialVideoCard(
        rendered.blob,
        recording.name,
        activePreset.name,
        accent,
        setVideoProgress,
      );
      if (prevVideoUrlRef.current) URL.revokeObjectURL(prevVideoUrlRef.current);
      const url = URL.createObjectURL(video.blob);
      prevVideoUrlRef.current = url;
      setVideoResult({ url, filename: video.filename });
      triggerSafeDownload(video.blob, video.filename);
      onNotify(`${t.toastVideoSaved} ${video.filename}`, 'ok');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Video export unavailable in this browser.',
        'err',
      );
    } finally {
      setVideoBusy(false);
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(caption)}`;
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(caption)}`;
  const mailUrl = `mailto:?subject=${encodeURIComponent(`SRAIN ECHO: ${rendered?.filename ?? recording.name}`)}&body=${encodeURIComponent(`${caption}\n\nAttach downloaded file: ${rendered?.filename ?? ''}`)}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-[#202327] border border-white/[0.12] p-5 sm:p-6 space-y-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="export-modal-title" className="text-lg font-bold text-[#f4f5f7]">
              {t.exportModalTitle}
            </h2>
            <p className="text-xs text-[#a1a7b3] truncate mt-0.5" dir="ltr">
              {recording.name} · {formatDuration(recording.duration)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 min-h-[40px] min-w-[40px] rounded-lg hover:bg-white/[0.08] text-[#a1a7b3] hover:text-[#f4f5f7] flex items-center justify-center shrink-0"
            aria-label="Close export studio"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Original vs Echo Segmented Control */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#17191c]">
          <button
            type="button"
            onClick={() => setMode('original')}
            className={`min-h-[42px] rounded-lg text-xs font-bold transition-colors ${
              mode === 'original'
                ? 'bg-[#2e3339] text-[#f4f5f7]'
                : 'text-[#a1a7b3] hover:text-[#f4f5f7]'
            }`}
          >
            {t.originalClean}
          </button>
          <button
            type="button"
            onClick={() => setMode('effect')}
            className={`min-h-[42px] rounded-lg text-xs font-bold transition-colors ${
              mode === 'effect'
                ? 'text-[#101316]'
                : 'text-[#a1a7b3] hover:text-[#f4f5f7]'
            }`}
            style={mode === 'effect' ? { backgroundColor: accent } : undefined}
          >
            {t.echoWithEffect}
          </button>
        </div>

        {mode === 'effect' && !perms.echoAllowed && (
          <div className="rounded-xl bg-amber-500/12 border border-amber-400/35 px-3 py-2 text-[11px] font-medium text-amber-200 leading-relaxed">
            {extra.echoDisabledByAdmin}
          </div>
        )}

        {/* Preset + Format Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="export-preset" className="block text-xs text-[#a1a7b3] mb-1.5">
              {t.effectPresetLabel}
            </label>
            <select
              id="export-preset"
              value={mode === 'original' ? 'original' : presetId}
              disabled={mode === 'original'}
              onChange={(e) => {
                const chosen = getPresetById(e.target.value);
                if (!isPresetUnlockedForPlan(chosen, resolvedPlan, isAdmin)) {
                  onLockedPreset(chosen);
                  return;
                }
                if (chosen.id === 'original') {
                  setMode('original');
                } else {
                  setMode('effect');
                  setPresetId(chosen.id);
                }
              }}
              className="w-full min-h-[42px] rounded-xl bg-[#17191c] border border-white/[0.12] px-3 text-xs font-medium text-[#f4f5f7] disabled:opacity-50"
            >
              {PRESET_GROUPS.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.items.map((item) => {
                    const full: PresetItem = { ...item, group: group.label };
                    const unlocked = isPresetUnlockedForPlan(full, resolvedPlan, isAdmin);
                    const minBadge = getPlanMeta(getMinimumPlanForPreset(full.id)).shortBadge;
                    return (
                      <option key={item.id} value={item.id}>
                        {unlocked ? item.name : `${item.name} (${minBadge})`}
                      </option>
                    );
                  })}
                </optgroup>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="export-format" className="block text-xs text-[#a1a7b3] mb-1.5">
              {t.fileFormatLabel}
            </label>
            <select
              id="export-format"
              value={format}
              onChange={(e) => setFormat(e.target.value as ExportFormat)}
              className="w-full min-h-[42px] rounded-xl bg-[#17191c] border border-white/[0.12] px-3 text-xs font-medium text-[#f4f5f7]"
            >
              <option value="mp3">{t.mp3Option}</option>
              <option value="wav">{t.wavOption}</option>
            </select>
          </div>
        </div>

        {/* Inline Rendered Audio Player */}
        <div className="rounded-2xl bg-[#17191c] p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#f4f5f7]">{t.previewBeforeDownload}</span>
            <span className="text-[#a1a7b3] font-mono-tabular" dir="ltr">
              {formatDuration(rendered?.durationSec ?? recording.duration + tailSec)} ·{' '}
              {formatBytes(estimatedBytes)}
            </span>
          </div>

          {rendering ? (
            <div className="py-4 flex items-center justify-center gap-2 text-xs text-[#a1a7b3]">
              <Loader2 className="w-4 h-4 animate-spin" style={{ color: accent }} />
              <span>{t.renderingAudio}</span>
            </div>
          ) : renderError ? (
            <div className="py-2 text-xs text-red-300">{renderError}</div>
          ) : rendered ? (
            <audio
              ref={audioRef}
              key={rendered.url}
              controls
              autoPlay={false}
              preload="metadata"
              src={rendered.url}
              className="w-full h-10 rounded-lg [color-scheme:dark]"
            />
          ) : null}

          {mode === 'effect' && tailSec > 0 && (
            <p className="text-[11px] text-[#a1a7b3]">
              {t.echoTailAdded} (+{tailSec.toFixed(1)}s)
            </p>
          )}
        </div>

        {/* Primary Download Actions */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!rendered || rendering}
            className="w-full min-h-[48px] rounded-xl text-sm font-bold text-[#101316] inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.99] disabled:opacity-50"
            style={{ backgroundColor: accent }}
          >
            <Download className="w-4 h-4" />
            <span>
              {t.downloadBtn} ({format.toUpperCase()})
            </span>
          </button>

          {rendered && (
            <div className="flex items-center justify-between text-xs text-[#a1a7b3] px-1">
              <span className="truncate pr-2 font-mono-tabular" dir="ltr">{rendered.filename}</span>
              <a
                href={rendered.url}
                download={rendered.filename}
                className="inline-flex items-center gap-1 font-semibold hover:underline whitespace-nowrap shrink-0"
                style={{ color: accent }}
              >
                <span>{t.directLink}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>

        {/* Social Media Share Hub */}
        <div className="pt-4 border-t border-white/[0.08] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#f4f5f7]">{t.shareToSocial}</h3>
            <button
              type="button"
              onClick={handleCopyCaption}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#a1a7b3] hover:text-[#f4f5f7]"
            >
              {copiedCaption ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCaption ? t.copied : t.copyCaption}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleNativeShare}
            disabled={!rendered || rendering}
            className="w-full min-h-[44px] rounded-xl bg-white/[0.09] hover:bg-white/[0.15] text-xs font-bold text-[#f4f5f7] inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Share2 className="w-4 h-4" />
            <span>{t.sharePhoneMenu}</span>
          </button>

          <div className="grid grid-cols-3 gap-2" dir="ltr">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] rounded-xl bg-emerald-600/25 hover:bg-emerald-600/35 text-emerald-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Telegram</span>
            </a>
            <a
              href={mailUrl}
              className="min-h-[42px] rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-[#f4f5f7] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Gmail</span>
            </a>
          </div>

          {(onSaveToDrive || onSendViaGmail) && (
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {onSaveToDrive && (
                  <button
                    type="button"
                    disabled={!rendered || rendering || driveSaving}
                    onClick={async () => {
                      if (!rendered) return;
                      setDriveSaving(true);
                      try {
                        await onSaveToDrive(rendered);
                      } finally {
                        setDriveSaving(false);
                      }
                    }}
                    className="min-h-[42px] rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/35 text-sky-100 text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {driveSaving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <HardDrive className="w-3.5 h-3.5" />
                    )}
                    <span>{driveSaving ? 'Saving...' : 'Save to Google Drive'}</span>
                  </button>
                )}
                {onSendViaGmail && (
                  <button
                    type="button"
                    disabled={!rendered || rendering || gmailSending}
                    onClick={() => setGmailOpen((v) => !v)}
                    className="min-h-[42px] rounded-xl bg-white/[0.1] hover:bg-white/[0.16] border border-white/[0.15] text-[#f4f5f7] text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Send via Gmail</span>
                  </button>
                )}
              </div>

              {gmailOpen && onSendViaGmail && (
                <div className="rounded-xl bg-[#16181c] border border-white/[0.1] p-3 space-y-2">
                  <input
                    type="email"
                    dir="ltr"
                    value={gmailTo}
                    onChange={(e) => setGmailTo(e.target.value)}
                    placeholder="Recipient Gmail address"
                    className="w-full min-h-[38px] rounded-lg bg-[#202327] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
                  />
                  {!gmailConfirm ? (
                    <button
                      type="button"
                      disabled={!gmailTo.trim().includes('@') || !rendered}
                      onClick={() => setGmailConfirm(true)}
                      className="w-full min-h-[38px] rounded-lg text-xs font-extrabold text-[#101316] disabled:opacity-50"
                      style={{ backgroundColor: accent }}
                    >
                      Review &amp; Send Attachment
                    </button>
                  ) : (
                    <div className="space-y-2 rounded-lg bg-[#202327] p-2.5 border border-amber-400/35">
                      <p className="text-[11px] text-amber-100">
                        Send <strong>{rendered?.filename}</strong> via Gmail to{' '}
                        <strong>{gmailTo.trim()}</strong>?
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setGmailConfirm(false)}
                          className="min-h-[34px] rounded-lg bg-white/[0.1] text-[11px] font-bold text-[#f4f5f7]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={gmailSending}
                          onClick={async () => {
                            if (!rendered) return;
                            setGmailSending(true);
                            setGmailConfirm(false);
                            try {
                              await onSendViaGmail(rendered, gmailTo.trim(), caption);
                              setGmailOpen(false);
                              setGmailTo('');
                            } finally {
                              setGmailSending(false);
                            }
                          }}
                          className="min-h-[34px] rounded-lg text-[11px] font-extrabold text-[#101316] disabled:opacity-50"
                          style={{ backgroundColor: accent }}
                        >
                          {gmailSending ? 'Sending...' : 'Confirm & Send'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="rounded-2xl bg-[#282c31] p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#f4f5f7]">{t.socialVideoTitle}</div>
                <div className="text-[11px] text-[#a1a7b3] mt-0.5">{t.socialVideoDesc}</div>
              </div>
              <button
                type="button"
                onClick={handleCreateVideoCard}
                disabled={!rendered || rendering || videoBusy}
                className="px-3 py-2 min-h-[40px] rounded-lg bg-white/[0.1] hover:bg-white/[0.18] disabled:opacity-50 text-xs font-semibold text-[#f4f5f7] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {videoBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Film className="w-3.5 h-3.5" />
                )}
                <span>{videoBusy ? `${videoProgress}%` : t.createVideoBtn}</span>
              </button>
            </div>
            {videoResult && (
              <a
                href={videoResult.url}
                download={videoResult.filename}
                className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                style={{ color: accent }}
              >
                <Download className="w-3.5 h-3.5" />
                <span dir="ltr">{videoResult.filename}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
