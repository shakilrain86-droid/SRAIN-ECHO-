import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  Download,
  Edit3,
  LayoutGrid,
  List,
  Loader2,
  Mail,
  MessageCircle,
  Play,
  Search,
  Share2,
  Sparkles,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  AppSettings,
  ExportFormat,
  PresetItem,
  RecordingItem,
  UserPermissions,
  UserTier,
} from '../types';
import {
  PRESET_GROUPS,
  getPresetById,
} from '../data/presets';
import { formatBytes, formatDateTime, formatDuration } from '../utils/audioExport';
import { getActivePlaybackProgress } from '../utils/audioEngine';
import {
  buildExportCacheKey,
  buildRenderCacheKey,
  getCachedRenderedBuffer,
  listCachedExportKeys,
} from '../utils/renderCache';
import { getExtraUiCopy } from '../utils/aboutCopy';
import { getTranslations } from '../utils/i18n';
import {
  type AccessPlan,
  getMinimumPlanForPreset,
  getPlanMeta,
  isPresetUnlockedForPlan,
} from '../utils/planAccess';

interface RecordingsViewProps {
  language: AppLanguage;
  recordings: RecordingItem[];
  settings: AppSettings;
  perms: UserPermissions;
  accent: string;
  tier: UserTier;
  activePlan?: AccessPlan;
  isAdmin: boolean;
  defaultPresetId: string;
  playingKey: string | null;
  downloadingKey: string | null;
  cacheVersion?: number;
  ownerKey?: string;
  cloudConnected?: boolean;
  defaultShareEmail?: string;
  onPlay: (
    rec: RecordingItem,
    preset: PresetItem,
    mode: 'original' | 'effect',
    startOffsetSec?: number,
  ) => void;
  onSeek?: (offsetSec: number) => void;
  onStop: () => void;
  onDownload: (
    rec: RecordingItem,
    preset: PresetItem,
    format: ExportFormat,
    mode: 'original' | 'effect',
  ) => Promise<boolean> | boolean | void;
  onQuickShare?: (
    rec: RecordingItem,
    preset: PresetItem,
    format: ExportFormat,
    channel: 'whatsapp' | 'gmail' | 'drive',
    recipientEmail?: string,
  ) => Promise<boolean> | boolean | void;
  onOpenExportModal: (rec: RecordingItem, presetId: string) => void;
  onRename: (rec: RecordingItem) => void;
  onDelete: (id: string) => void;
  onLoadDemo: () => void;
  onLockedPreset: (preset: PresetItem) => void;
  onImportClick?: () => void;
  uploadEnabled?: boolean;
}

export const RecordingsView: React.FC<RecordingsViewProps> = ({
  language,
  recordings,
  settings,
  perms,
  accent,
  tier,
  activePlan,
  isAdmin,
  defaultPresetId,
  playingKey,
  downloadingKey,
  cacheVersion = 0,
  ownerKey = 'guest',
  cloudConnected = false,
  defaultShareEmail = '',
  onPlay,
  onSeek,
  onStop,
  onDownload,
  onQuickShare,
  onOpenExportModal,
  onRename,
  onDelete,
  onLoadDemo,
  onLockedPreset,
  onImportClick,
  uploadEnabled = false,
}) => {
  const t = getTranslations(language);
  const extra = getExtraUiCopy(language);
  const [selectedPresets, setSelectedPresets] = useState<Record<string, string>>({});
  const [lastDoneKey, setLastDoneKey] = useState<string | null>(null);
  const [cachedExportKeys, setCachedExportKeys] = useState<Set<string>>(() => new Set());
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(recordings[0]?.id ?? null);
  const hasAutoExpandedRef = useRef(Boolean(recordings[0]?.id));
  const prevFirstIdRef = useRef<string | null>(recordings[0]?.id ?? null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [liveProgress, setLiveProgress] = useState<{ key: string; currentTime: number; duration: number } | null>(null);
  const [pendingSeekByRec, setPendingSeekByRec] = useState<Record<string, number>>({});
  const [scrubbingRecId, setScrubbingRecId] = useState<string | null>(null);
  const [quickShareRec, setQuickShareRec] = useState<{ rec: RecordingItem; preset: PresetItem } | null>(null);
  const [quickShareBusy, setQuickShareBusy] = useState<'whatsapp' | 'gmail' | 'drive' | null>(null);
  const [gmailInputOpen, setGmailInputOpen] = useState(false);
  const [gmailRecipient, setGmailRecipient] = useState(defaultShareEmail);
  const downloadFormat: ExportFormat = settings.exportFormat === 'wav' ? 'wav' : 'mp3';

  useEffect(() => {
    let active = true;
    void listCachedExportKeys(ownerKey).then((keys) => {
      if (active) setCachedExportKeys(new Set(keys));
    });
    return () => {
      active = false;
    };
  }, [recordings.length, cacheVersion, ownerKey]);

  useEffect(() => {
    setSelectedPresets({});
    setLastDoneKey(null);
    setPendingSeekByRec({});
    setSearchQuery('');
    setConfirmDeleteId(null);
    setQuickShareRec(null);
    setGmailInputOpen(false);
    setExpandedId(null);
    hasAutoExpandedRef.current = false;
    prevFirstIdRef.current = null;
    setGmailRecipient(defaultShareEmail || '');
  }, [ownerKey, defaultShareEmail]);

  useEffect(() => {
    if (!playingKey) {
      setLiveProgress(null);
      return;
    }
    let rafId = 0;
    const tick = () => {
      const progress = getActivePlaybackProgress();
      if (progress) {
        setLiveProgress({
          key: playingKey,
          currentTime: progress.currentTime,
          duration: progress.duration,
        });
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [playingKey]);

  useEffect(() => {
    if (recordings.length === 0) {
      hasAutoExpandedRef.current = false;
      prevFirstIdRef.current = null;
      setExpandedId(null);
      return;
    }
    const firstId = recordings[0].id;
    if (!hasAutoExpandedRef.current) {
      hasAutoExpandedRef.current = true;
      prevFirstIdRef.current = firstId;
      setExpandedId(firstId);
      return;
    }
    if (firstId !== prevFirstIdRef.current && firstId.startsWith('imp_')) {
      prevFirstIdRef.current = firstId;
      setExpandedId(firstId);
      return;
    }
    prevFirstIdRef.current = firstId;
    if (expandedId && !recordings.some((r) => r.id === expandedId)) {
      setExpandedId(firstId);
    }
  }, [recordings, expandedId]);

  const filteredRecordings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return recordings;
    return recordings.filter((r) => r.name.toLowerCase().includes(q));
  }, [recordings, searchQuery]);

  const resolvedPlan: AccessPlan = activePlan ?? (isAdmin ? 'lifetime' : tier === 'pro' ? '1m' : tier);

  const getRecPreset = (rec: RecordingItem): PresetItem => {
    const chosenId = selectedPresets[rec.id] || rec.presetId || defaultPresetId || 'basic_echo';
    const preset = getPresetById(chosenId);
    if (!isPresetUnlockedForPlan(preset, resolvedPlan, isAdmin)) {
      return getPresetById('basic_echo');
    }
    return preset;
  };

  const handleDownloadClick = async (
    rec: RecordingItem,
    preset: PresetItem,
    format: ExportFormat,
    mode: 'original' | 'effect',
  ) => {
    const key = `${rec.id}_${mode}_${format}`;
    const result = await onDownload(rec, preset, format, mode);
    if (result === false) return;
    setLastDoneKey(key);
    window.setTimeout(() => {
      setLastDoneKey((prev) => (prev === key ? null : prev));
    }, 2200);
  };

  const openQuickShare = (rec: RecordingItem, preset: PresetItem) => {
    setGmailInputOpen(false);
    setQuickShareBusy(null);
    setQuickShareRec({ rec, preset });
  };

  const handleQuickShareChannel = async (
    channel: 'whatsapp' | 'gmail' | 'drive',
    recipientEmail?: string,
  ) => {
    if (!quickShareRec) return;
    if (!onQuickShare) {
      const target = quickShareRec;
      setQuickShareRec(null);
      onOpenExportModal(target.rec, target.preset.id);
      return;
    }
    setQuickShareBusy(channel);
    try {
      const ok = await onQuickShare(
        quickShareRec.rec,
        quickShareRec.preset,
        downloadFormat,
        channel,
        recipientEmail,
      );
      if (ok !== false && channel !== 'gmail') {
        setQuickShareRec(null);
      } else if (ok !== false && channel === 'gmail') {
        setGmailInputOpen(false);
        setQuickShareRec(null);
      }
    } finally {
      setQuickShareBusy(null);
    }
  };

  const getPlaybackNumbers = (rec: RecordingItem) => {
    const origKey = `${rec.id}_original`;
    const fxKey = `${rec.id}_effect`;
    const isPlayingOrig = playingKey === origKey;
    const isPlayingFx = playingKey === fxKey;
    const isPlayingThis = isPlayingOrig || isPlayingFx;
    const activeDuration =
      isPlayingThis && liveProgress && liveProgress.key === playingKey && liveProgress.duration > 0
        ? liveProgress.duration
        : Math.max(0.5, rec.duration || 0.5);
    const pendingSec = Math.min(activeDuration, Math.max(0, pendingSeekByRec[rec.id] ?? 0));
    const currentSec =
      scrubbingRecId === rec.id
        ? pendingSec
        : isPlayingThis && liveProgress && liveProgress.key === playingKey
          ? Math.min(activeDuration, liveProgress.currentTime)
          : pendingSec;
    const progressRatio = activeDuration > 0 ? Math.min(1, Math.max(0, currentSec / activeDuration)) : 0;
    return {
      origKey,
      fxKey,
      isPlayingOrig,
      isPlayingFx,
      isPlayingThis,
      activeDuration,
      currentSec,
      progressRatio,
      pendingSec,
    };
  };

  const handleSeekInput = (rec: RecordingItem, targetSec: number, isPlayingThis: boolean) => {
    const safeSec = Math.max(0, targetSec);
    setPendingSeekByRec((prev) => ({ ...prev, [rec.id]: safeSec }));
    if (isPlayingThis && onSeek) {
      onSeek(safeSec);
      setLiveProgress((prev) =>
        prev && prev.key.startsWith(`${rec.id}_`)
          ? { ...prev, currentTime: safeSec }
          : prev,
      );
    }
  };

  const handleWaveformPointer = (
    e: React.PointerEvent<HTMLDivElement>,
    rec: RecordingItem,
    activeDuration: number,
    isPlayingThis: boolean,
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    handleSeekInput(rec, pct * activeDuration, isPlayingThis);
  };

  const renderCardBody = (rec: RecordingItem) => {
    const preset = getRecPreset(rec);
    const effectPreset = preset.id === 'original' ? getPresetById('basic_echo') : preset;
    const {
      origKey,
      fxKey,
      isPlayingOrig,
      isPlayingFx,
      isPlayingThis,
      activeDuration,
      currentSec,
      progressRatio,
      pendingSec,
    } = getPlaybackNumbers(rec);
    const peaks = rec.waveform && rec.waveform.length > 0 ? rec.waveform : [];
    const barList = peaks.slice(0, 48);
    const activeBarCount = barList.length;
    const playedBarIdx = progressRatio * activeBarCount;

    const origRenderKey = buildRenderCacheKey(rec, 'original', 'original', settings, perms, ownerKey);
    const fxRenderKey = buildRenderCacheKey(rec, effectPreset.id, 'effect', settings, perms, ownerKey);
    const isOrigExportReady =
      cachedExportKeys.has(buildExportCacheKey(origRenderKey, downloadFormat)) ||
      cachedExportKeys.has(buildExportCacheKey(origRenderKey, downloadFormat === 'mp3' ? 'wav' : 'mp3'));
    const isFxExportReady =
      cachedExportKeys.has(buildExportCacheKey(fxRenderKey, downloadFormat)) ||
      cachedExportKeys.has(buildExportCacheKey(fxRenderKey, downloadFormat === 'mp3' ? 'wav' : 'mp3'));
    const isOrigReady = isOrigExportReady || Boolean(getCachedRenderedBuffer(origRenderKey));
    const isFxReady = isFxExportReady || Boolean(getCachedRenderedBuffer(fxRenderKey));

    const renderDlBtn = (
      label: string,
      format: ExportFormat,
      mode: 'original' | 'effect',
      targetPreset: PresetItem,
      solidGreen = false,
      readyCached = false,
    ) => {
      const key = `${rec.id}_${mode}_${format}`;
      const busy = downloadingKey === key;
      const done = lastDoneKey === key;
      return (
        <button
          type="button"
          dir="ltr"
          onClick={() => handleDownloadClick(rec, targetPreset, format, mode)}
          disabled={busy}
          className={`min-h-[44px] px-2 sm:px-3 rounded-xl text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1 sm:gap-1.5 transition-all active:scale-[0.98] disabled:opacity-60 whitespace-nowrap ${
            solidGreen
              ? 'bg-emerald-500 hover:bg-emerald-400 text-[#052e16] shadow-lg shadow-emerald-950/35'
              : 'bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200'
          }`}
        >
          {busy ? (
            <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 animate-spin" />
          ) : done ? (
            <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          ) : (
            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          )}
          <span className="truncate">{busy ? 'Saving...' : done ? t.done : label}</span>
          {!busy && !done && readyCached && (
            <span
              title="Ready offline — instant play & download"
              aria-label="Ready"
              className={`w-2 h-2 rounded-full shrink-0 ${
                solidGreen ? 'bg-[#052e16]' : 'bg-emerald-300'
              }`}
            />
          )}
        </button>
      );
    };

    return (
      <div className="space-y-3 pt-3 border-t border-white/[0.07]">
        {/* Interactive Waveform + Finger-Draggable Seek Slider + Live Running Timer */}
        <div className="space-y-1.5 rounded-xl bg-black/30 border border-white/[0.06] p-2.5" dir="ltr">
          {activeBarCount > 0 && (
            <div
              role="presentation"
              onPointerDown={(e) => {
                setScrubbingRecId(rec.id);
                e.currentTarget.setPointerCapture?.(e.pointerId);
                handleWaveformPointer(e, rec, activeDuration, isPlayingThis);
              }}
              onPointerMove={(e) => {
                if (scrubbingRecId !== rec.id) return;
                handleWaveformPointer(e, rec, activeDuration, isPlayingThis);
              }}
              onPointerUp={() => setScrubbingRecId(null)}
              onPointerCancel={() => setScrubbingRecId(null)}
              className="relative h-11 flex items-center gap-[2px] px-1.5 rounded-lg bg-black/30 cursor-pointer touch-none select-none overflow-hidden"
            >
              {barList.map((peak, idx) => {
                const played = idx < playedBarIdx;
                return (
                  <div
                    key={idx}
                    className="flex-1 rounded-full transition-colors duration-75"
                    style={{
                      height: `${Math.max(16, Math.round(peak * 100))}%`,
                      backgroundColor: played
                        ? isPlayingFx
                          ? '#34d399'
                          : isPlayingOrig
                            ? '#ffffff'
                            : accent
                        : isPlayingThis
                          ? 'rgba(255,255,255,0.22)'
                          : 'rgba(255,255,255,0.18)',
                    }}
                  />
                );
              })}
              {/* Crisp Playhead Needle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0.5 bottom-0.5 w-[2px] rounded-full shadow-[0_0_8px_rgba(255,255,255,0.85)]"
                style={{
                  left: `calc(${(progressRatio * 100).toFixed(2)}% - 1px)`,
                  backgroundColor: isPlayingFx ? '#34d399' : isPlayingOrig ? '#ffffff' : accent,
                }}
              />
            </div>
          )}

          {/* Finger-Friendly Seek Range Slider */}
          <input
            type="range"
            min={0}
            max={activeDuration}
            step={0.1}
            value={Math.min(activeDuration, currentSec)}
            aria-label={`Seek ${rec.name}`}
            onPointerDown={() => setScrubbingRecId(rec.id)}
            onPointerUp={() => setScrubbingRecId(null)}
            onPointerCancel={() => setScrubbingRecId(null)}
            onChange={(e) => {
              handleSeekInput(rec, Number(e.target.value), isPlayingThis);
            }}
            className="w-full h-5 cursor-pointer accent-[#4bb4c0] touch-none"
            style={{
              accentColor: isPlayingFx ? '#34d399' : isPlayingOrig ? '#f4f5f7' : accent,
            }}
          />

          {/* Live Elapsed Timer / Status / Total Duration */}
          <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular px-0.5">
            <span
              className={`font-extrabold ${isPlayingFx ? 'text-emerald-300' : isPlayingOrig ? 'text-white' : 'text-[#cbd5e1]'}`}
            >
              {formatDuration(currentSec)}
            </span>
            {isPlayingThis ? (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-sans font-extrabold uppercase tracking-wider ${
                  isPlayingFx
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-white/15 text-white'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                {isPlayingFx ? 'Echo' : 'Original'}
              </span>
            ) : pendingSec > 0.2 ? (
              <button
                type="button"
                onClick={() => setPendingSeekByRec((prev) => ({ ...prev, [rec.id]: 0 }))}
                className="text-[10px] font-sans font-semibold text-[#9ca3af] hover:text-white underline-offset-2 hover:underline"
              >
                Reset 00:00
              </button>
            ) : (
              <span className="text-[10px] font-sans text-[#7a8290]">Slide to seek</span>
            )}
            <span className="text-[#9ca3af]">{formatDuration(activeDuration)}</span>
          </div>
        </div>

        {/* Preset Picker */}
        <div>
          <label htmlFor={`preset-${rec.id}`} className="block text-[11px] text-[#a1a7b3] mb-1">
            {t.voicePresetLabel}
          </label>
          <select
            id={`preset-${rec.id}`}
            value={preset.id}
            onChange={(e) => {
              const next = getPresetById(e.target.value);
              if (!isPresetUnlockedForPlan(next, resolvedPlan, isAdmin)) {
                onLockedPreset(next);
                return;
              }
              setSelectedPresets((prev) => ({ ...prev, [rec.id]: next.id }));
              if (playingKey === fxKey || playingKey === origKey) {
                onStop();
              }
            }}
            className="w-full min-h-[40px] rounded-xl bg-[#17191c] border border-white/[0.12] px-3 text-xs font-medium text-[#f4f5f7] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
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

        {/* Direct In-Place Play Original / Echo with Vivid Active ON/OFF Highlight */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            aria-pressed={isPlayingOrig}
            onClick={() =>
              isPlayingOrig ? onStop() : onPlay(rec, getPresetById('original'), 'original', pendingSec)
            }
            className={`min-h-[42px] rounded-xl text-xs inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] border ${
              isPlayingOrig
                ? 'bg-white text-[#0d1115] border-white font-extrabold ring-2 ring-white/75 shadow-[0_0_18px_rgba(255,255,255,0.45)]'
                : 'bg-white/[0.08] hover:bg-white/[0.14] border-white/[0.08] text-[#e5e7eb] font-semibold'
            }`}
          >
            {isPlayingOrig ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" aria-hidden="true" />
                <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                <span>{t.stop}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                <span>{t.playOriginal}</span>
                {isOrigReady && (
                  <Check
                    className="w-3.5 h-3.5 text-emerald-400 shrink-0"
                    aria-label="Ready instant play"
                  />
                )}
              </>
            )}
          </button>

          <button
            type="button"
            aria-pressed={isPlayingFx}
            onClick={() =>
              isPlayingFx ? onStop() : onPlay(rec, effectPreset, 'effect', pendingSec)
            }
            className={`min-h-[42px] rounded-xl text-xs inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] border ${
              isPlayingFx
                ? 'bg-emerald-400 text-[#052e16] border-emerald-200 font-extrabold ring-2 ring-emerald-300/80 shadow-[0_0_20px_rgba(52,211,153,0.55)]'
                : 'bg-white/[0.08] hover:bg-white/[0.14] border-white/[0.12] text-[#f4f5f7] font-bold'
            }`}
            style={
              isPlayingFx
                ? undefined
                : { borderColor: `${accent}66`, backgroundColor: `${accent}24`, color: '#e8fbfd' }
            }
          >
            {isPlayingFx ? (
              <>
                <span className="w-2 h-2 rounded-full bg-[#052e16] animate-pulse shrink-0" aria-hidden="true" />
                <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                <span>{t.stop}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current shrink-0" style={{ color: accent }} />
                <span>{t.playEcho}</span>
                {isFxReady && (
                  <Check
                    className="w-3.5 h-3.5 text-emerald-400 shrink-0"
                    aria-label="Ready instant play"
                  />
                )}
              </>
            )}
          </button>
        </div>

        {/* Clean 2-Button Download Row: Original & Echo (emerald green) */}
        <div className="grid grid-cols-2 gap-2">
          {renderDlBtn(
            extra.originalDownload,
            downloadFormat,
            'original',
            getPresetById('original'),
            false,
            cachedExportKeys.has(buildExportCacheKey(origRenderKey, downloadFormat)),
          )}
          {renderDlBtn(
            extra.echoDownload,
            downloadFormat,
            'effect',
            effectPreset,
            true,
            cachedExportKeys.has(buildExportCacheKey(fxRenderKey, downloadFormat)),
          )}
        </div>

        {/* Quick Share + Preview/Download + Rename + Safe Delete */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => openQuickShare(rec, effectPreset)}
            className="flex-1 min-w-[140px] min-h-[40px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all active:scale-[0.98] border"
            style={{
              backgroundColor: `${accent}20`,
              borderColor: `${accent}55`,
              color: '#e8fbfd',
            }}
          >
            <Share2 className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
            <span>Share</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenExportModal(rec, effectPreset.id)}
            className="flex-1 min-w-[155px] min-h-[40px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            style={{ color: accent }}
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t.previewDownloadShare}</span>
          </button>
          <button
            type="button"
            onClick={() => onRename(rec)}
            className="px-3 min-h-[40px] rounded-xl bg-white/[0.07] hover:bg-white/[0.14] text-xs font-semibold text-[#f4f5f7] inline-flex items-center gap-1.5"
            aria-label={`Rename ${rec.name}`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{t.rename}</span>
          </button>
          {confirmDeleteId === rec.id ? (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteId(null);
                  onDelete(rec.id);
                }}
                className="px-3 min-h-[40px] rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white"
              >
                {extra.deleteConfirm}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-2.5 min-h-[40px] rounded-xl bg-white/[0.1] text-xs font-semibold text-[#f4f5f7]"
              >
                {t.cancel}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDeleteId(rec.id)}
              className="p-2.5 min-h-[40px] min-w-[40px] rounded-xl bg-white/[0.06] hover:bg-red-500/20 text-[#a1a7b3] hover:text-red-300 flex items-center justify-center"
              aria-label={`Delete ${rec.name}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-20 space-y-5">
      {/* Header Row with Count Badge + View Toggle */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-lg sm:text-2xl font-bold text-[#f4f5f7] truncate">
            {t.recordingsTitle}
          </h1>
          <span
            className="px-2 py-0.5 rounded-full text-xs font-extrabold font-mono-tabular shrink-0"
            style={{ backgroundColor: `${accent}22`, color: accent }}
          >
            {recordings.length}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {recordings.length > 0 && (
            <div className="inline-flex items-center p-1 rounded-xl bg-[#181a1e] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'list' ? 'bg-white/[0.12] text-white' : 'text-[#9ca3af]'
                }`}
                aria-label="List view"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'grid' ? 'bg-white/[0.12] text-white' : 'text-[#9ca3af]'
                }`}
                aria-label="Grid view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          )}

          {recordings.length === 0 && (
            <button
              type="button"
              onClick={onLoadDemo}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-[#f4f5f7] whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4" style={{ color: accent }} />
              <span>{t.loadDemo}</span>
            </button>
          )}
        </div>
      </div>

      {/* Smart Search Bar + Prominent Upload MP3 Action */}
      {recordings.length > 0 && (
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#8b92a0] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={extra.searchRecordingsPlaceholder}
              className="w-full min-h-[42px] rounded-xl bg-[#202327] border border-white/[0.09] ps-10 pe-3.5 text-xs sm:text-sm text-[#f4f5f7] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/25"
            />
          </div>
          {uploadEnabled && onImportClick && (
            <button
              type="button"
              onClick={onImportClick}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl text-xs font-extrabold bg-white hover:bg-neutral-100 text-[#0f172a] border border-white/80 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 shadow-[0_6px_18px_rgba(255,255,255,0.18)]"
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span>{extra.uploadAudioBtn}</span>
            </button>
          )}
        </div>
      )}

      {recordings.length === 0 ? (
        <div className="bg-[#202327] border border-white/[0.08] rounded-3xl p-10 text-center space-y-4">
          <p className="text-sm text-[#a1a7b3] max-w-md mx-auto">{t.noRecordingsMsg}</p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {uploadEnabled && onImportClick && (
              <button
                type="button"
                onClick={onImportClick}
                className="px-5 py-3 min-h-[44px] rounded-xl text-sm font-bold bg-white/[0.1] hover:bg-white/[0.16] text-[#f4f5f7] inline-flex items-center gap-2"
              >
                <Upload className="w-4 h-4" style={{ color: accent }} />
                <span>{extra.uploadMenuLabel}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onLoadDemo}
              className="px-5 py-3 min-h-[44px] rounded-xl text-sm font-bold text-[#101316]"
              style={{ backgroundColor: accent }}
            >
              {t.loadDemoSample}
            </button>
          </div>
        </div>
      ) : filteredRecordings.length === 0 ? (
        <div className="bg-[#202327] border border-white/[0.08] rounded-2xl p-8 text-center">
          <p className="text-sm text-[#a1a7b3]">{extra.noMatchingRecordings}</p>
        </div>
      ) : viewMode === 'list' ? (
        /* Smart Compact Expandable List View */
        <div className="space-y-2.5">
          {filteredRecordings.map((rec, idx) => {
            const expanded = expandedId === rec.id;
            const preset = getRecPreset(rec);
            const effectPreset = preset.id === 'original' ? getPresetById('basic_echo') : preset;

            const { isPlayingFx, isPlayingThis, activeDuration, currentSec, pendingSec } =
              getPlaybackNumbers(rec);

            return (
              <article
                key={rec.id}
                className="bg-[#202327]/95 backdrop-blur-sm border rounded-2xl p-3.5 sm:p-4 space-y-3 transition-colors"
                style={{
                  borderColor: isPlayingThis ? `${isPlayingFx ? '#34d399' : accent}77` : 'rgba(255,255,255,0.09)',
                }}
              >
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    aria-pressed={isPlayingFx}
                    onClick={() => {
                      if (isPlayingFx) onStop();
                      else onPlay(rec, effectPreset, 'effect', pendingSec);
                    }}
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all active:scale-95 ${
                      isPlayingFx
                        ? 'bg-emerald-400 text-[#052e16] ring-4 ring-emerald-400/35 shadow-[0_0_16px_rgba(52,211,153,0.65)] animate-pulse'
                        : 'text-[#101316] shadow'
                    }`}
                    style={
                      isPlayingFx
                        ? undefined
                        : { backgroundColor: accent }
                    }
                    aria-label={isPlayingFx ? `Stop ${rec.name}` : `Play ${rec.name}`}
                  >
                    {isPlayingFx ? (
                      <Square className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 ml-0.5 fill-current" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : rec.id)}
                    className="flex-1 min-w-0 text-start"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono-tabular text-[#8b92a0] shrink-0">
                        #{idx + 1}
                      </span>
                      <h2 className="text-sm sm:text-base font-bold text-[#f4f5f7] truncate" dir="ltr">
                        {rec.name}
                      </h2>
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium" style={{ color: accent }} dir="ltr">
                      {formatDateTime(rec.createdAt)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#a1a7b3] font-mono-tabular flex items-center gap-1.5" dir="ltr">
                      <span className={isPlayingThis ? 'text-emerald-300 font-bold' : ''}>
                        {isPlayingThis || pendingSec > 0.2
                          ? `${formatDuration(currentSec)} / ${formatDuration(activeDuration)}`
                          : formatDuration(rec.duration)}
                      </span>
                      <span>·</span>
                      <span>{formatBytes(rec.arrayBuffer.byteLength)}</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => openQuickShare(rec, effectPreset)}
                    className="w-9 h-9 rounded-xl bg-white/[0.07] hover:bg-white/[0.15] border border-white/[0.09] flex items-center justify-center shrink-0 transition-colors active:scale-95"
                    style={{ color: accent }}
                    aria-label={`Share ${rec.name}`}
                    title="Share (WhatsApp, Gmail, Drive)"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : rec.id)}
                    className="p-2 rounded-lg hover:bg-white/[0.08] text-[#a1a7b3] shrink-0"
                    aria-label={expanded ? 'Collapse recording details' : 'Expand recording details'}
                  >
                    {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>

                {expanded && renderCardBody(rec)}
              </article>
            );
          })}
        </div>
      ) : (
        /* Grid Card View */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRecordings.map((rec) => (
            <article
              key={rec.id}
              className="bg-[#202327]/95 backdrop-blur-sm border border-white/[0.09] rounded-2xl p-4 sm:p-5 space-y-3"
            >
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#f4f5f7] truncate" dir="ltr">
                  {rec.name}
                </h2>
                <p className="mt-0.5 text-[11px] font-medium" style={{ color: accent }} dir="ltr">
                  {formatDateTime(rec.createdAt)}
                </p>
                <p className="mt-0.5 text-xs text-[#a1a7b3] font-mono-tabular" dir="ltr">
                  {formatDuration(rec.duration)} · {formatBytes(rec.arrayBuffer.byteLength)} ·{' '}
                  {rec.isDemo ? t.demoTag : t.savedTag}
                </p>
              </div>
              {renderCardBody(rec)}
            </article>
          ))}
        </div>
      )}

      {/* Quick Share Modal (WhatsApp, Gmail, Google Drive, Full Preview) */}
      {quickShareRec && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Share recording"
          className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            if (!quickShareBusy) {
              setQuickShareRec(null);
              setGmailInputOpen(false);
            }
          }}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[#1f2227] border border-white/[0.14] shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-[#f4f5f7]">Share Recording</h2>
                <p className="text-xs text-[#a1a7b3] truncate mt-0.5" dir="ltr">
                  {quickShareRec.rec.name} ({quickShareRec.preset.name})
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setQuickShareRec(null);
                  setGmailInputOpen(false);
                }}
                aria-label="Close share sheet"
                className="p-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-[#cbd5e1] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {gmailInputOpen ? (
              <div className="space-y-3 rounded-2xl bg-black/25 border border-white/[0.08] p-3.5">
                <label className="block text-xs font-bold text-[#f4f5f7]" htmlFor="quick-gmail-to">
                  Send {downloadFormat.toUpperCase()} via Gmail
                </label>
                <input
                  id="quick-gmail-to"
                  type="email"
                  value={gmailRecipient}
                  onChange={(e) => setGmailRecipient(e.target.value)}
                  placeholder="recipient@gmail.com"
                  className="w-full min-h-[42px] rounded-xl bg-[#14171c] border border-white/[0.14] px-3 text-sm text-[#f4f5f7] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={quickShareBusy !== null || !gmailRecipient.includes('@')}
                    onClick={() => void handleQuickShareChannel('gmail', gmailRecipient.trim())}
                    className="flex-1 min-h-[40px] rounded-xl bg-red-500 hover:bg-red-400 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                  >
                    {quickShareBusy === 'gmail' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Mail className="w-4 h-4" />
                    )}
                    <span>{quickShareBusy === 'gmail' ? 'Sending...' : 'Confirm & Send'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setGmailInputOpen(false)}
                    className="px-3 min-h-[40px] rounded-xl bg-white/[0.08] text-xs font-semibold text-[#f4f5f7]"
                  >
                    Back
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={quickShareBusy !== null}
                  onClick={() => void handleQuickShareChannel('whatsapp')}
                  className="w-full min-h-[48px] px-4 rounded-2xl bg-[#25D366]/18 hover:bg-[#25D366]/28 border border-[#25D366]/45 text-[#dcfce7] text-sm font-extrabold flex items-center justify-between gap-3 transition-colors disabled:opacity-60"
                >
                  <span className="inline-flex items-center gap-3">
                    {quickShareBusy === 'whatsapp' ? (
                      <Loader2 className="w-5 h-5 animate-spin text-[#25D366]" />
                    ) : (
                      <MessageCircle className="w-5 h-5 text-[#25D366]" />
                    )}
                    <span>WhatsApp</span>
                  </span>
                  <span className="text-[11px] font-semibold text-[#86efac]">
                    {downloadFormat.toUpperCase()}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={quickShareBusy !== null}
                  onClick={() => {
                    if (cloudConnected) {
                      setGmailInputOpen(true);
                    } else {
                      void handleQuickShareChannel('gmail');
                    }
                  }}
                  className="w-full min-h-[48px] px-4 rounded-2xl bg-red-500/15 hover:bg-red-500/25 border border-red-400/40 text-red-100 text-sm font-extrabold flex items-center justify-between gap-3 transition-colors disabled:opacity-60"
                >
                  <span className="inline-flex items-center gap-3">
                    <Mail className="w-5 h-5 text-red-400" />
                    <span>Gmail</span>
                  </span>
                  <span className="text-[11px] font-semibold text-red-300">
                    {cloudConnected ? 'Send Direct' : 'Connect / Mail'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={quickShareBusy !== null}
                  onClick={() => void handleQuickShareChannel('drive')}
                  className="w-full min-h-[48px] px-4 rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-100 text-sm font-extrabold flex items-center justify-between gap-3 transition-colors disabled:opacity-60"
                >
                  <span className="inline-flex items-center gap-3">
                    {quickShareBusy === 'drive' ? (
                      <Loader2 className="w-5 h-5 animate-spin text-sky-300" />
                    ) : (
                      <Cloud className="w-5 h-5 text-sky-300" />
                    )}
                    <span>Google Drive</span>
                  </span>
                  <span className="text-[11px] font-semibold text-sky-300">
                    {cloudConnected ? 'Save Now' : 'Sign In'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={quickShareBusy !== null}
                  onClick={() => {
                    const target = quickShareRec;
                    setQuickShareRec(null);
                    onOpenExportModal(target.rec, target.preset.id);
                  }}
                  className="w-full min-h-[44px] px-4 rounded-2xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/[0.1] text-[#f4f5f7] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" style={{ color: accent }} />
                  <span>{t.previewDownloadShare}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
