import React, { useEffect, useState } from 'react';
import { ChevronRight, Globe, Lock, RotateCcw, Upload } from 'lucide-react';
import type { AppLanguage, AppSettings, ExportFormat, PresetItem, UserTier } from '../types';
import { ALL_PRESETS, getPresetById } from '../data/presets';
import { getExtraUiCopy } from '../utils/aboutCopy';
import { LANGUAGE_OPTIONS, getTranslations } from '../utils/i18n';
import { type AccessPlan, isPresetUnlockedForPlan } from '../utils/planAccess';

interface SettingsViewProps {
  settings: AppSettings;
  tier: UserTier;
  activePlan?: AccessPlan;
  isAdmin: boolean;
  accent: string;
  uploadEnabled: boolean;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onSelectPreset?: (preset: PresetItem) => void;
  onOpenPresetPicker: () => void;
  onImportClick: () => void;
  onLockedPreset: (preset: PresetItem) => void;
  onResetSettings?: () => void;
}

const VOLUME_OPTIONS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
const DELAY_OPTIONS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
const DEFAULT_ECHO_VOLUME = 0.3;
const DEFAULT_ECHO_DELAY = 0.2;
const QUICK_PRESET_IDS = ['original', 'basic_echo', 'studio_vocal', 'advanced_studio'];

interface ToggleRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  accent: string;
  onChange: () => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  id,
  label,
  description,
  checked,
  accent,
  onChange,
}) => (
  <div
    className={`py-4 px-5 flex items-center justify-between gap-4 transition-colors ${
      checked ? 'bg-white/[0.025]' : ''
    }`}
  >
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-[#f4f5f7] cursor-pointer">
        {label}
      </label>
      <p className="text-xs text-[#a1a7b3] mt-0.5">{description}</p>
    </div>
    <div className="flex items-center gap-2 shrink-0">
      <span
        className={`text-[10px] font-extrabold font-mono-tabular tracking-wider ${
          checked ? 'text-emerald-300' : 'text-[#7c8594]'
        }`}
      >
        {checked ? 'ON' : 'OFF'}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onChange}
        dir="ltr"
        className={`relative w-12 h-7 rounded-full transition-all shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
          checked ? 'ring-2 ring-emerald-300/45 shadow-[0_0_12px_rgba(52,211,153,0.35)]' : ''
        }`}
        style={{ backgroundColor: checked ? accent : '#4b5059' }}
      >
        <span
          className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  </div>
);

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  tier,
  activePlan,
  isAdmin,
  accent,
  uploadEnabled,
  onUpdate,
  onSelectPreset,
  onOpenPresetPicker,
  onImportClick,
  onLockedPreset,
  onResetSettings,
}) => {
  const [echoPicker, setEchoPicker] = useState<'volume' | 'delay' | null>(null);
  const t = getTranslations(settings.language);
  const activePreset = getPresetById(settings.selectedPresetId);
  const resolvedPlan: AccessPlan = activePlan ?? (isAdmin ? 'lifetime' : tier === 'pro' ? '1m' : tier);

  useEffect(() => {
    if (!echoPicker) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEchoPicker(null);
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [echoPicker]);

  const pickerTitle = echoPicker === 'volume' ? t.echoVolume : t.echoDelay;
  const pickerOptions = echoPicker === 'volume' ? VOLUME_OPTIONS : DELAY_OPTIONS;
  const pickerSelected = echoPicker === 'volume' ? settings.echoVolume : settings.echoDelay;
  const pickerDefault = echoPicker === 'volume' ? DEFAULT_ECHO_VOLUME : DEFAULT_ECHO_DELAY;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-16 space-y-4">
      {/* Compact Top Language Selector + Default Format */}
      <section className="bg-[#202224] border border-white/[0.08] rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="setting-language"
            className="flex items-center gap-1.5 text-xs font-semibold text-[#b4bac4] mb-1.5"
          >
            <Globe className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
            <span>{t.interfaceLanguage}</span>
          </label>
          <select
            id="setting-language"
            value={settings.language}
            onChange={(e) => onUpdate({ language: e.target.value as AppLanguage })}
            className="w-full min-h-[40px] rounded-xl bg-[#16181a] border border-white/[0.14] px-3 text-xs font-semibold text-[#f4f5f7] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code} className="text-[#f4f5f7] bg-[#16181a]">
                {opt.nativeLabel}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="setting-format" className="block text-xs font-semibold text-[#b4bac4] mb-1.5">
            {t.defaultExportFormat}
          </label>
          <select
            id="setting-format"
            value={settings.exportFormat}
            onChange={(e) => onUpdate({ exportFormat: e.target.value as ExportFormat })}
            className="w-full min-h-[40px] rounded-xl bg-[#16181a] border border-white/[0.14] px-3 text-xs font-medium text-[#f4f5f7] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
          >
            <option value="mp3">{t.mp3Option}</option>
            <option value="wav">{t.wavOption}</option>
          </select>
        </div>
      </section>

      {/* Quick Studio Presets */}
      <section className="bg-[#202224] border border-white/[0.08] rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold tracking-[0.08em] uppercase text-[#b4bac4]">
            {t.quickPresets}
          </h2>
          <button
            type="button"
            onClick={onOpenPresetPicker}
            className="text-xs font-bold hover:underline"
            style={{ color: accent }}
          >
            {t.viewAllPresets} ({ALL_PRESETS.length})
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_PRESET_IDS.map((id) => {
            const preset = getPresetById(id);
            const unlocked = isPresetUnlockedForPlan(preset, resolvedPlan, isAdmin);
            const active = settings.selectedPresetId === id;
            const shortLabel = preset.name
              .split(' (')[0]
              .replace(' Clean', '')
              .replace(' Clarity', '');
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (!unlocked) {
                    onLockedPreset(preset);
                    return;
                  }
                  if (onSelectPreset) {
                    onSelectPreset(preset);
                  } else {
                    onUpdate({ selectedPresetId: id });
                  }
                }}
                className={`min-h-[40px] px-3.5 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                  active
                    ? 'text-[#101316]'
                    : 'bg-white/[0.08] hover:bg-white/[0.14] text-[#f4f5f7]'
                }`}
                style={active ? { backgroundColor: accent } : undefined}
              >
                <span>{shortLabel}</span>
                {!unlocked && <Lock className="w-3 h-3 text-amber-300" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Record Button Mode Card */}
      <section className="bg-[#202224] border border-white/[0.08] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-[#f4f5f7]">{t.recordButton}</h2>
          <p className="text-xs text-[#a1a7b3] mt-0.5">
            {settings.recordMode === 'hold' ? t.holdToRecord : t.tapToStart}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onUpdate({ recordMode: settings.recordMode === 'tap' ? 'hold' : 'tap' })
          }
          className="px-4 min-h-[38px] rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-xs font-extrabold tracking-wider uppercase"
          style={{ color: accent }}
        >
          {settings.recordMode.toUpperCase()}
        </button>
      </section>

      {/* Upload Own Audio to Apply Echo / Effects */}
      {uploadEnabled && (
        <section className="bg-[#202224] border border-white/[0.08] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#f4f5f7]">{t.uploadTitle}</h2>
            <p className="text-xs text-[#a1a7b3] mt-0.5">{t.uploadDesc}</p>
          </div>
          <button
            type="button"
            onClick={onImportClick}
            className="inline-flex items-center justify-center gap-2 px-4 min-h-[42px] rounded-xl text-xs font-bold text-[#101316] whitespace-nowrap shrink-0"
            style={{ backgroundColor: accent }}
          >
            <Upload className="w-4 h-4" />
            <span>{t.uploadBtn}</span>
          </button>
        </section>
      )}

      {/* Voice Shaping (Thin <-> Thick, Small <-> Large) */}
      <section className="bg-[#202224] border border-white/[0.08] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold tracking-[0.08em] uppercase text-[#b4bac4]">
            {t.voiceShaping}
          </h2>
          <button
            type="button"
            onClick={() => onUpdate({ voiceThickness: 0, voiceSize: 0 })}
            className="text-xs font-semibold hover:underline"
            style={{ color: accent }}
          >
            {t.reset}
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="setting-thickness" className="text-[#e2e8f0] font-medium">
              {t.voiceThinThick}
            </label>
            <span className="font-mono-tabular font-bold" style={{ color: accent }} dir="ltr">
              {settings.voiceThickness > 0 ? `+${settings.voiceThickness}` : settings.voiceThickness}
            </span>
          </div>
          <input
            id="setting-thickness"
            type="range"
            min={-10}
            max={10}
            step={1}
            value={settings.voiceThickness}
            onChange={(e) => onUpdate({ voiceThickness: Number(e.target.value) })}
            className="w-full cursor-pointer"
            style={{ accentColor: accent }}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="setting-size" className="text-[#e2e8f0] font-medium">
              {t.voiceSize}
            </label>
            <span className="font-mono-tabular font-bold" style={{ color: accent }} dir="ltr">
              {settings.voiceSize > 0 ? `+${settings.voiceSize}` : settings.voiceSize}
            </span>
          </div>
          <input
            id="setting-size"
            type="range"
            min={-6}
            max={6}
            step={1}
            value={settings.voiceSize}
            onChange={(e) => onUpdate({ voiceSize: Number(e.target.value) })}
            className="w-full cursor-pointer"
            style={{ accentColor: accent }}
          />
        </div>
      </section>

      {/* Sound Effects Stack */}
      <section className="bg-[#202224] border border-white/[0.08] rounded-2xl divide-y divide-white/[0.07] overflow-hidden">
        <div className="px-5 py-3 flex items-center justify-between bg-white/[0.02]">
          <span className="text-[11px] font-bold tracking-[0.09em] uppercase text-[#a1a7b3]">
            {t.soundEffects}
          </span>
          <span className="text-xs font-semibold truncate max-w-[55%]" style={{ color: accent }}>
            {activePreset.name}
          </span>
        </div>

        <ToggleRow
          id="toggle-echo"
          label={t.echoEffect}
          description={t.echoEffectDesc}
          checked={settings.echoEnabled}
          accent={accent}
          onChange={() => onUpdate({ echoEnabled: !settings.echoEnabled })}
        />

        <button
          id="btn-echo-vol"
          type="button"
          onClick={() => setEchoPicker('volume')}
          className="w-full py-4 px-5 flex items-center justify-between gap-4 text-start hover:bg-white/[0.04] active:bg-white/[0.08] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/30"
        >
          <div>
            <span className="block text-sm font-semibold text-[#f4f5f7]">{t.echoVolume}</span>
            <p className="text-xs text-[#a1a7b3] mt-0.5">{t.echoVolumeDesc}</p>
          </div>
          <span
            dir="ltr"
            className="inline-flex items-center gap-1.5 min-h-[36px] rounded-lg bg-[#16181a] border border-white/[0.12] px-3 text-xs font-mono-tabular font-bold shrink-0"
            style={{ color: accent }}
          >
            <span>{Math.round(settings.echoVolume * 100)}%</span>
            <ChevronRight className="w-3.5 h-3.5 opacity-75" />
          </span>
        </button>

        <button
          id="btn-echo-delay"
          type="button"
          onClick={() => setEchoPicker('delay')}
          className="w-full py-4 px-5 flex items-center justify-between gap-4 text-start hover:bg-white/[0.04] active:bg-white/[0.08] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/30"
        >
          <div>
            <span className="block text-sm font-semibold text-[#f4f5f7]">{t.echoDelay}</span>
            <p className="text-xs text-[#a1a7b3] mt-0.5">{t.echoDelayDesc}</p>
          </div>
          <span
            dir="ltr"
            className="inline-flex items-center gap-1.5 min-h-[36px] rounded-lg bg-[#16181a] border border-white/[0.12] px-3 text-xs font-mono-tabular font-bold shrink-0"
            style={{ color: accent }}
          >
            <span>{settings.echoDelay.toFixed(1)}s</span>
            <ChevronRight className="w-3.5 h-3.5 opacity-75" />
          </span>
        </button>

        <ToggleRow
          id="toggle-broadcast"
          label={t.broadcastLeveler}
          description={t.broadcastLevelerDesc}
          checked={settings.broadcastLeveler}
          accent={accent}
          onChange={() => onUpdate({ broadcastLeveler: !settings.broadcastLeveler })}
        />

        <ToggleRow
          id="toggle-warmth"
          label={t.warmth}
          description={t.warmthDesc}
          checked={settings.warmth}
          accent={accent}
          onChange={() => onUpdate({ warmth: !settings.warmth })}
        />

        <ToggleRow
          id="toggle-reverb"
          label={t.reverb}
          description={t.reverbDesc}
          checked={settings.reverb}
          accent={accent}
          onChange={() => onUpdate({ reverb: !settings.reverb })}
        />

        <ToggleRow
          id="toggle-noise"
          label={t.noiseSuppression}
          description={t.noiseSuppressionDesc}
          checked={settings.noiseSuppression}
          accent={accent}
          onChange={() => onUpdate({ noiseSuppression: !settings.noiseSuppression })}
        />

        <ToggleRow
          id="toggle-lowcut"
          label={t.lowCut}
          description={t.lowCutDesc}
          checked={settings.lowCutFilter}
          accent={accent}
          onChange={() => onUpdate({ lowCutFilter: !settings.lowCutFilter })}
        />

        <ToggleRow
          id="toggle-ambient"
          label={t.ambientShift}
          description={t.ambientShiftDesc}
          checked={settings.ambientShift}
          accent={accent}
          onChange={() => onUpdate({ ambientShift: !settings.ambientShift })}
        />

        <ToggleRow
          id="toggle-monitor"
          label={t.liveMonitor}
          description={t.liveMonitorDesc}
          checked={settings.monitorMic}
          accent={accent}
          onChange={() => onUpdate({ monitorMic: !settings.monitorMic })}
        />
      </section>

      {onResetSettings && (
        <section className="bg-[#202224] border border-white/[0.09] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-[#f4f5f7] flex items-center gap-2">
              <RotateCcw className="w-4 h-4 shrink-0" style={{ color: accent }} />
              <span>{getExtraUiCopy(settings.language).restoreDefaultsTitle}</span>
            </h2>
            <p className="text-xs text-[#a1a7b3] leading-relaxed">
              {getExtraUiCopy(settings.language).restoreDefaultsDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={onResetSettings}
            className="inline-flex items-center justify-center gap-2 px-4 min-h-[42px] rounded-xl text-xs font-extrabold text-[#101316] whitespace-nowrap shrink-0 hover:brightness-110 transition-all"
            style={{ backgroundColor: accent }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{getExtraUiCopy(settings.language).restoreDefaultsBtn}</span>
          </button>
        </section>
      )}

      {/* Radio-Button Picker Dialog for Echo Volume / Echo Delay */}
      {echoPicker && (
        <div
          className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="echo-picker-title"
          onClick={() => setEchoPicker(null)}
        >
          <div
            dir="ltr"
            className="w-full max-w-[330px] rounded-md bg-[#232629] border border-white/[0.1] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="px-5 py-3.5 border-b-2"
              style={{ borderColor: accent }}
            >
              <h2
                id="echo-picker-title"
                className="text-[19px] font-medium tracking-tight"
                style={{ color: accent }}
              >
                {pickerTitle}
              </h2>
            </div>

            <div className="divide-y divide-white/[0.08] max-h-[72vh] overflow-y-auto" role="radiogroup" aria-label={pickerTitle}>
              {pickerOptions.map((val) => {
                const isSelected = Math.abs(pickerSelected - val) < 0.01;
                const isDefault = Math.abs(pickerDefault - val) < 0.01;
                const label =
                  echoPicker === 'volume'
                    ? `${Math.round(val * 100)}%`
                    : `${val.toFixed(1)} ${getExtraUiCopy(settings.language).secondsUnit}`;
                return (
                  <button
                    key={val}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                      onUpdate(
                        echoPicker === 'volume' ? { echoVolume: val } : { echoDelay: val },
                      );
                      setEchoPicker(null);
                    }}
                    className="w-full px-5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.06] active:bg-white/[0.1] transition-colors focus:outline-none focus-visible:bg-white/[0.08]"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="text-[15px] font-medium text-[#f4f5f7] tabular-nums">
                        {label}
                      </span>
                      {isDefault && (
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider"
                          style={{
                            backgroundColor: `${accent}24`,
                            color: accent,
                          }}
                        >
                          {getExtraUiCopy(settings.language).defaultBadge}
                        </span>
                      )}
                    </span>

                    <span
                      className="w-[21px] h-[21px] rounded-full border-2 flex items-center justify-center shrink-0 transition-all"
                      style={
                        isSelected
                          ? {
                              borderColor: accent,
                              boxShadow: `0 0 10px ${accent}66`,
                            }
                          : { borderColor: 'rgba(255,255,255,0.38)' }
                      }
                    >
                      {isSelected && (
                        <span
                          className="w-[10px] h-[10px] rounded-full"
                          style={{ backgroundColor: accent }}
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setEchoPicker(null)}
              className="w-full py-3 border-t border-white/[0.1] text-center text-[15px] font-medium text-[#f4f5f7] hover:bg-white/[0.06] active:bg-white/[0.1] transition-colors"
            >
              {t.cancel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
