import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SPECTRUM_BARS,
  MIN_METER_DB,
  binFrequencySpectrum,
  computeChannelMeter,
  createIdleVisualizerFrame,
  dbToMeterRatio,
  formatDbReadout,
  linearToDb,
  smoothArray,
  updatePeakHold,
} from './visualizerMath';

test('linearToDb maps silence, half amplitude, and full scale accurately', () => {
  assert.equal(linearToDb(0), MIN_METER_DB);
  assert.equal(linearToDb(-0.1), MIN_METER_DB);
  assert.equal(linearToDb(1), 0);
  assert.ok(Math.abs(linearToDb(0.5) - -6.0206) < 0.05);
  assert.equal(linearToDb(1.8), 0);
});

test('dbToMeterRatio stays bounded [0..1] and increases monotonically', () => {
  assert.equal(dbToMeterRatio(MIN_METER_DB), 0);
  assert.equal(dbToMeterRatio(0), 1);
  const low = dbToMeterRatio(-36);
  const mid = dbToMeterRatio(-12);
  const high = dbToMeterRatio(-3);
  assert.ok(low > 0 && low < mid && mid < high && high < 1);
});

test('computeChannelMeter calculates RMS, peak, dB, and clip flag', () => {
  const empty = computeChannelMeter(new Float32Array(0));
  assert.equal(empty.db, MIN_METER_DB);
  assert.equal(empty.isClip, false);

  const tone = new Float32Array([0.5, -0.5, 0.5, -0.5]);
  const res = computeChannelMeter(tone);
  assert.ok(Math.abs(res.rms - 0.5) < 0.001);
  assert.ok(Math.abs(res.peak - 0.5) < 0.001);
  assert.equal(res.isClip, false);

  const hot = new Float32Array([0.99, -0.995, 0.1]);
  const hotRes = computeChannelMeter(hot);
  assert.equal(hotRes.isClip, true);
  assert.ok(hotRes.db > -0.2);
});

test('updatePeakHold snaps upward, holds during transients, and decays smoothly', () => {
  let hold = { value: 0, holdFrames: 0 };
  hold = updatePeakHold(0.8, hold, 2, 0.1);
  assert.equal(hold.value, 0.8);
  assert.equal(hold.holdFrames, 2);

  hold = updatePeakHold(0.2, hold, 2, 0.1);
  assert.equal(hold.value, 0.8);
  assert.equal(hold.holdFrames, 1);

  hold = updatePeakHold(0.2, hold, 2, 0.1);
  assert.equal(hold.value, 0.8);
  assert.equal(hold.holdFrames, 0);

  hold = updatePeakHold(0.2, hold, 2, 0.1);
  assert.ok(Math.abs(hold.value - 0.7) < 0.001);

  // Never falls below current signal
  hold = updatePeakHold(0.68, hold, 2, 0.2);
  assert.equal(hold.value, 0.68);
});

test('binFrequencySpectrum produces balanced logarithmic bars within [0..1]', () => {
  const bins = new Uint8Array(128);
  bins.fill(0);
  // Strong bass around bin 4 and bright vocal harmonic around bin 40
  bins[4] = 200;
  bins[40] = 180;

  const bars = binFrequencySpectrum(bins, 24);
  assert.equal(bars.length, 24);
  for (let i = 0; i < bars.length; i += 1) {
    assert.ok(bars[i] >= 0 && bars[i] <= 1);
  }
  const maxIdx = bars.indexOf(Math.max(...bars));
  assert.ok(maxIdx >= 0 && maxIdx < 24);
  assert.ok(Math.max(...bars) > 0.5);
});

test('smoothArray rises faster than it falls and snaps near zero', () => {
  const prev = new Float32Array([0, 1]);
  const next = new Float32Array([1, 0]);
  smoothArray(prev, next, 0.6, 0.2);
  assert.ok(Math.abs(prev[0] - 0.6) < 0.001);
  assert.ok(Math.abs(prev[1] - 0.8) < 0.001);

  const tiny = new Float32Array([0.001]);
  smoothArray(tiny, new Float32Array([0]), 0.5, 0.5);
  assert.equal(tiny[0], 0);
});

test('formatDbReadout and createIdleVisualizerFrame return clean defaults', () => {
  assert.equal(formatDbReadout(MIN_METER_DB), '-∞');
  assert.equal(formatDbReadout(-12.4), '-12');
  assert.equal(formatDbReadout(2), '0');

  const idle = createIdleVisualizerFrame();
  assert.equal(idle.mode, 'idle');
  assert.equal(idle.spectrum.length, DEFAULT_SPECTRUM_BARS);
  assert.equal(idle.left.peak, 0);
  assert.equal(idle.right.peak, 0);
});
