import React from 'react';
import { Check, Lock, X } from 'lucide-react';
import type { AppLanguage, PresetItem, UserTier } from '../types';
import { ALL_PRESETS, PRESET_GROUPS, isVoiceChangerPreset } from '../data/presets';
import { getTranslations } from '../utils/i18n';
import {
  type AccessPlan,
  countUnlockedPresetsForPlan,
  getMinimumPlanForPreset,
  getPlanMeta,
  isPresetUnlockedForPlan,
} from '../utils/planAccess';

interface PresetPickerModalProps {
  open: boolean;
  selectedId: string;
  tier: UserTier;
  activePlan?: AccessPlan;
  isAdmin: boolean;
  voiceChangersEnabled: boolean;
  accent: string;
  language: AppLanguage;
  onClose: () => void;
  onSelect: (preset: PresetItem) => void;
  onOpenPlans: () => void;
}

export const PresetPickerModal: React.FC<PresetPickerModalProps> = ({
  open,
  selectedId,
  tier,
  activePlan,
  isAdmin,
  voiceChangersEnabled,
  accent,
  language,
  onClose,
  onSelect,
  onOpenPlans,
}) => {
  if (!open) return null;
  const t = getTranslations(language);
  const useHiGroup = language === 'hi' || language === 'ne';
  const resolvedPlan: AccessPlan = activePlan ?? (isAdmin ? 'lifetime' : tier === 'pro' ? '1m' : tier);
  const unlockedCount = countUnlockedPresetsForPlan(resolvedPlan, isAdmin);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preset-picker-title"
    >
      <div className="w-full max-w-lg max-h-[86vh] flex flex-col rounded-3xl bg-[#202224] border border-white/[0.12] overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <div>
            <h2 id="preset-picker-title" className="text-base font-bold text-[#f4f5f7]">
              {t.studioPresetsTitle} ({unlockedCount}/{ALL_PRESETS.length})
            </h2>
            <p className="text-[11px] text-[#a1a7b3] mt-0.5">{t.presetPickerSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 min-h-[38px] min-w-[38px] rounded-lg hover:bg-white/[0.08] text-[#a1a7b3] hover:text-[#f4f5f7] flex items-center justify-center"
            aria-label="Close presets"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
          {PRESET_GROUPS.map((group) => {
            const groupLabel = useHiGroup && group.labelHi ? group.labelHi : group.label;
            const visibleItems = group.items.filter((item) => {
              const full: PresetItem = { ...item, group: group.label };
              if (!voiceChangersEnabled && isVoiceChangerPreset(full) && !isAdmin) {
                return false;
              }
              return true;
            });
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.label}>
                <div className="px-5 py-2 bg-[#16181a] text-xs font-bold text-[#b4bac4] flex items-center justify-between">
                  <span>{groupLabel}</span>
                  <span className="text-[11px] font-mono-tabular text-[#7c828f]">
                    {visibleItems.length}
                  </span>
                </div>
                {visibleItems.map((item) => {
                  const full: PresetItem = { ...item, group: group.label };
                  const unlocked = isPresetUnlockedForPlan(full, resolvedPlan, isAdmin);
                  const minPlan = getMinimumPlanForPreset(full.id);
                  const minBadge =
                    minPlan === 'free' ? t.freeLoginLabel : getPlanMeta(minPlan).shortBadge;
                  const active = full.id === selectedId;
                  return (
                    <button
                      key={full.id}
                      type="button"
                      onClick={() => {
                        if (!unlocked) {
                          onClose();
                          onOpenPlans();
                          return;
                        }
                        onSelect(full);
                        onClose();
                      }}
                      className="w-full px-5 py-3.5 min-h-[54px] flex items-center justify-between text-start hover:bg-white/[0.05] transition-colors gap-3"
                    >
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-medium truncate ${
                            unlocked ? 'text-[#f4f5f7]' : 'text-[#a1a7b3]'
                          }`}
                        >
                          {full.name}
                        </div>
                        <div className="text-[11px] text-[#7c828f] mt-0.5 truncate" dir="ltr">
                          {full.description ||
                            (full.id === 'original'
                              ? 'Clean dry voice · no effects'
                              : `Delay ${full.delay.toFixed(2)}s · Mix ${Math.round(full.echoMix * 100)}%`)}
                        </div>
                      </div>

                      {!unlocked ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 shrink-0">
                          <Lock className="w-3.5 h-3.5" />
                          <span>{minBadge}</span>
                        </span>
                      ) : active ? (
                        <Check className="w-4 h-4 shrink-0" style={{ color: accent }} />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        <div className="px-5 py-3.5 bg-[#16181a] border-t border-white/[0.08] flex items-center justify-between gap-3">
          <span className="text-xs text-[#a1a7b3]">{t.presetPickerFooter}</span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPlans();
            }}
            className="text-xs font-bold whitespace-nowrap shrink-0 hover:underline"
            style={{ color: accent }}
          >
            {t.viewPlans}
          </button>
        </div>
      </div>
    </div>
  );
};
