import type { ExportFormat, ExportMode, PresetItem } from '../types';

export function sanitizeFilename(name: string): string {
  const cleaned = String(name || 'SRAIN_Recording')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'SRAIN_Recording';
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatBytes(bytes: number): string {
  const safe = Math.max(0, Number.isFinite(bytes) ? bytes : 0);
  if (safe < 1024) return `${Math.round(safe)} B`;
  if (safe < 1024 * 1024) return `${(safe / 1024).toFixed(1)} KB`;
  return `${(safe / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDateTime(timestamp: number): string {
  const safe = Number.isFinite(timestamp) && timestamp > 0 ? timestamp : Date.now();
  const d = new Date(safe);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = String(d.getDate()).padStart(2, '0');
  const mon = months[d.getMonth()] || 'Jan';
  const year = d.getFullYear();
  let hours = d.getHours();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const mins = String(d.getMinutes()).padStart(2, '0');
  return `${day} ${mon} ${year} · ${String(hours).padStart(2, '0')}:${mins} ${ampm}`;
}

export function buildTimestampedTakeName(timestamp: number): string {
  const safe = Number.isFinite(timestamp) && timestamp > 0 ? timestamp : Date.now();
  const d = new Date(safe);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `SRAIN_${yyyy}-${mm}-${dd}_${hh}-${min}-${ss}`;
}

export function buildExportFilename(
  recName: string,
  presetId: string,
  format: ExportFormat,
  mode: ExportMode,
): string {
  const base = sanitizeFilename(recName);
  const suffix = mode === 'original' ? 'original' : sanitizeFilename(presetId || 'echo');
  const ext = format === 'mp3' ? 'mp3' : 'wav';
  return `${base}_${suffix}.${ext}`;
}

export function calculatePresetTailSeconds(
  preset: PresetItem,
  options: {
    mode: ExportMode;
    echoEnabled: boolean;
    reverbEnabled: boolean;
    customDelay?: number;
  },
): number {
  if (options.mode === 'original' || preset.id === 'original') {
    return 0;
  }

  let tail = 0;
  if (options.echoEnabled && preset.echoMix > 0) {
    const delay = Math.max(0.05, Math.min(0.85, options.customDelay ?? preset.delay ?? 0.2));
    const feedback = Math.max(0, Math.min(0.6, preset.feedback || 0.2));
    // Estimate repeats until echo falls below ~2% (-34dB)
    const repeats = feedback > 0.01 ? Math.ceil(Math.log(0.02) / Math.log(feedback)) : 1;
    const boundedRepeats = Math.max(2, Math.min(8, repeats));
    tail = Math.max(tail, delay * boundedRepeats);
  }

  if (options.reverbEnabled && preset.reverb > 0) {
    tail = Math.max(tail, 1.45);
  }

  return Math.min(4.0, Number(tail.toFixed(2)));
}

export function estimateExportSizeBytes(
  durationSec: number,
  format: ExportFormat,
  tailSec = 0,
  channels = 2,
  sampleRate = 44100,
): number {
  const totalSec = Math.max(0.5, durationSec + Math.max(0, tailSec));
  if (format === 'mp3') {
    // 128 kbps = 16,000 bytes/second
    return Math.ceil(totalSec * 16000);
  }
  return 44 + Math.ceil(totalSec * sampleRate * channels * 2);
}

export function normalizePeakChannels(
  channels: Float32Array[],
  targetPeak = 0.94,
): Float32Array[] {
  let maxAbs = 0;
  for (const ch of channels) {
    for (let i = 0; i < ch.length; i += 1) {
      const val = Math.abs(ch[i] || 0);
      if (val > maxAbs) maxAbs = val;
    }
  }

  if (maxAbs <= 0 || maxAbs <= targetPeak) {
    return channels;
  }

  const gain = targetPeak / maxAbs;
  return channels.map((ch) => {
    const out = new Float32Array(ch.length);
    for (let i = 0; i < ch.length; i += 1) {
      out[i] = (ch[i] || 0) * gain;
    }
    return out;
  });
}

export function computeEffectivePitch(presetPitch: number, voiceSize = 0): number {
  const safeBase = Number.isFinite(presetPitch) && presetPitch > 0 ? presetPitch : 1.0;
  // Positive voiceSize = larger/deeper voice (lower pitch), negative = smaller/higher
  const sizeOffset = Math.max(-6, Math.min(6, voiceSize || 0)) * -0.04;
  return Number(Math.max(0.72, Math.min(1.55, safeBase + sizeOffset)).toFixed(3));
}

export function computeEffectiveThickness(presetThickness = 0, userThickness = 0): number {
  const combined = (presetThickness || 0) + (userThickness || 0);
  return Math.max(-10, Math.min(10, Math.round(combined)));
}

/**
 * Smooth downward noise gate to suppress low hiss/room noise between spoken phrases
 * without cutting off quiet word endings.
 */
export function applySoftNoiseGate(
  samples: Float32Array,
  threshold = 0.013,
  floorGain = 0.08,
): Float32Array {
  const out = new Float32Array(samples.length);
  let env = 0;
  const attack = 0.11;
  const release = 0.0018;
  for (let i = 0; i < samples.length; i += 1) {
    const abs = Math.abs(samples[i] || 0);
    env = abs > env ? env + (abs - env) * attack : env + (abs - env) * release;
    const gateGain =
      env >= threshold
        ? 1.0
        : floorGain + (1 - floorGain) * Math.pow(Math.max(0, env / threshold), 1.8);
    out[i] = (samples[i] || 0) * gateGain;
  }
  return out;
}

/**
 * Radio / Broadcast smooth auto-leveler: brings quiet words up and gently reins in
 * loud peaks so the overall voice line sounds even, warm, and professional.
 */
export function applyBroadcastAutoLevel(
  channels: Float32Array[],
  targetRms = 0.19,
  maxGain = 3.2,
): Float32Array[] {
  if (channels.length === 0 || channels[0].length === 0) return channels;
  const numSamples = channels[0].length;
  let sumSq = 0;
  for (let i = 0; i < numSamples; i += 1) {
    let mono = 0;
    for (let c = 0; c < channels.length; c += 1) mono += channels[c][i] || 0;
    mono /= channels.length;
    sumSq += mono * mono;
  }
  const rms = Math.sqrt(sumSq / numSamples);
  if (rms < 0.002) return channels;

  const makeup = Math.max(0.55, Math.min(maxGain, targetRms / rms));
  const softKnee = 0.72;
  const out = channels.map((ch) => {
    const res = new Float32Array(ch.length);
    for (let i = 0; i < ch.length; i += 1) {
      const x = (ch[i] || 0) * makeup;
      const ax = Math.abs(x);
      if (ax <= softKnee) {
        res[i] = x;
      } else {
        // Gentle tanh-like saturation ceiling so loud parts stay silky without clipping
        const excess = ax - softKnee;
        const compressed = softKnee + (1 - softKnee) * Math.tanh(excess / (1 - softKnee));
        res[i] = Math.sign(x) * Math.min(0.95, compressed);
      }
    }
    return res;
  });

  return normalizePeakChannels(out, 0.94);
}

export function floatToInt16(samples: Float32Array): Int16Array {
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i] || 0));
    pcm[i] = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
  }
  return pcm;
}

export function encodePcmToWav(channels: Float32Array[], sampleRate: number): ArrayBuffer {
  const safeChannels = channels.length > 0 ? channels.slice(0, 2) : [new Float32Array(0)];
  const numChannels = safeChannels.length;
  const numSamples = safeChannels[0].length;
  const safeRate = Math.max(8000, Math.round(sampleRate || 44100));
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numSamples * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format = 1
  view.setUint16(22, numChannels, true);
  view.setUint32(24, safeRate, true);
  view.setUint32(28, safeRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // bits per sample
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i += 1) {
    for (let ch = 0; ch < numChannels; ch += 1) {
      const sample = Math.max(-1, Math.min(1, safeChannels[ch][i] || 0));
      const int16 = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      view.setInt16(offset, int16, true);
      offset += 2;
    }
  }

  return buffer;
}

export function isValidWavBuffer(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 44) return false;
  const view = new DataView(buffer);
  const readTag = (start: number) =>
    String.fromCharCode(
      view.getUint8(start),
      view.getUint8(start + 1),
      view.getUint8(start + 2),
      view.getUint8(start + 3),
    );
  const riff = readTag(0);
  const wave = readTag(8);
  const fmt = readTag(12);
  const data = readTag(36);
  const audioFormat = view.getUint16(20, true);
  const chunkSize = view.getUint32(4, true);
  return (
    riff === 'RIFF' &&
    wave === 'WAVE' &&
    fmt === 'fmt ' &&
    data === 'data' &&
    audioFormat === 1 &&
    chunkSize === buffer.byteLength - 8
  );
}

export function computeWaveformPeaks(samples: Float32Array, bars = 48): number[] {
  const safeBars = Math.max(8, Math.min(128, bars));
  if (samples.length === 0) return new Array(safeBars).fill(0.12);

  const blockSize = Math.max(1, Math.floor(samples.length / safeBars));
  const peaks: number[] = [];
  let maxPeak = 0.001;

  for (let b = 0; b < safeBars; b += 1) {
    const start = b * blockSize;
    const end = Math.min(samples.length, start + blockSize);
    let peak = 0;
    for (let i = start; i < end; i += 1) {
      const abs = Math.abs(samples[i] || 0);
      if (abs > peak) peak = abs;
    }
    peaks.push(peak);
    if (peak > maxPeak) maxPeak = peak;
  }

  return peaks.map((p) => Number(Math.max(0.08, Math.min(1, p / maxPeak)).toFixed(2)));
}

export function buildSocialCaption(
  recName: string,
  presetName: string,
  durationSec: number,
): string {
  return `Recorded with SRAIN ECHO (${presetName} · ${formatDuration(durationSec)}) — ${recName} #SRAINECHO #VoiceStudio #Audio`;
}

/**
 * Generates a short musical/vocal-like harmonic phrase so users can immediately
 * test Original vs Echo playback, WAV/MP3 downloads, and social sharing even without a mic.
 */
export function createDemoToneChannels(durationSec = 4.2, sampleRate = 44100): Float32Array[] {
  const totalSamples = Math.max(1, Math.floor(durationSec * sampleRate));
  const mono = new Float32Array(totalSamples);

  const syllables: Array<{ start: number; end: number; f0: number; gain: number }> = [
    { start: 0.12, end: 0.48, f0: 220, gain: 0.52 },
    { start: 0.58, end: 0.96, f0: 262, gain: 0.58 },
    { start: 1.08, end: 1.48, f0: 294, gain: 0.62 },
    { start: 1.62, end: 2.15, f0: 330, gain: 0.66 },
    { start: 2.42, end: 2.86, f0: 262, gain: 0.54 },
    { start: 2.98, end: 3.42, f0: 220, gain: 0.58 },
    { start: 3.55, end: 3.92, f0: 196, gain: 0.48 },
  ];

  for (const s of syllables) {
    const startIdx = Math.floor(s.start * sampleRate);
    const endIdx = Math.min(totalSamples, Math.floor(s.end * sampleRate));
    const len = Math.max(1, endIdx - startIdx);

    for (let i = 0; i < len; i += 1) {
      const t = i / sampleRate;
      const progress = i / len;
      const attack = Math.min(1, progress / 0.14);
      const release = Math.min(1, (1 - progress) / 0.28);
      const env = Math.sin((attack * Math.PI) / 2) * Math.sin((release * Math.PI) / 2);
      const vibrato = 1 + 0.008 * Math.sin(2 * Math.PI * 5.2 * t);
      const freq = s.f0 * vibrato;
      // Rich vocal-formant-like harmonic stack
      const wave =
        0.58 * Math.sin(2 * Math.PI * freq * t) +
        0.24 * Math.sin(2 * Math.PI * freq * 2 * t) +
        0.12 * Math.sin(2 * Math.PI * freq * 3 * t) +
        0.06 * Math.sin(2 * Math.PI * freq * 4 * t);
      mono[startIdx + i] += wave * env * s.gain;
    }
  }

  return normalizePeakChannels([mono], 0.85);
}
