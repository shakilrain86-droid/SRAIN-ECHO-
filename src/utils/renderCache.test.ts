import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS } from '../data/presets';
import type { UserPermissions } from '../types';
import {
  buildAudioSettingsSignature,
  buildDecodedCacheKey,
  buildExportCacheKey,
  buildRenderCacheKey,
} from './renderCache';

const PERMS: UserPermissions = {
  echoAllowed: true,
  mp3Allowed: true,
  voiceChangersAllowed: true,
};

const REC = {
  id: 'imp_12345',
  arrayBuffer: new ArrayBuffer(1024),
};

test('Original render cache key stays identical even when echo settings change', () => {
  const k1 = buildRenderCacheKey(REC, 'original', 'original', DEFAULT_SETTINGS, PERMS);
  const k2 = buildRenderCacheKey(
    REC,
    'basic_echo',
    'original',
    { ...DEFAULT_SETTINGS, echoVolume: 0.9, echoDelay: 0.8, reverb: true },
    PERMS,
  );
  assert.equal(k1, k2);
  assert.ok(k1.endsWith('|original|dry'));
});

test('Effect render cache key updates when preset or audio DSP settings change', () => {
  const baseKey = buildRenderCacheKey(REC, 'basic_echo', 'effect', DEFAULT_SETTINGS, PERMS);
  const diffPresetKey = buildRenderCacheKey(REC, 'golden_hall', 'effect', DEFAULT_SETTINGS, PERMS);
  const diffEchoKey = buildRenderCacheKey(
    REC,
    'basic_echo',
    'effect',
    { ...DEFAULT_SETTINGS, echoDelay: 0.6 },
    PERMS,
  );
  const diffLangKey = buildRenderCacheKey(
    REC,
    'basic_echo',
    'effect',
    { ...DEFAULT_SETTINGS, language: 'hi' },
    PERMS,
  );

  assert.notEqual(baseKey, diffPresetKey);
  assert.notEqual(baseKey, diffEchoKey);
  assert.equal(baseKey, diffLangKey, 'UI language must not invalidate audio render cache');
});

test('export and decoded cache keys stay distinct per recording size and format', () => {
  const dec1 = buildDecodedCacheKey(REC);
  const dec2 = buildDecodedCacheKey({ id: 'imp_12345', arrayBuffer: new ArrayBuffer(2048) });
  assert.notEqual(dec1, dec2);

  const sig = buildAudioSettingsSignature(DEFAULT_SETTINGS, PERMS);
  assert.ok(sig.length > 0);

  const renderKey = buildRenderCacheKey(REC, 'basic_echo', 'effect', DEFAULT_SETTINGS, PERMS);
  assert.notEqual(
    buildExportCacheKey(renderKey, 'mp3'),
    buildExportCacheKey(renderKey, 'wav'),
  );
});
