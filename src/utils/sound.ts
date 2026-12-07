export type SoundEffect =
  | 'boot'
  | 'channelSwitch'
  | 'tuneIn'
  | 'tuneOut'
  | 'sliderTick'
  | 'lockInAlert'
  | 'timerTick'
  | 'poke'
  | 'pokeAngry'
  | 'upload'
  | 'verifyStart'
  | 'verifyPass'
  | 'verifyFail';

export const SOUND_EFFECTS: readonly SoundEffect[] = [
  'boot',
  'channelSwitch',
  'tuneIn',
  'tuneOut',
  'sliderTick',
  'lockInAlert',
  'timerTick',
  'poke',
  'pokeAngry',
  'upload',
  'verifyStart',
  'verifyPass',
  'verifyFail',
] as const;

const MUTE_STORAGE_KEY = 'b0rguii-sfx-muted';

export function shouldThrottleSound(lastPlayedMs: number, nowMs: number, minGapMs: number): boolean {
  return nowMs - lastPlayedMs < minGapMs;
}

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let mutedCache: boolean | null = null;
const lastPlayed = new Map<SoundEffect, number>();

export function isSoundMuted(): boolean {
  if (mutedCache !== null) return mutedCache;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      mutedCache = window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
      return mutedCache;
    }
  } catch {
    // Ignore storage access failures in restricted frames
  }
  mutedCache = false;
  return false;
}

export function setSoundMuted(muted: boolean): void {
  mutedCache = muted;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
    }
  } catch {
    // Ignore storage access failures
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.25);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function scheduleTone(
  ctx: AudioContext,
  opts: {
    type?: OscillatorType;
    freqStart: number;
    freqEnd?: number;
    startOffset?: number;
    duration: number;
    gain: number;
    filterHz?: number;
  }
): void {
  const t0 = ctx.currentTime + (opts.startOffset ?? 0);
  const t1 = t0 + opts.duration;

  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = opts.type ?? 'triangle';
  osc.frequency.setValueAtTime(opts.freqStart, t0);
  if (opts.freqEnd !== undefined && opts.freqEnd !== opts.freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), t1);
  }

  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.linearRampToValueAtTime(opts.gain, t0 + Math.min(0.012, opts.duration * 0.22));
  amp.gain.exponentialRampToValueAtTime(0.0001, t1);

  if (opts.filterHz) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opts.filterHz, t0);
    osc.connect(filter);
    filter.connect(amp);
  } else {
    osc.connect(amp);
  }

  amp.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t1 + 0.015);
}

function scheduleNoiseBurst(
  ctx: AudioContext,
  opts: {
    startOffset?: number;
    duration: number;
    gain: number;
    centerHz: number;
    q?: number;
  }
): void {
  const t0 = ctx.currentTime + (opts.startOffset ?? 0);
  const t1 = t0 + opts.duration;

  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(opts.centerHz, t0);
  filter.Q.setValueAtTime(opts.q ?? 1.4, t0);

  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.linearRampToValueAtTime(opts.gain, t0 + 0.006);
  amp.gain.exponentialRampToValueAtTime(0.0001, t1);

  src.connect(filter);
  filter.connect(amp);
  amp.connect(ctx.destination);
  src.start(t0);
  src.stop(t1 + 0.01);
}

export function playSound(effect: SoundEffect): void {
  if (isSoundMuted()) return;

  const now = Date.now();
  const minGap = effect === 'sliderTick' ? 45 : effect === 'channelSwitch' ? 50 : 20;
  if (shouldThrottleSound(lastPlayed.get(effect) ?? 0, now, minGap)) return;
  lastPlayed.set(effect, now);

  const ctx = getAudioContext();
  if (!ctx) return;

  switch (effect) {
    case 'boot': {
      // CRT tube warm-up sweep + crisp readiness chirp
      scheduleTone(ctx, { type: 'sine', freqStart: 120, freqEnd: 340, duration: 0.22, gain: 0.08 });
      scheduleTone(ctx, { type: 'triangle', freqStart: 520, freqEnd: 780, startOffset: 0.14, duration: 0.12, gain: 0.09, filterHz: 2400 });
      scheduleNoiseBurst(ctx, { duration: 0.07, gain: 0.035, centerHz: 2400, q: 2 });
      break;
    }

    case 'channelSwitch': {
      // Tactile rotary dial click + brief CRT static hiss
      scheduleNoiseBurst(ctx, { duration: 0.075, gain: 0.075, centerHz: 1900, q: 1.1 });
      scheduleTone(ctx, { type: 'square', freqStart: 190, freqEnd: 95, duration: 0.04, gain: 0.055, filterHz: 1100 });
      scheduleTone(ctx, { type: 'triangle', freqStart: 760, freqEnd: 620, startOffset: 0.025, duration: 0.045, gain: 0.045 });
      break;
    }

    case 'tuneIn': {
      // Clean two-tone hardware relay engage
      scheduleTone(ctx, { type: 'triangle', freqStart: 420, freqEnd: 460, duration: 0.065, gain: 0.08, filterHz: 2200 });
      scheduleTone(ctx, { type: 'triangle', freqStart: 640, freqEnd: 690, startOffset: 0.055, duration: 0.09, gain: 0.085, filterHz: 2600 });
      break;
    }

    case 'tuneOut': {
      // Soft descending mechanical release
      scheduleTone(ctx, { type: 'triangle', freqStart: 520, freqEnd: 310, duration: 0.085, gain: 0.07, filterHz: 1800 });
      break;
    }

    case 'sliderTick': {
      // Subtle precision hardware detent click
      scheduleTone(ctx, { type: 'triangle', freqStart: 920, freqEnd: 520, duration: 0.024, gain: 0.04, filterHz: 2200 });
      break;
    }

    case 'lockInAlert': {
      // Heavy mechanical lockdown latch + crimson two-pulse klaxon alert
      scheduleTone(ctx, { type: 'sawtooth', freqStart: 145, freqEnd: 62, duration: 0.14, gain: 0.12, filterHz: 520 });
      scheduleNoiseBurst(ctx, { duration: 0.06, gain: 0.06, centerHz: 900, q: 1.2 });
      scheduleTone(ctx, { type: 'square', freqStart: 580, freqEnd: 440, startOffset: 0.09, duration: 0.12, gain: 0.075, filterHz: 1600 });
      scheduleTone(ctx, { type: 'square', freqStart: 580, freqEnd: 440, startOffset: 0.24, duration: 0.16, gain: 0.08, filterHz: 1600 });
      break;
    }

    case 'timerTick': {
      // Sharp low-volume terminal countdown pip (last 10 seconds)
      scheduleTone(ctx, { type: 'sine', freqStart: 880, freqEnd: 820, duration: 0.04, gain: 0.055 });
      break;
    }

    case 'poke': {
      // Dry synthetic b0rguii vocal chirp (mildly annoyed robot synth)
      scheduleTone(ctx, { type: 'sawtooth', freqStart: 310, freqEnd: 245, duration: 0.07, gain: 0.07, filterHz: 1300 });
      scheduleTone(ctx, { type: 'square', freqStart: 220, freqEnd: 185, startOffset: 0.075, duration: 0.09, gain: 0.065, filterHz: 1100 });
      break;
    }

    case 'pokeAngry': {
      // Hostile glitchy b0rguii warning growl
      scheduleTone(ctx, { type: 'sawtooth', freqStart: 210, freqEnd: 92, duration: 0.24, gain: 0.11, filterHz: 950 });
      scheduleTone(ctx, { type: 'square', freqStart: 158, freqEnd: 74, startOffset: 0.03, duration: 0.22, gain: 0.08, filterHz: 750 });
      scheduleNoiseBurst(ctx, { duration: 0.12, gain: 0.065, centerHz: 1300, q: 0.9 });
      break;
    }

    case 'upload': {
      // Crisp shutter snap + data ingest chirp
      scheduleNoiseBurst(ctx, { duration: 0.045, gain: 0.075, centerHz: 3200, q: 1.5 });
      scheduleTone(ctx, { type: 'triangle', freqStart: 540, freqEnd: 860, startOffset: 0.04, duration: 0.08, gain: 0.07 });
      break;
    }

    case 'verifyStart': {
      // Optical scanner hum sweep
      scheduleTone(ctx, { type: 'sine', freqStart: 320, freqEnd: 640, duration: 0.16, gain: 0.07 });
      scheduleTone(ctx, { type: 'sine', freqStart: 640, freqEnd: 460, startOffset: 0.16, duration: 0.16, gain: 0.065 });
      break;
    }

    case 'verifyPass': {
      // Crisp 3-note cold digital compliance approval chime
      scheduleTone(ctx, { type: 'triangle', freqStart: 523.25, duration: 0.09, gain: 0.085, filterHz: 2800 });
      scheduleTone(ctx, { type: 'triangle', freqStart: 659.25, startOffset: 0.08, duration: 0.09, gain: 0.085, filterHz: 2800 });
      scheduleTone(ctx, { type: 'triangle', freqStart: 783.99, startOffset: 0.16, duration: 0.18, gain: 0.095, filterHz: 3200 });
      break;
    }

    case 'verifyFail': {
      // Harsh industrial rejection buzzer
      scheduleTone(ctx, { type: 'sawtooth', freqStart: 185, freqEnd: 120, duration: 0.16, gain: 0.1, filterHz: 850 });
      scheduleTone(ctx, { type: 'sawtooth', freqStart: 140, freqEnd: 78, startOffset: 0.15, duration: 0.24, gain: 0.11, filterHz: 750 });
      break;
    }
  }
}
