import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyBroadcastAutoLevel,
  applySoftNoiseGate,
  buildExportFilename,
  buildSocialCaption,
  buildTimestampedTakeName,
  calculatePresetTailSeconds,
  computeEffectivePitch,
  computeEffectiveThickness,
  computeWaveformPeaks,
  createDemoToneChannels,
  encodePcmToWav,
  estimateExportSizeBytes,
  floatToInt16,
  formatBytes,
  formatDateTime,
  formatDuration,
  isValidWavBuffer,
  normalizePeakChannels,
  sanitizeFilename,
} from './audioExport';
import {
  ALL_PRESETS,
  countUnlockedPresets,
  getPresetById,
  isPresetUnlockedForTier,
  isVoiceChangerPreset,
} from '../data/presets';

test('encodePcmToWav produces valid RIFF/WAVE 16-bit PCM header and byte length', () => {
  const left = new Float32Array([0, 0.5, -0.5, 1.5, -1.5]);
  const right = new Float32Array([0, -0.25, 0.25, 0.8, -0.8]);
  const wav = encodePcmToWav([left, right], 44100);

  assert.equal(wav.byteLength, 44 + 5 * 2 * 2);
  assert.equal(isValidWavBuffer(wav), true);

  const view = new DataView(wav);
  assert.equal(view.getUint16(20, true), 1); // PCM
  assert.equal(view.getUint16(22, true), 2); // Stereo
  assert.equal(view.getUint32(24, true), 44100);
  assert.equal(view.getUint16(34, true), 16); // 16-bit
  assert.equal(view.getInt16(44 + 3 * 4, true), 0x7fff);
  assert.equal(view.getInt16(44 + 4 * 4, true), -0x8000);
});

test('isValidWavBuffer rejects non-WAV bytes such as WebM headers', () => {
  const fakeWebm = new Uint8Array(64);
  fakeWebm.set([0x1a, 0x45, 0xdf, 0xa3], 0);
  assert.equal(isValidWavBuffer(fakeWebm.buffer), false);
});

test('normalizePeakChannels scales clipping signals cleanly without altering quiet audio', () => {
  const loud = normalizePeakChannels([new Float32Array([0, 1.8, -0.9])], 0.9);
  assert.ok(Math.abs(loud[0][1] - 0.9) < 0.0001);
  assert.ok(Math.abs(loud[0][2] - -0.45) < 0.0001);

  const quiet = normalizePeakChannels([new Float32Array([0, 0.3, -0.2])], 0.9);
  assert.ok(Math.abs(quiet[0][1] - 0.3) < 0.0001);
});

test('voice shaping helpers clamp pitch and thickness within safe studio bounds', () => {
  assert.equal(computeEffectivePitch(1.0, 0), 1.0);
  assert.ok(computeEffectivePitch(1.0, 5) < 1.0); // Larger/deeper
  assert.ok(computeEffectivePitch(1.0, -5) > 1.0); // Smaller/higher
  assert.equal(computeEffectivePitch(2.0, -10), 1.55);
  assert.equal(computeEffectivePitch(0.5, 10), 0.72);

  assert.equal(computeEffectiveThickness(4, 3), 7);
  assert.equal(computeEffectiveThickness(8, 8), 10);
  assert.equal(computeEffectiveThickness(-8, -8), -10);
});

test('applySoftNoiseGate reduces silence while preserving louder voice peaks', () => {
  const samples = new Float32Array(1200);
  for (let i = 0; i < 400; i += 1) samples[i] = 0.003; // noise floor
  for (let i = 400; i < 1200; i += 1) samples[i] = 0.4; // speech
  const gated = applySoftNoiseGate(samples, 0.012, 0.25);
  assert.ok(Math.abs(gated[200]) < Math.abs(samples[200]));
  assert.ok(Math.abs(gated[1000] - 0.4) < 0.01);
});

test('applyBroadcastAutoLevel lifts quiet speech smoothly and prevents clipping', () => {
  const quiet = new Float32Array(4000).fill(0.05);
  const leveled = applyBroadcastAutoLevel([quiet], 0.2, 3.0);
  assert.ok(leveled[0][100] > 0.12 && leveled[0][100] <= 0.94);

  const hot = new Float32Array(4000);
  for (let i = 0; i < hot.length; i += 1) hot[i] = Math.sin(i * 0.1) * 1.4;
  const controlled = applyBroadcastAutoLevel([hot], 0.2, 3.0);
  const maxAbs = controlled[0].reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  assert.ok(maxAbs <= 0.95);
});

test('calculatePresetTailSeconds keeps Original dry and reserves tail for Echo/Reverb', () => {
  const original = getPresetById('original');
  const hall = getPresetById('golden_hall');

  assert.equal(
    calculatePresetTailSeconds(original, {
      mode: 'original',
      echoEnabled: true,
      reverbEnabled: true,
    }),
    0,
  );

  assert.equal(
    calculatePresetTailSeconds(hall, {
      mode: 'original',
      echoEnabled: true,
      reverbEnabled: true,
    }),
    0,
  );

  const hallTail = calculatePresetTailSeconds(hall, {
    mode: 'effect',
    echoEnabled: true,
    reverbEnabled: true,
  });
  assert.ok(hallTail >= 1.45 && hallTail <= 4.0);
});

test('filename sanitization and export naming produce accurate .wav and .mp3 filenames', () => {
  assert.equal(sanitizeFilename('  My Song (Live)!  '), 'My_Song_Live');
  assert.equal(buildExportFilename('My Song!', 'basic_echo', 'mp3', 'effect'), 'My_Song_basic_echo.mp3');
  assert.equal(buildExportFilename('My Song!', 'basic_echo', 'wav', 'original'), 'My_Song_original.wav');
});

test('formatting helpers and size estimates return sane values', () => {
  assert.equal(formatDuration(65), '01:05');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(2 * 1024 * 1024), '2.00 MB');

  const mp3Bytes = estimateExportSizeBytes(10, 'mp3', 1);
  const wavBytes = estimateExportSizeBytes(10, 'wav', 1);
  assert.ok(mp3Bytes < wavBytes);
  assert.equal(mp3Bytes, 11 * 16000);
});

test('preset unlock tiers match Guest 2, Free 5, and Pro/Admin all 22 presets', () => {
  assert.equal(ALL_PRESETS.length, 22);
  assert.equal(countUnlockedPresets('guest', false), 2);
  assert.equal(countUnlockedPresets('free', false), 5);
  assert.equal(countUnlockedPresets('pro', false), 22);
  assert.equal(countUnlockedPresets('guest', true), 22);

  assert.equal(isPresetUnlockedForTier(getPresetById('original'), 'guest', false), true);
  assert.equal(isPresetUnlockedForTier(getPresetById('basic_echo'), 'guest', false), true);
  assert.equal(isPresetUnlockedForTier(getPresetById('advanced_studio'), 'guest', false), false);
  assert.equal(isPresetUnlockedForTier(getPresetById('advanced_studio'), 'free', false), true);
  assert.equal(isPresetUnlockedForTier(getPresetById('female_studio_natural'), 'free', false), false);
  assert.equal(isPresetUnlockedForTier(getPresetById('female_studio_natural'), 'pro', false), true);
  assert.equal(isVoiceChangerPreset(getPresetById('female_studio_natural')), true);
  assert.equal(isVoiceChangerPreset(getPresetById('child_boy_voice')), true);
  assert.equal(isVoiceChangerPreset(getPresetById('basic_echo')), false);
});

test('createDemoToneChannels and computeWaveformPeaks generate valid normalized audio', () => {
  const [mono] = createDemoToneChannels(2.0, 16000);
  assert.equal(mono.length, 32000);
  const int16 = floatToInt16(mono);
  assert.equal(int16.length, 32000);

  const peaks = computeWaveformPeaks(mono, 32);
  assert.equal(peaks.length, 32);
  assert.ok(peaks.every((p) => p >= 0.08 && p <= 1));

  const wav = encodePcmToWav([mono], 16000);
  assert.equal(isValidWavBuffer(wav), true);

  const caption = buildSocialCaption('Demo', 'Basic Clean Echo', 4);
  assert.ok(caption.includes('SRAIN ECHO'));
  assert.ok(caption.includes('Basic Clean Echo'));
});

test('formatDateTime and buildTimestampedTakeName produce clear sortable names and labels', () => {
  const ts = new Date(2026, 11, 25, 7, 45, 12).getTime();
  const formatted = formatDateTime(ts);
  assert.equal(formatted, '25 Dec 2026 · 07:45 AM');

  const takeName = buildTimestampedTakeName(ts);
  assert.equal(takeName, 'SRAIN_2026-12-25_07-45-12');

  const basic = getPresetById('basic_echo');
  assert.ok(basic.echoMix >= 0.3);
  assert.ok(basic.delay >= 0.2);
  assert.ok(basic.feedback >= 0.3);
});
