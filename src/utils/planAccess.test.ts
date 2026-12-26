import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_PRESETS, DEFAULT_SETTINGS, getPresetById } from '../data/presets';
import {
  PROGRESSIVE_PRESET_ORDER,
  buildAutoTunedSettingsForPreset,
  buildWindowsShortcutContent,
  countUnlockedPresetsForPlan,
  formatPlanBadge,
  getMinimumPlanForPreset,
  getPlanMeta,
  isPresetUnlockedForPlan,
} from './planAccess';

test('progressive preset order covers every preset uniquely', () => {
  assert.equal(PROGRESSIVE_PRESET_ORDER.length, ALL_PRESETS.length);
  const unique = new Set(PROGRESSIVE_PRESET_ORDER);
  assert.equal(unique.size, ALL_PRESETS.length);
  for (const preset of ALL_PRESETS) {
    assert.ok(unique.has(preset.id), `Missing preset ${preset.id} in progressive order`);
  }
});

test('progressive plan unlock counts match guest -> free -> 1m (50%) -> ... -> lifetime (100%)', () => {
  assert.equal(countUnlockedPresetsForPlan('guest', false), 2);
  assert.equal(countUnlockedPresetsForPlan('free', false), 5);
  assert.equal(countUnlockedPresetsForPlan('1m', false), 11);
  assert.equal(getPlanMeta('1m').percentage, 50);
  assert.equal(countUnlockedPresetsForPlan('2m', false), 14);
  assert.equal(countUnlockedPresetsForPlan('3m', false), 16);
  assert.equal(countUnlockedPresetsForPlan('6m', false), 18);
  assert.equal(countUnlockedPresetsForPlan('1y', false), 20);
  assert.equal(countUnlockedPresetsForPlan('lifetime', false), 22);
  assert.equal(getPlanMeta('lifetime').percentage, 100);
  assert.equal(countUnlockedPresetsForPlan('guest', true), 22);
});

test('minimum required plan lookup matches exact slice boundaries', () => {
  assert.equal(getMinimumPlanForPreset('original'), 'guest');
  assert.equal(getMinimumPlanForPreset('basic_echo'), 'guest');
  assert.equal(getMinimumPlanForPreset('podcast_pro'), 'free');
  assert.equal(getMinimumPlanForPreset('golden_hall'), '1m');
  assert.equal(getMinimumPlanForPreset('broadcast_studio'), '2m');
  assert.equal(getMinimumPlanForPreset('male_deep_broadcast'), '3m');
  assert.equal(getMinimumPlanForPreset('female_studio_natural'), '6m');
  assert.equal(getMinimumPlanForPreset('child_boy_voice'), '1y');
  assert.equal(getMinimumPlanForPreset('echo_giant'), 'lifetime');
  assert.equal(isPresetUnlockedForPlan(getPresetById('golden_hall'), '1m', false), true);
  assert.equal(isPresetUnlockedForPlan(getPresetById('echo_giant'), '1y', false), false);
  assert.equal(isPresetUnlockedForPlan(getPresetById('echo_giant'), 'lifetime', false), true);
});

test('formatPlanBadge exposes percentages cleanly for Pro tiers and Admin', () => {
  assert.equal(formatPlanBadge('guest', false), 'GUEST');
  assert.equal(formatPlanBadge('free', false), 'FREE');
  assert.equal(formatPlanBadge('1m', false), 'PRO 1M · 50%');
  assert.equal(formatPlanBadge('lifetime', false), 'PRO LIFE · 100%');
  assert.equal(formatPlanBadge('free', true), 'ADMIN · 100%');
});

test('buildAutoTunedSettingsForPreset auto-tunes knobs while preserving language and format', () => {
  const custom = { ...DEFAULT_SETTINGS, language: 'hi' as const, exportFormat: 'wav' as const };
  const origPatch = buildAutoTunedSettingsForPreset(getPresetById('original'), custom);
  assert.equal(origPatch.echoEnabled, false);
  assert.equal(origPatch.noiseSuppression, false);
  assert.equal(origPatch.reverb, false);
  assert.equal('language' in origPatch, false);
  assert.equal('exportFormat' in origPatch, false);

  const basicPatch = buildAutoTunedSettingsForPreset(getPresetById('basic_echo'), custom);
  assert.equal(basicPatch.echoEnabled, true);
  assert.equal(basicPatch.echoVolume, 0.3);
  assert.equal(basicPatch.echoDelay, 0.2);
  assert.equal(basicPatch.noiseSuppression, true);
  assert.equal(basicPatch.lowCutFilter, true);

  const hallPatch = buildAutoTunedSettingsForPreset(getPresetById('golden_hall'), custom);
  assert.equal(hallPatch.echoVolume, 0.3);
  assert.equal(hallPatch.echoDelay, 0.3);
  assert.equal(hallPatch.reverb, true);
  assert.equal(hallPatch.voiceThickness, 2);
});

test('buildWindowsShortcutContent creates a valid Windows .url shortcut', () => {
  const content = buildWindowsShortcutContent('https://example.com/');
  assert.match(content, /^\[InternetShortcut\]\r\n/);
  assert.match(content, /URL=https:\/\/example\.com\/\r\n/);
  assert.match(content, /IconFile=https:\/\/example\.com\/favicon-64x64\.png\r\n/);
});
