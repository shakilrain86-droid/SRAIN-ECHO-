/**
 * Pure DSP math helpers for the Studio stereo peak meters and frequency spectrum visualizer.
 * Decoupled from DOM/Canvas/Web Audio so every calculation is deterministic and unit-tested.
 */

export interface ChannelMeterSnapshot {
  /** Root-mean-square normalized level [0..1] */
  rms: number;
  /** Instantaneous absolute peak amplitude [0..1] */
  peak: number;
  /** Peak level in decibels relative to full scale [-60..0] */
  db: number;
  /** True when instantaneous peak hits or exceeds digital clip threshold */
  isClip: boolean;
}

export interface LiveVisualizerFrame {
  left: ChannelMeterSnapshot;
  right: ChannelMeterSnapshot;
  /** Logarithmic voice-weighted spectrum bars normalized [0..1] */
  spectrum: Float32Array;
  /** Source state for subtle visual cues */
  mode: 'idle' | 'recording' | 'playing';
}

export interface PeakHoldState {
  value: number;
  holdFrames: number;
}

export const MIN_METER_DB = -60;
export const CLIP_PEAK_THRESHOLD = 0.98;
export const DEFAULT_SPECTRUM_BARS = 24;

/** Converts linear sample amplitude [0..1+] to dBFS clamped within [minDb..0]. */
export function linearToDb(linear: number, minDb = MIN_METER_DB): number {
  if (!Number.isFinite(linear) || linear <= 0) return minDb;
  const db = 20 * Math.log10(linear);
  if (db <= minDb) return minDb;
  if (db >= 0) return 0;
  return db;
}

/** Maps a dBFS value [-60..0] onto a perceptually even meter fill ratio [0..1]. */
export function dbToMeterRatio(db: number, minDb = MIN_METER_DB): number {
  if (!Number.isFinite(db) || db <= minDb) return 0;
  if (db >= 0) return 1;
  const linearRatio = (db - minDb) / (0 - minDb);
  // Slight gentle power curve gives speech around -24dB to -6dB crisp visual motion
  return Math.pow(linearRatio, 1.35);
}

/** Computes RMS, peak, dBFS, and clip flag from a Float32 time-domain buffer [-1..1]. */
export function computeChannelMeter(samples: Float32Array): ChannelMeterSnapshot {
  const len = samples.length;
  if (len === 0) {
    return { rms: 0, peak: 0, db: MIN_METER_DB, isClip: false };
  }
  let sumSq = 0;
  let peak = 0;
  for (let i = 0; i < len; i += 1) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
    sumSq += abs * abs;
  }
  const rms = Math.min(1, Math.sqrt(sumSq / len));
  const clampedPeak = Math.min(1, peak);
  return {
    rms,
    peak: clampedPeak,
    db: linearToDb(clampedPeak),
    isClip: peak >= CLIP_PEAK_THRESHOLD,
  };
}

/**
 * Updates ballistic peak-hold marker: instant attack on new peak,
 * holds briefly so the ear/eye can catch transients, then decays smoothly.
 */
export function updatePeakHold(
  currentRatio: number,
  prev: PeakHoldState,
  holdDurationFrames = 26,
  decayPerFrame = 0.018,
): PeakHoldState {
  const clamped = Math.max(0, Math.min(1, currentRatio));
  if (clamped >= prev.value) {
    return { value: clamped, holdFrames: holdDurationFrames };
  }
  if (prev.holdFrames > 0) {
    return { value: prev.value, holdFrames: prev.holdFrames - 1 };
  }
  return {
    value: Math.max(clamped, prev.value - decayPerFrame),
    holdFrames: 0,
  };
}

/**
 * Maps linear FFT magnitude bins [0..255] onto logarithmic vocal-weighted spectrum bars [0..1].
 * Lower bands span fewer bins while upper bands average wider spans, mirroring human hearing.
 */
export function binFrequencySpectrum(
  freqData: Uint8Array,
  barCount = DEFAULT_SPECTRUM_BARS,
  out?: Float32Array,
): Float32Array {
  const target = out && out.length === barCount ? out : new Float32Array(barCount);
  const binCount = freqData.length;
  if (binCount === 0 || barCount <= 0) {
    target.fill(0);
    return target;
  }

  // Skip DC / sub-rumble bin 0 and focus on vocal + air range (~1 to ~82% Nyquist)
  const minBin = 1;
  const maxBin = Math.max(minBin + 1, Math.floor(binCount * 0.82));
  const logMin = Math.log(minBin);
  const logMax = Math.log(maxBin);

  for (let i = 0; i < barCount; i += 1) {
    const startRatio = i / barCount;
    const endRatio = (i + 1) / barCount;
    const bStart = Math.max(
      minBin,
      Math.floor(Math.exp(logMin + (logMax - logMin) * startRatio)),
    );
    const bEnd = Math.max(
      bStart + 1,
      Math.min(binCount, Math.ceil(Math.exp(logMin + (logMax - logMin) * endRatio))),
    );

    let sum = 0;
    let peak = 0;
    const count = Math.max(1, bEnd - bStart);
    for (let b = bStart; b < bEnd; b += 1) {
      const val = freqData[b];
      sum += val;
      if (val > peak) peak = val;
    }

    // Blend average and peak so narrow vocal harmonics stay lively
    const blended = (sum / count) * 0.55 + peak * 0.45;
    // Slight high-shelf perceptual tilt (+0% lows up to +24% highs)
    const tilt = 1 + (i / Math.max(1, barCount - 1)) * 0.24;
    const normalized = Math.min(1, Math.max(0, (blended / 255) * tilt));
    target[i] = normalized;
  }

  return target;
}

/** Asymmetric ballistic smoothing for bars/meters (snappy rise, fluid release). */
export function smoothArray(
  prev: Float32Array,
  next: Float32Array,
  attack = 0.52,
  release = 0.19,
): Float32Array {
  const len = Math.min(prev.length, next.length);
  for (let i = 0; i < len; i += 1) {
    const target = next[i];
    const coeff = target > prev[i] ? attack : release;
    prev[i] = prev[i] + (target - prev[i]) * coeff;
    if (prev[i] < 0.002) prev[i] = 0;
  }
  return prev;
}

/** Formats dB value cleanly for compact studio readout (e.g. "-12 dB", "-∞"). */
export function formatDbReadout(db: number): string {
  if (!Number.isFinite(db) || db <= MIN_METER_DB + 0.5) return '-∞';
  const rounded = Math.round(db);
  return `${rounded > 0 ? 0 : rounded}`;
}

/** Creates an empty idle frame reusing caller-allocated spectrum buffer if supplied. */
export function createIdleVisualizerFrame(
  barCount = DEFAULT_SPECTRUM_BARS,
  out?: Float32Array,
): LiveVisualizerFrame {
  const spectrum = out && out.length === barCount ? out : new Float32Array(barCount);
  spectrum.fill(0);
  const silent: ChannelMeterSnapshot = {
    rms: 0,
    peak: 0,
    db: MIN_METER_DB,
    isClip: false,
  };
  return { left: silent, right: silent, spectrum, mode: 'idle' };
}
