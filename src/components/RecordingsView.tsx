import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  LayoutGrid,
  List,
  Play,
  Search,
  Share2,
  Sparkles,
  Square,
  Trash2,
  Upload,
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
  onPlay: (rec: RecordingItem, preset: PresetItem, mode: 'original' | 'effect') => void;
  onStop: () => void;
  onDownload: (
    rec: RecordingItem,
    preset: PresetItem,
    format: ExportFormat,
    mode: 'original' | 'effect',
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
  onPlay,
  onStop,
  onDownload,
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
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(recordings[0]?.id ?? null);
  const hasAutoExpandedRef = useRef(Boolean(recordings[0]?.id));
  const prevFirstIdRef = useRef<string | null>(recordings[0]?.id ?? null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const downloadFormat: ExportFormat = settings.exportFormat === 'wav' ? 'wav' : 'mp3';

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

  const renderCardBody = (rec: RecordingItem) => {
    const preset = getRecPreset(rec);
    const effectPreset = preset.id === 'original' ? getPresetById('basic_echo') : preset;
    const origKey = `${rec.id}_original`;
    const fxKey = `${rec.id}_effect`;
    const isPlayingOrig = playingKey === origKey;
    const isPlayingFx = playingKey === fxKey;
    const peaks = rec.waveform && rec.waveform.length > 0 ? rec.waveform : [];

    const renderDlBtn = (
      label: string,
      format: ExportFormat,
      mode: 'original' | 'effect',
      targetPreset: PresetItem,
      solidGreen = false,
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
          {done ? <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> : <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />}
          <span className="truncate">{busy ? '...' : done ? t.done : label}</span>
        </button>
      );
    };

    return (
      <div className="space-y-3 pt-3 border-t border-white/[0.07]">
        {/* Compact Waveform */}
        {peaks.length > 0 && (
          <div
            className="h-9 flex items-center gap-[2px] px-2 rounded-lg bg-black/25"
            aria-hidden="true"
            dir="ltr"
          >
            {peaks.slice(0, 48).map((peak, idx) => (
              <div
                key={idx}
                className="flex-1 rounded-full transition-colors"
                style={{
                  height: `${Math.max(14, Math.round(peak * 100))}%`,
                  backgroundColor: isPlayingFx
                    ? accent
                    : isPlayingOrig
                      ? '#e5e7eb'
                      : 'rgba(255,255,255,0.22)',
                }}
              />
            ))}
          </div>
        )}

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
              isPlayingOrig ? onStop() : onPlay(rec, getPresetById('original'), 'original')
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
              </>
            )}
          </button>

          <button
            type="button"
            aria-pressed={isPlayingFx}
            onClick={() =>
              isPlayingFx ? onStop() : onPlay(rec, effectPreset, 'effect')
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
              </>
            )}
          </button>
        </div>

        {/* Clean 2-Button Download Row: Original & Echo (emerald green) */}
        <div className="grid grid-cols-2 gap-2">
          {renderDlBtn(extra.originalDownload, downloadFormat, 'original', getPresetById('original'), false)}
          {renderDlBtn(extra.echoDownload, downloadFormat, 'effect', effectPreset, true)}
        </div>

        {/* Share + Rename + Safe Delete */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => onOpenExportModal(rec, effectPreset.id)}
            className="flex-1 min-w-full sm:min-w-[160px] min-h-[40px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            style={{ color: accent }}
          >
            <Share2 className="w-3.5 h-3.5 shrink-0" />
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

            return (
              <article
                key={rec.id}
                className="bg-[#202327]/95 backdrop-blur-sm border border-white/[0.09] rounded-2xl p-3.5 sm:p-4 space-y-3"
              >
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-pressed={playingKey === `${rec.id}_effect`}
                    onClick={() => {
                      const fxKey = `${rec.id}_effect`;
                      if (playingKey === fxKey) onStop();
                      else onPlay(rec, effectPreset, 'effect');
                    }}
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all active:scale-95 ${
                      playingKey === `${rec.id}_effect`
                        ? 'bg-emerald-400 text-[#052e16] ring-4 ring-emerald-400/35 shadow-[0_0_16px_rgba(52,211,153,0.65)] animate-pulse'
                        : 'text-[#101316] shadow'
                    }`}
                    style={
                      playingKey === `${rec.id}_effect`
                        ? undefined
                        : { backgroundColor: accent }
                    }
                    aria-label={playingKey === `${rec.id}_effect` ? `Stop ${rec.name}` : `Play ${rec.name}`}
                  >
                    {playingKey === `${rec.id}_effect` ? (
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
                    <div className="mt-0.5 text-[11px] text-[#a1a7b3] font-mono-tabular" dir="ltr">
                      {formatDuration(rec.duration)} · {formatBytes(rec.arrayBuffer.byteLength)}
                    </div>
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
    </div>
  );
};
