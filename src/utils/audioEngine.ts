import { Mp3Encoder } from '@breezystack/lamejs';
import type {
  AppSettings,
  ExportFormat,
  ExportMode,
  PresetItem,
  RecordingItem,
  RenderedExportResult,
  UserPermissions,
} from '../types';
import {
  applyBroadcastAutoLevel,
  applySoftNoiseGate,
  buildExportFilename,
  calculatePresetTailSeconds,
  computeEffectivePitch,
  computeEffectiveThickness,
  computeWaveformPeaks,
  createDemoToneChannels,
  encodePcmToWav,
  floatToInt16,
  isValidWavBuffer,
  normalizePeakChannels,
} from './audioExport';
import {
  DEFAULT_SPECTRUM_BARS,
  type LiveVisualizerFrame,
  binFrequencySpectrum,
  computeChannelMeter,
} from './visualizerMath';
import {
  buildDecodedCacheKey,
  buildExportCacheKey,
  buildRenderCacheKey,
  getCachedDecodedBuffer,
  getCachedExportEntry,
  getCachedRenderedBuffer,
  putCachedExportEntry,
  setCachedDecodedBuffer,
  setCachedRenderedBuffer,
} from './renderCache';
import { shouldRetrySimpleAudioConstraints } from './micPermission';

interface StereoAnalyserTap {
  readFrame: () => LiveVisualizerFrame;
  disconnect: () => void;
}

function createStereoAnalyserTap(
  ctx: AudioContext,
  sourceNode: AudioNode,
  mode: 'recording' | 'playing',
  barCount = DEFAULT_SPECTRUM_BARS,
): StereoAnalyserTap {
  // Explicit 2-channel speaker upmix ensures mono mics/takes feed BOTH L and R meters,
  // while stereo buffers and stereo echo/reverb effects retain real L/R separation.
  const stereoBus = ctx.createGain();
  stereoBus.gain.value = 1;
  stereoBus.channelCount = 2;
  stereoBus.channelCountMode = 'explicit';
  stereoBus.channelInterpretation = 'speakers';

  const splitter = ctx.createChannelSplitter(2);
  const analyserL = ctx.createAnalyser();
  const analyserR = ctx.createAnalyser();
  const analyserSpec = ctx.createAnalyser();

  analyserL.fftSize = 512;
  analyserR.fftSize = 512;
  analyserSpec.fftSize = 512;
  analyserSpec.smoothingTimeConstant = 0.72;
  analyserSpec.minDecibels = -78;
  analyserSpec.maxDecibels = -6;

  sourceNode.connect(stereoBus);
  stereoBus.connect(splitter);
  stereoBus.connect(analyserSpec);
  splitter.connect(analyserL, 0);
  splitter.connect(analyserR, 1);

  const timeL = new Float32Array(analyserL.fftSize);
  const timeR = new Float32Array(analyserR.fftSize);
  const freqBins = new Uint8Array(analyserSpec.frequencyBinCount);
  const spectrumOut = new Float32Array(barCount);

  return {
    readFrame() {
      analyserL.getFloatTimeDomainData(timeL);
      analyserR.getFloatTimeDomainData(timeR);
      analyserSpec.getByteFrequencyData(freqBins);
      binFrequencySpectrum(freqBins, barCount, spectrumOut);
      return {
        left: computeChannelMeter(timeL),
        right: computeChannelMeter(timeR),
        spectrum: spectrumOut,
        mode,
      };
    },
    disconnect() {
      try {
        sourceNode.disconnect(stereoBus);
      } catch {
        // Ignore if source already disconnected
      }
      try {
        stereoBus.disconnect();
        splitter.disconnect();
        analyserL.disconnect();
        analyserR.disconnect();
        analyserSpec.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    },
  };
}

let sharedAudioCtx: AudioContext | null = null;
let activeSource: AudioBufferSourceNode | null = null;
let activePlaybackTap: StereoAnalyserTap | null = null;
let activeBuffer: AudioBuffer | null = null;
let activeStartOffsetSec = 0;
let activeStartCtxTime = 0;
let activeOnEnded: (() => void) | undefined;
let playbackGeneration = 0;

export function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function getActivePlaybackVisualizerFrame(): LiveVisualizerFrame | null {
  if (!activePlaybackTap) return null;
  return activePlaybackTap.readFrame();
}

export function getActivePlaybackProgress(): { currentTime: number; duration: number } | null {
  if (!activeBuffer || !activeSource || !sharedAudioCtx) return null;
  const duration = Math.max(0, activeBuffer.duration);
  const elapsed = Math.max(0, sharedAudioCtx.currentTime - activeStartCtxTime);
  const currentTime = Math.min(duration, Math.max(0, activeStartOffsetSec + elapsed));
  return { currentTime, duration };
}

function stopCurrentSourceOnly(): void {
  playbackGeneration += 1;
  if (activePlaybackTap) {
    activePlaybackTap.disconnect();
    activePlaybackTap = null;
  }
  if (activeSource) {
    try {
      activeSource.onended = null;
      activeSource.stop();
      activeSource.disconnect();
    } catch {
      // Ignore already stopped source
    }
    activeSource = null;
  }
}

export function stopActiveAudio(): void {
  stopCurrentSourceOnly();
  activeBuffer = null;
  activeStartOffsetSec = 0;
  activeStartCtxTime = 0;
  activeOnEnded = undefined;
}

function startBufferFromOffset(
  ctx: AudioContext,
  buffer: AudioBuffer,
  offsetSec: number,
  onEnded?: () => void,
): boolean {
  stopCurrentSourceOnly();
  const duration = Math.max(0, buffer.duration);
  const safeOffset = Math.max(0, Math.min(Math.max(0, duration - 0.05), offsetSec));
  const gen = playbackGeneration;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(ctx.destination);
  const tap = createStereoAnalyserTap(ctx, src, 'playing');
  activeSource = src;
  activePlaybackTap = tap;
  activeBuffer = buffer;
  activeStartOffsetSec = safeOffset;
  activeStartCtxTime = ctx.currentTime;
  activeOnEnded = onEnded;
  src.onended = () => {
    if (playbackGeneration !== gen) return;
    if (activeSource === src) {
      activeSource = null;
    }
    if (activePlaybackTap === tap) {
      tap.disconnect();
      activePlaybackTap = null;
    }
    activeBuffer = null;
    activeStartOffsetSec = 0;
    activeStartCtxTime = 0;
    const cb = activeOnEnded;
    activeOnEnded = undefined;
    cb?.();
  };
  src.start(0, safeOffset);
  return true;
}

export function playAudioBufferLive(
  buffer: AudioBuffer,
  onEnded?: () => void,
  startOffsetSec = 0,
): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;
  return startBufferFromOffset(ctx, buffer, startOffsetSec, onEnded);
}

export function seekActivePlayback(offsetSec: number): boolean {
  if (!activeBuffer || !activeSource) return false;
  const ctx = getAudioContext();
  if (!ctx) return false;
  return startBufferFromOffset(ctx, activeBuffer, offsetSec, activeOnEnded);
}

function createSilentDecodeContext(): BaseAudioContext | null {
  if (typeof window === 'undefined') return null;
  const OfflineCtx =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
      .webkitOfflineAudioContext;
  if (OfflineCtx) {
    try {
      return new OfflineCtx(1, 1, 44100);
    } catch {
      // Fallback below
    }
  }
  return getAudioContext();
}

export async function decodeArrayBufferToAudioBuffer(
  arrayBuffer: ArrayBuffer,
  mimeType = 'audio/wav',
  silentOnly = false,
): Promise<AudioBuffer> {
  const ctx = silentOnly ? createSilentDecodeContext() : getAudioContext();
  if (!ctx) {
    throw new Error('Web Audio API is unavailable in this browser.');
  }
  const cloned = arrayBuffer.slice(0);
  try {
    return await ctx.decodeAudioData(cloned);
  } catch (err) {
    if (mimeType && arrayBuffer.byteLength > 0) {
      const blob = new Blob([arrayBuffer], { type: mimeType });
      const freshBuf = await blob.arrayBuffer();
      return await ctx.decodeAudioData(freshBuf);
    }
    throw err;
  }
}

function createImpulseResponse(
  ctx: BaseAudioContext,
  durationSec: number,
  decay: number,
): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(rate * durationSec));
  const preDelaySamples = Math.floor(rate * 0.018);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch += 1) {
    const data = impulse.getChannelData(ch);
    let seed = ch === 0 ? 1234567 : 89101112;
    let lpState = 0;
    // Gentle 1-pole low-pass inside IR removes metallic graininess for velvet studio tails
    const smoothCoeff = 0.42;
    for (let i = 0; i < length; i += 1) {
      if (i < preDelaySamples) {
        data[i] = 0;
        continue;
      }
      seed = (seed * 16807) % 2147483647;
      const white = (seed / 2147483647) * 2 - 1;
      lpState = lpState + (white - lpState) * smoothCoeff;
      const envIdx = i - preDelaySamples;
      const envTotal = Math.max(1, length - preDelaySamples);
      // Soft 22ms bloom fade-in keeps main vocal crystal clear in front
      const bloom = Math.min(1, envIdx / Math.max(1, rate * 0.022));
      data[i] = lpState * bloom * Math.pow(1 - envIdx / envTotal, decay);
    }
  }
  return impulse;
}

function createVoiceEqChain(
  ctx: BaseAudioContext,
  preset: PresetItem,
  settings: AppSettings,
): { input: AudioNode; output: AudioNode } {
  const lowShelf = ctx.createBiquadFilter();
  lowShelf.type = 'lowshelf';
  lowShelf.frequency.value = 180;
  lowShelf.gain.value = 0;

  const midFormant = ctx.createBiquadFilter();
  midFormant.type = 'peaking';
  midFormant.frequency.value = 260;
  midFormant.Q.value = 1.2;
  midFormant.gain.value = 0;

  const presence = ctx.createBiquadFilter();
  presence.type = 'peaking';
  presence.frequency.value = 3200;
  presence.Q.value = 1.0;
  presence.gain.value = 0;

  const airShelf = ctx.createBiquadFilter();
  airShelf.type = 'highshelf';
  airShelf.frequency.value = 6800;
  airShelf.gain.value = 0;

  switch (preset.eq) {
    case 'warm':
      lowShelf.gain.value = 2.6;
      midFormant.gain.value = 1.4;
      presence.gain.value = 1.8;
      airShelf.gain.value = 1.2;
      break;
    case 'bright':
      midFormant.gain.value = -2.0;
      presence.frequency.value = 4200;
      presence.gain.value = 3.8;
      airShelf.gain.value = 2.8;
      break;
    case 'radio':
      lowShelf.gain.value = 2.8;
      midFormant.frequency.value = 240;
      midFormant.gain.value = 0.8;
      presence.frequency.value = 2900;
      presence.gain.value = 2.8;
      airShelf.gain.value = 1.8;
      break;
    case 'golden_hall':
      lowShelf.gain.value = 1.8;
      midFormant.frequency.value = 320;
      midFormant.gain.value = -1.6;
      presence.frequency.value = 3600;
      presence.gain.value = 3.4;
      airShelf.gain.value = 3.6;
      break;
    case 'male_deep':
      lowShelf.frequency.value = 160;
      lowShelf.gain.value = 5.5;
      midFormant.frequency.value = 280;
      midFormant.gain.value = 2.2;
      presence.frequency.value = 2400;
      presence.gain.value = 1.5;
      airShelf.gain.value = -1.0;
      break;
    case 'male_crisp':
      lowShelf.gain.value = 1.2;
      midFormant.gain.value = -1.4;
      presence.frequency.value = 3400;
      presence.gain.value = 3.6;
      airShelf.gain.value = 2.0;
      break;
    case 'female_studio':
      lowShelf.frequency.value = 220;
      lowShelf.gain.value = -5.5;
      midFormant.frequency.value = 1350;
      midFormant.Q.value = 1.1;
      midFormant.gain.value = 3.2;
      presence.frequency.value = 4200;
      presence.gain.value = 4.2;
      airShelf.gain.value = 3.5;
      break;
    case 'female_soft':
      lowShelf.frequency.value = 210;
      lowShelf.gain.value = -4.2;
      midFormant.frequency.value = 1150;
      midFormant.gain.value = 2.4;
      presence.frequency.value = 3500;
      presence.gain.value = 2.6;
      airShelf.gain.value = 2.8;
      break;
    case 'child_boy':
      lowShelf.frequency.value = 250;
      lowShelf.gain.value = -6.5;
      midFormant.frequency.value = 1650;
      midFormant.Q.value = 1.0;
      midFormant.gain.value = 3.8;
      presence.frequency.value = 4500;
      presence.gain.value = 3.8;
      airShelf.gain.value = 3.2;
      break;
    case 'child_girl':
      lowShelf.frequency.value = 270;
      lowShelf.gain.value = -7.5;
      midFormant.frequency.value = 1900;
      midFormant.Q.value = 1.0;
      midFormant.gain.value = 4.2;
      presence.frequency.value = 4800;
      presence.gain.value = 4.4;
      airShelf.gain.value = 4.0;
      break;
    case 'vocal':
    default:
      midFormant.gain.value = -1.8;
      presence.gain.value = 2.6;
      airShelf.gain.value = 1.6;
      break;
  }

  // Apply Voice Thickness tilt (Thin <-> Thick) cleanly on top of preset curve
  const thickness = computeEffectiveThickness(preset.voiceThickness ?? 0, settings.voiceThickness);
  if (thickness !== 0) {
    lowShelf.gain.value += thickness * 0.55;
    airShelf.gain.value -= thickness * 0.25;
  }

  lowShelf.connect(midFormant);
  midFormant.connect(presence);
  presence.connect(airShelf);

  return { input: lowShelf, output: airShelf };
}

function applyStudioGraph(
  ctx: BaseAudioContext,
  source: AudioBufferSourceNode,
  destination: AudioNode,
  preset: PresetItem,
  settings: AppSettings,
  perms: UserPermissions,
  mode: ExportMode,
): void {
  // For Original / Dry export, bypass ALL EQ, compression, echo, and reverb
  if (mode === 'original' || preset.id === 'original') {
    source.connect(destination);
    return;
  }

  let node: AudioNode = source;

  if (settings.lowCutFilter) {
    const hpf = ctx.createBiquadFilter();
    hpf.type = 'highpass';
    const isFemaleOrChild =
      preset.eq === 'female_studio' ||
      preset.eq === 'female_soft' ||
      preset.eq === 'child_boy' ||
      preset.eq === 'child_girl';
    hpf.frequency.value = isFemaleOrChild ? 155 : 105;
    hpf.Q.value = 0.72;
    node.connect(hpf);
    node = hpf;
  }

  // Gentle top-end preamp hiss guard + nasal-honk softener
  if (settings.noiseSuppression) {
    const hissGuard = ctx.createBiquadFilter();
    hissGuard.type = 'lowpass';
    hissGuard.frequency.value = 12800;
    hissGuard.Q.value = 0.65;
    node.connect(hissGuard);
    node = hissGuard;

    const nasalTrim = ctx.createBiquadFilter();
    nasalTrim.type = 'peaking';
    nasalTrim.frequency.value = 980;
    nasalTrim.Q.value = 2.2;
    nasalTrim.gain.value = -1.4;
    node.connect(nasalTrim);
    node = nasalTrim;
  }

  if (settings.warmth || preset.eq !== 'flat' || settings.voiceThickness !== 0) {
    const eq = createVoiceEqChain(ctx, preset, settings);
    node.connect(eq.input);
    node = eq.output;
  }

  // Subtle dynamic de-esser notch tames harsh "S" / "Sh" sibilance and breath hiss cleanly
  const deEsser = ctx.createBiquadFilter();
  deEsser.type = 'peaking';
  deEsser.frequency.value = 6500;
  deEsser.Q.value = 3.0;
  deEsser.gain.value = -3.0;
  node.connect(deEsser);
  node = deEsser;

  // Broadcast / Studio Smooth Opto Compressor (evens out loud & soft speech)
  if (settings.warmth || settings.broadcastLeveler) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = settings.broadcastLeveler ? -21 : -18;
    comp.knee.value = settings.broadcastLeveler ? 26 : 20;
    comp.ratio.value = settings.broadcastLeveler ? 3.8 : 2.8;
    comp.attack.value = 0.008;
    comp.release.value = settings.broadcastLeveler ? 0.21 : 0.16;
    node.connect(comp);
    node = comp;
  }

  // Output true-peak limiter prevents distortion when dry + echo + reverb sum
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -1.2;
  limiter.knee.value = 6;
  limiter.ratio.value = 16;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.085;
  limiter.connect(destination);

  const dryGain = ctx.createGain();
  dryGain.gain.value = 0.98;
  node.connect(dryGain);
  dryGain.connect(limiter);

  const useStudioDefaults =
    preset.id === 'studio_vocal' || preset.id === settings.selectedPresetId;
  const wantsEcho =
    perms.echoAllowed && settings.echoEnabled && (preset.echoMix > 0 || useStudioDefaults);
  if (wantsEcho) {
    const delayTime = useStudioDefaults
      ? settings.echoDelay
      : preset.delay || settings.echoDelay || 0.2;
    const echoMix = useStudioDefaults
      ? settings.echoVolume
      : Math.min(0.54, preset.echoMix || settings.echoVolume || 0.3);

    const clampedDelay = Math.max(0.06, Math.min(0.85, delayTime));
    const fbAmt = Math.min(0.46, preset.feedback || 0.26);

    // Stereo damped ping-pong delay creates silky, spacious, zero-mud echo repeats
    const delayL = ctx.createDelay(1.2);
    const delayR = ctx.createDelay(1.2);
    delayL.delayTime.value = clampedDelay;
    delayR.delayTime.value = Math.min(0.95, clampedDelay * 1.045);

    const dampHp = ctx.createBiquadFilter();
    dampHp.type = 'highpass';
    dampHp.frequency.value = 280;

    const dampLp = ctx.createBiquadFilter();
    dampLp.type = 'lowpass';
    dampLp.frequency.value = preset.eq === 'golden_hall' ? 3600 : 3000;

    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = fbAmt * 0.88;
    fbR.gain.value = fbAmt * 0.84;

    const panL = ctx.createStereoPanner();
    const panR = ctx.createStereoPanner();
    panL.pan.value = -0.34;
    panR.pan.value = 0.34;

    const wetGainL = ctx.createGain();
    const wetGainR = ctx.createGain();
    wetGainL.gain.value = echoMix * 0.72;
    wetGainR.gain.value = echoMix * 0.68;

    node.connect(dampHp);
    dampHp.connect(dampLp);
    dampLp.connect(delayL);
    dampLp.connect(delayR);

    delayL.connect(fbL);
    fbL.connect(delayR);
    delayR.connect(fbR);
    fbR.connect(delayL);

    delayL.connect(wetGainL);
    wetGainL.connect(panL);
    panL.connect(limiter);

    delayR.connect(wetGainR);
    wetGainR.connect(panR);
    panR.connect(limiter);
  }

  if (perms.echoAllowed && settings.reverb && preset.reverb > 0) {
    const revHp = ctx.createBiquadFilter();
    revHp.type = 'highpass';
    revHp.frequency.value = 260;

    const revLp = ctx.createBiquadFilter();
    revLp.type = 'lowpass';
    revLp.frequency.value = preset.eq === 'golden_hall' ? 5400 : 4500;

    const convolver = ctx.createConvolver();
    const revDur = preset.eq === 'golden_hall' ? 1.85 : 1.3;
    convolver.buffer = createImpulseResponse(ctx, revDur, 2.5);

    const revGain = ctx.createGain();
    revGain.gain.value = Math.min(0.28, preset.reverb);

    node.connect(revHp);
    revHp.connect(revLp);
    revLp.connect(convolver);
    convolver.connect(revGain);
    revGain.connect(limiter);
  }
}

export async function renderPresetAudioBuffer(
  sourceBuffer: AudioBuffer,
  preset: PresetItem,
  settings: AppSettings,
  perms: UserPermissions,
  mode: ExportMode,
): Promise<AudioBuffer> {
  const effectiveMode: ExportMode =
    mode === 'original' || preset.id === 'original' ? 'original' : 'effect';
  const rate = sourceBuffer.sampleRate || 44100;
  const numChannels = Math.min(2, Math.max(1, sourceBuffer.numberOfChannels || 1));
  const pitch =
    effectiveMode === 'original'
      ? 1.0
      : computeEffectivePitch(preset.pitch || 1.0, settings.voiceSize);

  const tailSec = calculatePresetTailSeconds(preset, {
    mode: effectiveMode,
    echoEnabled: perms.echoAllowed && settings.echoEnabled && (effectiveMode === 'effect' || settings.echoEnabled),
    reverbEnabled: perms.echoAllowed && settings.reverb,
    customDelay:
      preset.id === 'studio_vocal' || preset.id === settings.selectedPresetId
        ? settings.echoDelay
        : preset.delay,
  });

  // Pre-clean input buffer gently if broadcast leveling / noise reduction is active
  let inputBuffer = sourceBuffer;
  if (effectiveMode === 'effect' && (settings.noiseSuppression || settings.broadcastLeveler)) {
    const cleanChannels: Float32Array[] = [];
    for (let c = 0; c < numChannels; c += 1) {
      const srcData = sourceBuffer.getChannelData(c);
      let ch = new Float32Array(srcData.length);
      ch.set(srcData);
      if (settings.noiseSuppression) {
        const gated = applySoftNoiseGate(ch, 0.015, 0.06);
        ch = new Float32Array(gated.length);
        ch.set(gated);
      }
      cleanChannels.push(ch);
    }
    const leveled = settings.broadcastLeveler
      ? applyBroadcastAutoLevel(cleanChannels, 0.2, 2.8)
      : cleanChannels;
    const OfflinePrep =
      window.OfflineAudioContext ||
      (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
        .webkitOfflineAudioContext;
    if (OfflinePrep) {
      const tempCtx = new OfflinePrep(numChannels, sourceBuffer.length, rate);
      const buf = tempCtx.createBuffer(numChannels, sourceBuffer.length, rate);
      for (let c = 0; c < numChannels; c += 1) {
        buf.getChannelData(c).set(leveled[c]);
      }
      inputBuffer = buf;
    }
  }

  const targetLength = Math.max(
    1,
    Math.ceil(inputBuffer.length / pitch + tailSec * rate),
  );

  const OfflineCtx =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
      .webkitOfflineAudioContext;

  if (!OfflineCtx) {
    throw new Error('OfflineAudioContext is not supported in this browser.');
  }

  const outChannels = effectiveMode === 'original' ? numChannels : 2;
  const offCtx = new OfflineCtx(outChannels, targetLength, rate);
  const src = offCtx.createBufferSource();
  src.buffer = inputBuffer;
  src.playbackRate.value = pitch;

  applyStudioGraph(offCtx, src, offCtx.destination, preset, settings, perms, effectiveMode);
  src.start(0);
  return await offCtx.startRendering();
}

function encodeAudioBufferToMp3Blob(buffer: AudioBuffer, kbps = 128): Blob {
  const numChannels = Math.min(2, Math.max(1, buffer.numberOfChannels || 1));
  const sampleRate = buffer.sampleRate || 44100;
  const rawChannels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c += 1) {
    rawChannels.push(buffer.getChannelData(c));
  }
  const normalized = normalizePeakChannels(rawChannels, 0.94);
  const left = floatToInt16(normalized[0]);
  const right = numChannels > 1 ? floatToInt16(normalized[1]) : undefined;

  const encoder = new Mp3Encoder(numChannels, sampleRate, kbps);
  const chunkSize = 1152;
  const chunks: Uint8Array[] = [];

  for (let i = 0; i < left.length; i += chunkSize) {
    const leftChunk = left.subarray(i, i + chunkSize);
    const mp3buf = right
      ? encoder.encodeBuffer(leftChunk, right.subarray(i, i + chunkSize))
      : encoder.encodeBuffer(leftChunk);
    if (mp3buf && mp3buf.length > 0) {
      chunks.push(new Uint8Array(mp3buf));
    }
  }

  const flush = encoder.flush();
  if (flush && flush.length > 0) {
    chunks.push(new Uint8Array(flush));
  }

  const blobParts: BlobPart[] = chunks.map((u8) => {
    const copy = new Uint8Array(u8.byteLength);
    copy.set(u8);
    return copy.buffer;
  });
  return new Blob(blobParts, { type: 'audio/mpeg' });
}

function encodeAudioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, Math.max(1, buffer.numberOfChannels || 1));
  const rawChannels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c += 1) {
    rawChannels.push(buffer.getChannelData(c));
  }
  const normalized = normalizePeakChannels(rawChannels, 0.94);
  const wavBuf = encodePcmToWav(normalized, buffer.sampleRate || 44100);
  if (!isValidWavBuffer(wavBuf)) {
    throw new Error('Generated WAV buffer failed integrity validation.');
  }
  return new Blob([wavBuf], { type: 'audio/wav' });
}

export async function getOrRenderLiveBuffer(
  rec: RecordingItem,
  preset: PresetItem,
  settings: AppSettings,
  perms: UserPermissions,
  mode: ExportMode,
): Promise<{ buffer: AudioBuffer; fromCache: boolean; renderKey: string }> {
  const effectiveMode: ExportMode =
    mode === 'original' || preset.id === 'original' ? 'original' : 'effect';
  const renderKey = buildRenderCacheKey(rec, preset.id, effectiveMode, settings, perms);

  const memRendered = getCachedRenderedBuffer(renderKey);
  if (memRendered) {
    return { buffer: memRendered, fromCache: true, renderKey };
  }

  // If user already downloaded/prepared this track+preset once (even before reloading), reuse it
  for (const fmt of ['wav', 'mp3'] as const) {
    const cachedExport = await getCachedExportEntry(buildExportCacheKey(renderKey, fmt));
    if (cachedExport) {
      try {
        const buf = await cachedExport.blob.arrayBuffer();
        const decodedReady = await decodeArrayBufferToAudioBuffer(buf, cachedExport.mimeType, false);
        setCachedRenderedBuffer(renderKey, decodedReady);
        return { buffer: decodedReady, fromCache: true, renderKey };
      } catch {
        // Fall through to fresh render if cached blob cannot decode
      }
    }
  }

  const decodedKey = buildDecodedCacheKey(rec);
  let sourceBuffer = getCachedDecodedBuffer(decodedKey);
  if (!sourceBuffer) {
    sourceBuffer = await decodeArrayBufferToAudioBuffer(rec.arrayBuffer, rec.mimeType, false);
    setCachedDecodedBuffer(decodedKey, sourceBuffer);
  }

  const renderedBuffer = await renderPresetAudioBuffer(
    sourceBuffer,
    preset,
    settings,
    perms,
    effectiveMode,
  );
  setCachedRenderedBuffer(renderKey, renderedBuffer);
  return { buffer: renderedBuffer, fromCache: false, renderKey };
}

export async function renderExportResult(
  rec: RecordingItem,
  preset: PresetItem,
  settings: AppSettings,
  perms: UserPermissions,
  format: ExportFormat,
  mode: ExportMode,
): Promise<RenderedExportResult> {
  const effectiveMode: ExportMode =
    mode === 'original' || preset.id === 'original' ? 'original' : 'effect';
  const renderKey = buildRenderCacheKey(rec, preset.id, effectiveMode, settings, perms);
  const exportKey = buildExportCacheKey(renderKey, format);

  // Instant reuse if already prepared/downloaded once on this device
  const cached = await getCachedExportEntry(exportKey);
  if (cached) {
    return {
      blob: cached.blob,
      url: URL.createObjectURL(cached.blob),
      filename: cached.filename,
      mimeType: cached.mimeType,
      sizeBytes: cached.sizeBytes,
      durationSec: cached.durationSec,
      format: cached.format,
      mode: cached.mode,
      presetId: cached.presetId,
      presetName: cached.presetName,
    };
  }

  let renderedBuffer = getCachedRenderedBuffer(renderKey);
  if (!renderedBuffer) {
    const decodedKey = buildDecodedCacheKey(rec);
    let sourceBuffer = getCachedDecodedBuffer(decodedKey);
    if (!sourceBuffer) {
      sourceBuffer = await decodeArrayBufferToAudioBuffer(rec.arrayBuffer, rec.mimeType, true);
      setCachedDecodedBuffer(decodedKey, sourceBuffer);
    }
    renderedBuffer = await renderPresetAudioBuffer(
      sourceBuffer,
      preset,
      settings,
      perms,
      effectiveMode,
    );
    setCachedRenderedBuffer(renderKey, renderedBuffer);
  }

  const blob =
    format === 'mp3'
      ? encodeAudioBufferToMp3Blob(renderedBuffer, 128)
      : encodeAudioBufferToWavBlob(renderedBuffer);

  if (blob.size === 0) {
    throw new Error('Export produced an empty audio file.');
  }

  const filename = buildExportFilename(rec.name, preset.id, format, effectiveMode);
  const result: RenderedExportResult = {
    blob,
    url: URL.createObjectURL(blob),
    filename,
    mimeType: format === 'mp3' ? 'audio/mpeg' : 'audio/wav',
    sizeBytes: blob.size,
    durationSec: renderedBuffer.duration,
    format,
    mode: effectiveMode,
    presetId: effectiveMode === 'original' ? 'original' : preset.id,
    presetName: effectiveMode === 'original' ? 'Original (Default Clean)' : preset.name,
  };

  // Persist once in IndexedDB so future play, download & share are instant
  void putCachedExportEntry(exportKey, rec.id, result, rec.ownerKey);
  return result;
}

export function triggerSafeDownload(blob: Blob, filename: string): string {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Keep URL valid long enough for mobile download managers / iframe prompts
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 120_000);
  return url;
}

export async function createDemoRecordingItem(): Promise<RecordingItem> {
  const sampleRate = 44100;
  const channels = createDemoToneChannels(4.2, sampleRate);
  const wavBuf = encodePcmToWav(channels, sampleRate);
  const waveform = computeWaveformPeaks(channels[0], 48);
  return {
    id: 'demo_sample_vocal',
    name: 'Studio_Demo_Phrase',
    duration: 4.2,
    createdAt: Date.now(),
    mimeType: 'audio/wav',
    arrayBuffer: wavBuf,
    presetId: 'basic_echo',
    isDemo: true,
    waveform,
  };
}

export function extractWaveformFromAudioBuffer(buffer: AudioBuffer, bars = 48): number[] {
  return computeWaveformPeaks(buffer.getChannelData(0), bars);
}

/**
 * Dual-capture recording session: records raw PCM via Web Audio directly alongside
 * MediaRecorder so exported WAV/MP3 files ALWAYS work even on browsers whose
 * MediaRecorder output cannot be decoded cleanly by OfflineAudioContext.
 */
export interface DualRecorderSession {
  stop: () => Promise<{
    arrayBuffer: ArrayBuffer;
    mimeType: string;
    duration: number;
    waveform: number[];
  }>;
  pause: () => void;
  resume: () => void;
  isPaused: () => boolean;
  getLevel: () => number;
  getVisualizerFrame: () => LiveVisualizerFrame | null;
  setMonitor: (enabled: boolean) => void;
  getSnapshot: () => {
    arrayBuffer: ArrayBuffer;
    mimeType: string;
    duration: number;
    waveform: number[];
  } | null;
}

export async function startDualRecorderSession(options: {
  noiseSuppression: boolean;
  monitorMic: boolean;
}): Promise<DualRecorderSession> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('Microphone access is unavailable in this browser.');
  }

  // Unlock/warm AudioContext synchronously inside the user gesture BEFORE awaiting
  // getUserMedia so iOS Safari and Android Chrome never drop the gesture token.
  const ctx = getAudioContext();
  if (!ctx) {
    throw new Error('Web Audio API unavailable.');
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: options.noiseSuppression,
        noiseSuppression: options.noiseSuppression,
        autoGainControl: true,
      },
    });
  } catch (err) {
    if (!shouldRetrySimpleAudioConstraints(err)) {
      throw err;
    }
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  }

  if (stream.getAudioTracks().length === 0) {
    stream.getTracks().forEach((t) => t.stop());
    const noMicErr = new Error('No microphone detected.');
    noMicErr.name = 'NotFoundError';
    throw noMicErr;
  }

  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      // Proceed even if resume promise rejects on restricted WebViews
    }
  }

  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 256;
  source.connect(analyser);
  const stereoTap = createStereoAnalyserTap(ctx, source, 'recording');

  const monitorGain = ctx.createGain();
  monitorGain.gain.value = options.monitorMic ? 0.22 : 0;
  source.connect(monitorGain);
  monitorGain.connect(ctx.destination);

  // Capture lossless Float32 PCM chunks directly (guaranteed WAV/MP3 decodable everywhere)
  const pcmChunks: Float32Array[] = [];
  const sampleRate = ctx.sampleRate || 44100;
  const processor = ctx.createScriptProcessor(4096, 1, 1);
  const silentSink = ctx.createGain();
  silentSink.gain.value = 0;

  let monitorEnabled = options.monitorMic;
  let paused = false;

  processor.onaudioprocess = (event: AudioProcessingEvent) => {
    if (stopped || paused) return;
    const input = event.inputBuffer.getChannelData(0);
    pcmChunks.push(new Float32Array(input));
  };

  source.connect(processor);
  processor.connect(silentSink);
  silentSink.connect(ctx.destination);

  const freqData = new Uint8Array(analyser.frequencyBinCount);
  const startedAt = Date.now();
  let stopped = false;

  return {
    pause() {
      if (stopped || paused) return;
      paused = true;
      try {
        monitorGain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      } catch {
        // Ignore if context closed
      }
    },
    resume() {
      if (stopped || !paused) return;
      paused = false;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      try {
        monitorGain.gain.setTargetAtTime(monitorEnabled ? 0.22 : 0, ctx.currentTime, 0.02);
      } catch {
        // Ignore if context closed
      }
    },
    isPaused() {
      return paused;
    },
    getLevel() {
      if (stopped || paused) return 0;
      analyser.getByteFrequencyData(freqData);
      let sum = 0;
      for (let i = 0; i < freqData.length; i += 1) sum += freqData[i];
      return Math.min(100, Math.round((sum / (freqData.length * 255)) * 185));
    },
    getVisualizerFrame() {
      if (stopped || paused) return null;
      return stereoTap.readFrame();
    },
    setMonitor(enabled: boolean) {
      monitorEnabled = enabled;
      try {
        monitorGain.gain.setTargetAtTime(enabled && !paused ? 0.22 : 0, ctx.currentTime, 0.03);
      } catch {
        // Ignore if context closed
      }
    },
    getSnapshot() {
      let totalLen = 0;
      for (const chunk of pcmChunks) totalLen += chunk.length;
      if (totalLen === 0) return null;
      const merged = new Float32Array(totalLen);
      let offset = 0;
      for (const chunk of pcmChunks) {
        merged.set(chunk, offset);
        offset += chunk.length;
      }
      const wavBuffer = encodePcmToWav([merged], sampleRate);
      const duration = Math.max(0.5, totalLen / sampleRate);
      const waveform = computeWaveformPeaks(merged, 48);
      return {
        arrayBuffer: wavBuffer,
        mimeType: 'audio/wav',
        duration,
        waveform,
      };
    },
    async stop() {
      if (stopped) {
        return {
          arrayBuffer: encodePcmToWav([new Float32Array(0)], sampleRate),
          mimeType: 'audio/wav',
          duration: 0,
          waveform: [],
        };
      }
      stopped = true;

      stereoTap.disconnect();
      try {
        processor.disconnect();
        source.disconnect();
        monitorGain.disconnect();
        silentSink.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      stream.getTracks().forEach((t) => t.stop());

      let totalLen = 0;
      for (const chunk of pcmChunks) totalLen += chunk.length;
      const merged = new Float32Array(totalLen);
      let offset = 0;
      for (const chunk of pcmChunks) {
        merged.set(chunk, offset);
        offset += chunk.length;
      }

      const wavBuffer = encodePcmToWav([merged], sampleRate);
      const duration = Math.max(0.5, totalLen / sampleRate || (Date.now() - startedAt) / 1000);
      const waveform = computeWaveformPeaks(merged, 48);

      return {
        arrayBuffer: wavBuffer,
        mimeType: 'audio/wav',
        duration,
        waveform,
      };
    },
  };
}

/**
 * Creates a shareable social media video (.webm) with animated audio waveform
 * so users can post directly to WhatsApp Status, Instagram Reels, YouTube Shorts, or Facebook.
 */
export async function renderSocialVideoCard(
  renderedBlob: Blob,
  title: string,
  presetName: string,
  accent: string,
  onProgress?: (pct: number) => void,
): Promise<{ blob: Blob; filename: string; mimeType: string }> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video export is not supported in this browser.');
  }
  const ctx = getAudioContext();
  if (!ctx) throw new Error('AudioContext unavailable.');

  const arrBuf = await renderedBlob.arrayBuffer();
  const audioBuffer = await decodeArrayBufferToAudioBuffer(arrBuf, renderedBlob.type || 'audio/wav');
  const durationSec = Math.max(0.5, audioBuffer.duration);

  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 720;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Canvas 2D context unavailable.');

  const peaks = computeWaveformPeaks(audioBuffer.getChannelData(0), 56);
  const canvasStream = canvas.captureStream(24);
  const dest = ctx.createMediaStreamDestination();
  const src = ctx.createBufferSource();
  src.buffer = audioBuffer;
  src.connect(dest);

  const combined = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const mimeCandidates = ['video/webm;codecs=vp8,opus', 'video/webm'];
  const pickedMime =
    mimeCandidates.find((m) => MediaRecorder.isTypeSupported?.(m)) || 'video/webm';

  const recorder = new MediaRecorder(combined, { mimeType: pickedMime });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const renderFrame = (progress: number) => {
    g.fillStyle = '#14171a';
    g.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle radial ambient glow behind waveform
    const grad = g.createRadialGradient(360, 360, 40, 360, 360, 330);
    grad.addColorStop(0, `${accent}33`);
    grad.addColorStop(1, 'rgba(20,23,26,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 720, 720);

    // Brand mark
    g.fillStyle = '#f4f5f7';
    g.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('SRAIN ECHO', 360, 148);

    g.fillStyle = accent;
    g.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText(presetName, 360, 186);

    // Waveform bars
    const barCount = peaks.length;
    const totalW = 540;
    const startX = (720 - totalW) / 2;
    const step = totalW / barCount;
    const barW = Math.max(4, step - 4);
    const activeIdx = Math.floor(progress * barCount);

    for (let i = 0; i < barCount; i += 1) {
      const h = Math.max(18, peaks[i] * 210);
      const x = startX + i * step;
      const y = 360 - h / 2;
      g.fillStyle = i <= activeIdx ? accent : 'rgba(255,255,255,0.18)';
      g.beginPath();
      g.roundRect(x, y, barW, h, 4);
      g.fill();
    }

    // Track title & progress
    g.fillStyle = '#f4f5f7';
    g.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText(title.slice(0, 36), 360, 560);

    g.fillStyle = 'rgba(255,255,255,0.15)';
    g.fillRect(160, 602, 400, 6);
    g.fillStyle = accent;
    g.fillRect(160, 602, 400 * progress, 6);
  };

  return await new Promise((resolve, reject) => {
    let rafId = 0;
    const startTime = performance.now();

    recorder.onerror = () => {
      cancelAnimationFrame(rafId);
      reject(new Error('Could not record social video clip.'));
    };

    recorder.onstop = () => {
      cancelAnimationFrame(rafId);
      onProgress?.(100);
      const blob = new Blob(chunks, { type: pickedMime });
      const safeName = title.replace(/[^a-zA-Z0-9_-]+/g, '_') || 'SRAIN_Echo';
      resolve({
        blob,
        filename: `${safeName}_social_video.webm`,
        mimeType: pickedMime,
      });
    };

    renderFrame(0);
    recorder.start(150);
    src.start();

    const tick = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      const pct = Math.min(1, elapsed / durationSec);
      renderFrame(pct);
      onProgress?.(Math.round(pct * 100));
      if (pct < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    src.onended = () => {
      window.setTimeout(() => {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      }, 120);
    };
  });
}
