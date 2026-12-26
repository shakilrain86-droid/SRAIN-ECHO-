import type { AppSettings, PlanType, PresetItem, UserTier } from '../types';
import { ALL_PRESETS } from '../data/presets';

export type AccessPlan = PlanType | 'guest';

export interface PlanProgressMeta {
  plan: AccessPlan;
  label: string;
  shortBadge: string;
  unlockedCount: number;
  percentage: number;
  tier: UserTier;
}

/**
 * Progressive preset unlock order across all 22 presets.
 * Preserves the exact starter contract:
 *  - guest: first 2 presets ('original', 'basic_echo')
 *  - free:  first 5 presets ('original', 'basic_echo', 'advanced_studio', 'studio_vocal', 'podcast_pro')
 *  - 1m:    50% (11/22)
 *  - 2m:    64% (14/22)
 *  - 3m:    73% (16/22)
 *  - 6m:    82% (18/22)
 *  - 1y:    91% (20/22)
 *  - lifetime: 100% (22/22)
 */
export const PROGRESSIVE_PRESET_ORDER: string[] = [
  // Guest (2)
  'original',
  'basic_echo',
  // Free Gmail (5 total)
  'advanced_studio',
  'studio_vocal',
  'podcast_pro',
  // 1 Month — 50% (11 total)
  'warm_room',
  'golden_hall',
  'slapback',
  'warm_radio',
  'yt_creator',
  'male_warm_narrator',
  // 2 Months — 64% (14 total)
  'concert_hall',
  'broadcast_studio',
  'male_crisp_young',
  // 3 Months — 73% (16 total)
  'documentary_narrator',
  'male_deep_broadcast',
  // 6 Months — 82% (18 total)
  'female_studio_natural',
  'female_soft_warm',
  // 1 Year — 91% (20 total)
  'female_bright_host',
  'child_boy_voice',
  // Lifetime — 100% (22 total)
  'child_girl_voice',
  'echo_giant',
];

export const PLAN_ORDER: AccessPlan[] = [
  'guest',
  'free',
  '1m',
  '2m',
  '3m',
  '6m',
  '1y',
  'lifetime',
];

const PLAN_CONFIG: Record<AccessPlan, { label: string; shortBadge: string; count: number; tier: UserTier }> = {
  guest: { label: 'Guest', shortBadge: 'GUEST', count: 2, tier: 'guest' },
  free: { label: 'Free Gmail', shortBadge: 'FREE', count: 5, tier: 'free' },
  '1m': { label: '1 Month', shortBadge: '1M', count: 11, tier: 'pro' },
  '2m': { label: '2 Months', shortBadge: '2M', count: 14, tier: 'pro' },
  '3m': { label: '3 Months', shortBadge: '3M', count: 16, tier: 'pro' },
  '6m': { label: '6 Months', shortBadge: '6M', count: 18, tier: 'pro' },
  '1y': { label: '1 Year', shortBadge: '1Y', count: 20, tier: 'pro' },
  lifetime: { label: 'Lifetime', shortBadge: 'LIFE', count: ALL_PRESETS.length, tier: 'pro' },
};

export const PLAN_PROGRESS_LIST: PlanProgressMeta[] = PLAN_ORDER.map((plan) => getPlanMeta(plan));

export function getPlanMeta(plan: AccessPlan): PlanProgressMeta {
  const cfg = PLAN_CONFIG[plan] || PLAN_CONFIG.guest;
  const total = Math.max(1, ALL_PRESETS.length);
  const unlockedCount = Math.min(total, cfg.count);
  const percentage = Math.round((unlockedCount / total) * 100);
  return {
    plan,
    label: cfg.label,
    shortBadge: cfg.shortBadge,
    unlockedCount,
    percentage,
    tier: cfg.tier,
  };
}

export function getUnlockedPresetIdsForPlan(
  plan: AccessPlan,
  isAdmin: boolean,
): Set<string> {
  if (isAdmin || plan === 'lifetime') {
    return new Set(ALL_PRESETS.map((p) => p.id));
  }
  const meta = getPlanMeta(plan);
  const ordered = PROGRESSIVE_PRESET_ORDER.slice(0, meta.unlockedCount);
  const set = new Set(ordered);
  // Ensure any unlisted presets default safely only when lifetime/admin
  return set;
}

export function isPresetUnlockedForPlan(
  preset: PresetItem,
  plan: AccessPlan,
  isAdmin: boolean,
): boolean {
  if (isAdmin || plan === 'lifetime') return true;
  return getUnlockedPresetIdsForPlan(plan, false).has(preset.id);
}

export function countUnlockedPresetsForPlan(
  plan: AccessPlan,
  isAdmin: boolean,
): number {
  if (isAdmin || plan === 'lifetime') return ALL_PRESETS.length;
  return ALL_PRESETS.filter((p) => isPresetUnlockedForPlan(p, plan, false)).length;
}

export function getMinimumPlanForPreset(presetId: string): AccessPlan {
  const idx = PROGRESSIVE_PRESET_ORDER.indexOf(presetId);
  if (idx === -1) return 'lifetime';
  for (const plan of PLAN_ORDER) {
    if (idx < PLAN_CONFIG[plan].count) {
      return plan;
    }
  }
  return 'lifetime';
}

export function formatPlanBadge(plan: AccessPlan, isAdmin = false): string {
  if (isAdmin) return 'ADMIN · 100%';
  const meta = getPlanMeta(plan);
  if (plan === 'guest' || plan === 'free') return meta.shortBadge;
  return `PRO ${meta.shortBadge} · ${meta.percentage}%`;
}

function snapEchoStep(raw: number, fallback: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return fallback;
  const clamped = Math.max(0.1, Math.min(0.9, raw));
  return Math.round(clamped * 10) / 10;
}

/**
 * Automatically tunes studio settings whenever the user picks any preset,
 * preserving their chosen language, exportFormat, recordMode, and live monitor state.
 */
export function buildAutoTunedSettingsForPreset(
  preset: PresetItem,
  current: AppSettings,
): Partial<AppSettings> {
  if (preset.id === 'original') {
    return {
      selectedPresetId: preset.id,
      echoEnabled: false,
      reverb: false,
      warmth: false,
      broadcastLeveler: false,
      noiseSuppression: false,
      lowCutFilter: false,
      voiceThickness: 0,
      voiceSize: 0,
    };
  }

  const isBroadcast =
    preset.eq === 'radio' ||
    preset.id === 'podcast_pro' ||
    preset.id === 'broadcast_studio' ||
    preset.id === 'warm_radio' ||
    preset.id === 'documentary_narrator';

  const isEchoRich =
    preset.id === 'basic_echo' ||
    preset.id === 'advanced_studio' ||
    preset.id === 'warm_room' ||
    preset.id === 'golden_hall' ||
    preset.id === 'concert_hall' ||
    preset.id === 'echo_giant';

  return {
    selectedPresetId: preset.id,
    echoEnabled: preset.echoMix > 0,
    echoVolume: snapEchoStep(preset.echoMix, current.echoVolume || 0.3),
    echoDelay: snapEchoStep(preset.delay, current.echoDelay || 0.2),
    reverb: preset.reverb >= 0.04 || isEchoRich,
    warmth: preset.eq !== 'flat',
    broadcastLeveler: isBroadcast || isEchoRich || preset.echoMix <= 0.14,
    noiseSuppression: true,
    lowCutFilter: true,
    voiceThickness: typeof preset.voiceThickness === 'number' ? preset.voiceThickness : 0,
    voiceSize: 0,
  };
}

/**
 * Generates a real Windows .url desktop shortcut file pointing to the app origin.
 */
export function buildWindowsShortcutContent(origin: string): string {
  const cleanOrigin = (origin || 'https://srain-echo.app').replace(/\/+$/, '');
  return [
    '[InternetShortcut]',
    `URL=${cleanOrigin}/`,
    `IconFile=${cleanOrigin}/favicon-64x64.png`,
    'IconIndex=0',
    '',
  ].join('\r\n');
}
