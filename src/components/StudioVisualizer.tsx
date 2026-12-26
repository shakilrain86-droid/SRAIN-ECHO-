import React, { useEffect, useRef } from 'react';
import {
  DEFAULT_SPECTRUM_BARS,
  type LiveVisualizerFrame,
  type PeakHoldState,
  dbToMeterRatio,
  smoothArray,
  updatePeakHold,
} from '../utils/visualizerMath';

interface StudioVisualizerProps {
  accent: string;
  isRecording: boolean;
  isPlaying: boolean;
  /** Live audio analyser frame getter (called inside rAF — zero React re-renders). */
  getAudioFrame: () => LiveVisualizerFrame | null;
}

const SPECTRUM_BARS = DEFAULT_SPECTRUM_BARS;
const METER_SEGMENTS = 28;
const CANVAS_HEIGHT = 35;

/**
 * Helper to resolve LED meter color across studio dB zones.
 * Teal/accent (normal) -> Emerald (healthy) -> Amber (hot) -> Red (clip).
 */
function getMeterSegmentColor(ratio: number, accent: string, isRecording: boolean): string {
  if (ratio >= 0.9) return '#ef4444';
  if (ratio >= 0.74) return '#f59e0b';
  if (ratio >= 0.52) return isRecording ? '#fb7185' : '#34d399';
  return isRecording ? '#ef4444' : accent;
}

/**
 * High-DPI Canvas live audio visualizer combining:
 *  - 24-band logarithmic frequency spectrum bars with floating peak caps
 *  - Stereo L/R segmented peak meters with ballistic peak-hold markers, clip LEDs, and dB scale
 */
export const StudioVisualizer: React.FC<StudioVisualizerProps> = ({
  accent,
  isRecording,
  isPlaying,
  getAudioFrame,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const getAudioFrameRef = useRef(getAudioFrame);
  getAudioFrameRef.current = getAudioFrame;

  const stateRef = useRef<{
    width: number;
    height: number;
    smoothSpec: Float32Array;
    specCaps: PeakHoldState[];
    smoothL: number;
    smoothR: number;
    rmsL: number;
    rmsR: number;
    holdL: PeakHoldState;
    holdR: PeakHoldState;
    clipLFrames: number;
    clipRFrames: number;
  }>({
    width: 320,
    height: CANVAS_HEIGHT,
    smoothSpec: new Float32Array(SPECTRUM_BARS),
    specCaps: Array.from({ length: SPECTRUM_BARS }, () => ({ value: 0, holdFrames: 0 })),
    smoothL: 0,
    smoothR: 0,
    rmsL: 0,
    rmsR: 0,
    holdL: { value: 0, holdFrames: 0 },
    holdR: { value: 0, holdFrames: 0 },
    clipLFrames: 0,
    clipRFrames: 0,
  });

  const drawRef = useRef<() => void>(() => {});
  drawRef.current = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const st = stateRef.current;
    const w = st.width;
    const h = st.height;
    if (w <= 0 || h <= 0) return;

    ctx.clearRect(0, 0, w, h);

    // ---------------------------------------------------------
    // 1. Compact Frequency Spectrum Bars (top strip)
    // ---------------------------------------------------------
    const specTop = 1;
    const specHeight = 16;
    const specBottom = specTop + specHeight;
    const sidePad = 2;
    const specWidth = w - sidePad * 2;
    const gap = Math.max(2, Math.min(3, specWidth * 0.008));
    const barW = Math.max(2, (specWidth - gap * (SPECTRUM_BARS - 1)) / SPECTRUM_BARS);

    const specGrad = ctx.createLinearGradient(0, specBottom, 0, specTop);
    if (isRecording) {
      specGrad.addColorStop(0, `${accent}`);
      specGrad.addColorStop(0.58, '#f59e0b');
      specGrad.addColorStop(1, '#ef4444');
    } else {
      specGrad.addColorStop(0, `${accent}`);
      specGrad.addColorStop(0.68, '#34d399');
      specGrad.addColorStop(1, '#facc15');
    }

    for (let i = 0; i < SPECTRUM_BARS; i += 1) {
      const val = st.smoothSpec[i];
      const cap = st.specCaps[i].value;
      const x = sidePad + i * (barW + gap);

      // Subtle unlit track notch for hardware analyzer feel
      ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
      ctx.beginPath();
      ctx.roundRect(x, specTop, barW, specHeight, 2);
      ctx.fill();

      // Resting baseline notch (ultra-clean slim profile)
      const minH = 2;
      const barH = Math.max(minH, val * specHeight);
      const y = specBottom - barH;

      ctx.fillStyle = val > 0.01 ? specGrad : 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.roundRect(x, y, barW, barH, 1.5);
      ctx.fill();

      // Crisp floating peak-hold cap
      if (cap > 0.04) {
        const capY = Math.max(specTop, specBottom - cap * specHeight - 1.5);
        ctx.fillStyle = cap > 0.85 ? '#ef4444' : 'rgba(244, 245, 247, 0.88)';
        ctx.fillRect(x, capY, barW, 1.4);
      }
    }

    // Subtle hairline separator between spectrum and stereo meters
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.fillRect(sidePad, specBottom + 2.5, specWidth, 0.75);

    // ---------------------------------------------------------
    // 2. Slim Stereo L / R Peak Meters (bottom strip)
    // ---------------------------------------------------------
    const labelW = 11;
    const ledW = 5.5;
    const meterStartX = sidePad + labelW;
    const meterEndX = w - sidePad - ledW - 3.5;
    const meterWidth = Math.max(40, meterEndX - meterStartX);
    const segGap = 1.6;
    const segW = Math.max(1.5, (meterWidth - segGap * (METER_SEGMENTS - 1)) / METER_SEGMENTS);
    const rowH = 4.5;
    const rowLY = specBottom + 5.5;
    const rowRY = rowLY + rowH + 2.5;

    const drawMeterRow = (
      label: string,
      y: number,
      peakRatio: number,
      rmsRatio: number,
      holdRatio: number,
      isClipping: boolean,
    ) => {
      // Channel label (L / R)
      ctx.font = '700 7.5px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = peakRatio > 0.05 ? '#f4f5f7' : 'rgba(205, 211, 220, 0.72)';
      ctx.fillText(label, sidePad, y + rowH / 2 + 0.4);

      // Segmented LED bar
      for (let s = 0; s < METER_SEGMENTS; s += 1) {
        const segRatio = (s + 1) / METER_SEGMENTS;
        const x = meterStartX + s * (segW + segGap);
        const litPeak = peakRatio >= segRatio - 1 / (METER_SEGMENTS * 2);
        const litRms = rmsRatio >= segRatio - 1 / (METER_SEGMENTS * 2);

        if (litPeak) {
          ctx.fillStyle = getMeterSegmentColor(segRatio, accent, isRecording);
          ctx.globalAlpha = litRms ? 1 : 0.72;
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.globalAlpha = 1;
        }

        ctx.beginPath();
        ctx.roundRect(x, y, segW, rowH, 1);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Ballistic peak-hold marker tick
      if (holdRatio > 0.03) {
        const tickX = meterStartX + Math.min(1, holdRatio) * (meterWidth - 1.5);
        ctx.fillStyle = holdRatio >= 0.9 ? '#ef4444' : '#f4f5f7';
        ctx.fillRect(tickX, y - 0.5, 1.5, rowH + 1);
      }

      // Compact hardware clip indicator LED
      const ledX = w - sidePad - ledW / 2;
      const ledY = y + rowH / 2;
      ctx.fillStyle = isClipping ? '#ef4444' : 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      ctx.arc(ledX, ledY, 2, 0, Math.PI * 2);
      ctx.fill();
    };

    drawMeterRow('L', rowLY, st.smoothL, st.rmsL, st.holdL.value, st.clipLFrames > 0);
    drawMeterRow('R', rowRY, st.smoothR, st.rmsR, st.holdR.value, st.clipRFrames > 0);
  };

  // Resize observer keeps canvas razor-sharp across mobile & desktop DPR
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(180, Math.floor(rect.width - 20));
      const dpr = Math.min(2.5, window.devicePixelRatio || 1);
      stateRef.current.width = width;
      stateRef.current.height = CANVAS_HEIGHT;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(CANVAS_HEIGHT * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${CANVAS_HEIGHT}px`;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawRef.current();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  // Re-draw static resting state whenever accent or mode flips while idle
  useEffect(() => {
    drawRef.current();
  }, [accent, isRecording, isPlaying]);

  // Real-time 60fps animation loop (runs while active, and gracefully decays to zero after stop)
  useEffect(() => {
    const isActive = isRecording || isPlaying;
    let rafId = 0;
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      const st = stateRef.current;
      const frame = isActive ? getAudioFrameRef.current() : null;

      let hasEnergy = false;
      if (frame) {
        smoothArray(st.smoothSpec, frame.spectrum, 0.56, 0.2);
        const lPeakRatio = dbToMeterRatio(frame.left.db);
        const rPeakRatio = dbToMeterRatio(frame.right.db);
        const lRmsRatio = Math.min(1, lPeakRatio * 0.88 + frame.left.rms * 0.22);
        const rRmsRatio = Math.min(1, rPeakRatio * 0.88 + frame.right.rms * 0.22);

        st.smoothL += (lPeakRatio - st.smoothL) * (lPeakRatio > st.smoothL ? 0.68 : 0.22);
        st.smoothR += (rPeakRatio - st.smoothR) * (rPeakRatio > st.smoothR ? 0.68 : 0.22);
        st.rmsL += (lRmsRatio - st.rmsL) * (lRmsRatio > st.rmsL ? 0.45 : 0.16);
        st.rmsR += (rRmsRatio - st.rmsR) * (rRmsRatio > st.rmsR ? 0.45 : 0.16);

        st.holdL = updatePeakHold(st.smoothL, st.holdL, 26, 0.017);
        st.holdR = updatePeakHold(st.smoothR, st.holdR, 26, 0.017);

        if (frame.left.isClip) st.clipLFrames = 28;
        else if (st.clipLFrames > 0) st.clipLFrames -= 1;

        if (frame.right.isClip) st.clipRFrames = 28;
        else if (st.clipRFrames > 0) st.clipRFrames -= 1;

        hasEnergy = true;
      } else {
        // Graceful studio decay back to quiet resting state
        const zeros = new Float32Array(SPECTRUM_BARS);
        smoothArray(st.smoothSpec, zeros, 0.5, 0.16);
        st.smoothL *= 0.82;
        st.smoothR *= 0.82;
        st.rmsL *= 0.82;
        st.rmsR *= 0.82;
        if (st.smoothL < 0.004) st.smoothL = 0;
        if (st.smoothR < 0.004) st.smoothR = 0;
        if (st.rmsL < 0.004) st.rmsL = 0;
        if (st.rmsR < 0.004) st.rmsR = 0;

        st.holdL = updatePeakHold(st.smoothL, st.holdL, 0, 0.028);
        st.holdR = updatePeakHold(st.smoothR, st.holdR, 0, 0.028);
        if (st.clipLFrames > 0) st.clipLFrames -= 1;
        if (st.clipRFrames > 0) st.clipRFrames -= 1;

        for (let i = 0; i < SPECTRUM_BARS; i += 1) {
          if (st.smoothSpec[i] > 0.004 || st.specCaps[i].value > 0.004) {
            hasEnergy = true;
            break;
          }
        }
        if (
          st.smoothL > 0 ||
          st.smoothR > 0 ||
          st.holdL.value > 0 ||
          st.holdR.value > 0 ||
          st.clipLFrames > 0 ||
          st.clipRFrames > 0
        ) {
          hasEnergy = true;
        }
      }

      for (let i = 0; i < SPECTRUM_BARS; i += 1) {
        st.specCaps[i] = updatePeakHold(st.smoothSpec[i], st.specCaps[i], 20, 0.015);
      }

      drawRef.current();

      if (isActive || hasEnergy) {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (isActive) {
      rafId = requestAnimationFrame(tick);
    } else {
      // Trigger one decay chain if stopping from a live state
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [isRecording, isPlaying]);

  const mode = isRecording ? 'recording' : isPlaying ? 'playing' : 'idle';

  return (
    <div
      ref={containerRef}
      data-testid="studio-visualizer"
      data-mode={mode}
      data-active={isRecording || isPlaying ? 'true' : 'false'}
      role="region"
      aria-label="Stereo peak meters and frequency spectrum"
      className="mt-2.5 w-full max-w-[300px] sm:max-w-[356px] rounded-xl bg-black/30 border border-white/[0.08] px-2.5 py-1.5 backdrop-blur-sm shadow-inner"
    >
      <canvas ref={canvasRef} className="block w-full" style={{ height: `${CANVAS_HEIGHT}px` }} />
    </div>
  );
};
