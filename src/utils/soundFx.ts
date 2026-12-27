// Web Audio API Cricket Stadium Soundboard & Continuous Ground Ambience Loop
// Works 100% offline with zero external audio files.

let audioCtx: AudioContext | null = null;

// Continuous ground ambience nodes
let ambienceActive = false;
let ambienceMasterGain: GainNode | null = null;
let ambienceNodes: AudioNode[] = [];
let ambienceLfo: OscillatorNode | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function createNoiseBuffer(ctx: AudioContext, seconds: number, color: 'white' | 'pink' | 'brown' = 'pink'): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const out = buffer.getChannelData(0);

  if (color === 'white') {
    for (let i = 0; i < length; i++) out[i] = Math.random() * 2 - 1;
    return buffer;
  }

  if (color === 'brown') {
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      out[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = out[i];
      out[i] *= 3.0;
    }
    return buffer;
  }

  // Pink-ish stadium murmur noise
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
    b6 = white * 0.115926;
  }
  return buffer;
}

export function startGroundAmbience(volume = 0.35) {
  const ctx = getCtx();
  if (!ctx) return;
  if (ambienceActive && ambienceMasterGain) {
    setGroundAmbienceVolume(volume);
    return;
  }

  stopGroundAmbience();

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, ctx.currentTime);
  master.gain.exponentialRampToValueAtTime(Math.max(0.001, volume * 0.9), ctx.currentTime + 0.8);
  master.connect(ctx.destination);

  // Layer 1: Warm distant crowd murmur (pink noise bandpass ~480Hz)
  const crowdSource = ctx.createBufferSource();
  crowdSource.buffer = createNoiseBuffer(ctx, 4, 'pink');
  crowdSource.loop = true;

  const crowdFilter = ctx.createBiquadFilter();
  crowdFilter.type = 'bandpass';
  crowdFilter.frequency.value = 480;
  crowdFilter.Q.value = 0.55;

  const crowdGain = ctx.createGain();
  crowdGain.gain.value = 0.85;

  // Gentle organic swell LFO so the stadium feels alive
  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = 0.18;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.22;
  lfo.connect(lfoGain);
  lfoGain.connect(crowdGain.gain);
  lfo.start();

  crowdSource.connect(crowdFilter);
  crowdFilter.connect(crowdGain);
  crowdGain.connect(master);
  crowdSource.start();

  // Layer 2: Soft low stadium rumble (brown noise lowpass ~220Hz)
  const rumbleSource = ctx.createBufferSource();
  rumbleSource.buffer = createNoiseBuffer(ctx, 5, 'brown');
  rumbleSource.loop = true;

  const rumbleFilter = ctx.createBiquadFilter();
  rumbleFilter.type = 'lowpass';
  rumbleFilter.frequency.value = 210;

  const rumbleGain = ctx.createGain();
  rumbleGain.gain.value = 0.35;

  rumbleSource.connect(rumbleFilter);
  rumbleFilter.connect(rumbleGain);
  rumbleGain.connect(master);
  rumbleSource.start();

  // Layer 3: High airy chatter texture (~1600Hz)
  const airSource = ctx.createBufferSource();
  airSource.buffer = createNoiseBuffer(ctx, 3, 'pink');
  airSource.loop = true;

  const airFilter = ctx.createBiquadFilter();
  airFilter.type = 'bandpass';
  airFilter.frequency.value = 1550;
  airFilter.Q.value = 1.2;

  const airGain = ctx.createGain();
  airGain.gain.value = 0.18;

  airSource.connect(airFilter);
  airFilter.connect(airGain);
  airGain.connect(master);
  airSource.start();

  ambienceMasterGain = master;
  ambienceLfo = lfo;
  ambienceNodes = [crowdSource, rumbleSource, airSource, crowdFilter, rumbleFilter, airFilter, crowdGain, rumbleGain, airGain, lfoGain];
  ambienceActive = true;
}

export function setGroundAmbienceVolume(volume: number) {
  if (!audioCtx || !ambienceMasterGain) return;
  const clamped = Math.max(0.001, Math.min(1, volume) * 0.9);
  ambienceMasterGain.gain.cancelScheduledValues(audioCtx.currentTime);
  ambienceMasterGain.gain.setTargetAtTime(clamped, audioCtx.currentTime, 0.12);
}

export function stopGroundAmbience() {
  if (!ambienceActive && ambienceNodes.length === 0) return;
  try {
    ambienceNodes.forEach((node) => {
      if ('stop' in node && typeof (node as AudioBufferSourceNode).stop === 'function') {
        try {
          (node as AudioBufferSourceNode).stop();
        } catch {
          // ignore
        }
      }
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    });
    if (ambienceLfo) {
      try {
        ambienceLfo.stop();
        ambienceLfo.disconnect();
      } catch {
        // ignore
      }
    }
    if (ambienceMasterGain) {
      ambienceMasterGain.disconnect();
    }
  } finally {
    ambienceNodes = [];
    ambienceLfo = null;
    ambienceMasterGain = null;
    ambienceActive = false;
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  start: number,
  duration: number,
  type: OscillatorType = 'triangle',
  gainValue = 0.14
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(gainValue, ctx.currentTime + start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + duration + 0.02);
}

function playCrowdSwell(ctx: AudioContext, duration: number, peakGain = 0.24, centerFreq = 820) {
  const buffer = createNoiseBuffer(ctx, duration, 'pink');
  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(centerFreq * 0.85, ctx.currentTime);
  filter.frequency.linearRampToValueAtTime(centerFreq * 1.25, ctx.currentTime + duration * 0.35);
  filter.frequency.linearRampToValueAtTime(centerFreq * 0.9, ctx.currentTime + duration);
  filter.Q.value = 0.65;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(peakGain, ctx.currentTime + Math.min(0.28, duration * 0.22));
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

function playBatCrack(ctx: AudioContext, strength = 1) {
  // Sharp wooden willow knock
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(720, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(160, ctx.currentTime + 0.06);

  gain.gain.setValueAtTime(0.22 * strength, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.075);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.08);

  // Brief impact snap
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.04, 'white');
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1800;
  bp.Q.value = 2;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.18 * strength, ctx.currentTime);
  ng.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
  noise.connect(bp);
  bp.connect(ng);
  ng.connect(ctx.destination);
  noise.start();
}

function playStumpsRattle(ctx: AudioContext) {
  [0, 0.055, 0.11, 0.18].forEach((offset, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(560 - idx * 90, ctx.currentTime + offset);
    osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + offset + 0.06);
    gain.gain.setValueAtTime(0.11, ctx.currentTime + offset);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + offset);
    osc.stop(ctx.currentTime + offset + 0.07);
  });
}

export type SfxType =
  | 'four'
  | 'six'
  | 'wicket'
  | 'ball'
  | 'bat'
  | 'appeal'
  | 'whistle'
  | 'cheer';

export function playBroadcastSfx(type: SfxType, enabled: boolean) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  switch (type) {
    case 'bat':
      playBatCrack(ctx, 1.0);
      break;
    case 'four':
      playBatCrack(ctx, 1.15);
      playTone(ctx, 523.25, 0.05, 0.18, 'triangle', 0.14);
      playTone(ctx, 659.25, 0.15, 0.22, 'triangle', 0.14);
      playTone(ctx, 783.99, 0.25, 0.35, 'triangle', 0.16);
      playCrowdSwell(ctx, 1.8, 0.34, 920);
      break;
    case 'six':
      playBatCrack(ctx, 1.3);
      playTone(ctx, 440, 0.05, 0.16, 'sawtooth', 0.08);
      playTone(ctx, 554.37, 0.15, 0.18, 'sawtooth', 0.08);
      playTone(ctx, 659.25, 0.25, 0.22, 'sawtooth', 0.09);
      playTone(ctx, 880, 0.35, 0.52, 'triangle', 0.17);
      playCrowdSwell(ctx, 2.6, 0.48, 1020);
      break;
    case 'wicket':
      playStumpsRattle(ctx);
      playTone(ctx, 293.66, 0.08, 0.24, 'sawtooth', 0.14);
      playTone(ctx, 220, 0.22, 0.3, 'sawtooth', 0.14);
      playTone(ctx, 146.83, 0.38, 0.5, 'triangle', 0.16);
      playCrowdSwell(ctx, 2.1, 0.4, 680);
      break;
    case 'appeal':
      playCrowdSwell(ctx, 1.1, 0.32, 1100);
      playTone(ctx, 392, 0, 0.15, 'triangle', 0.1);
      playTone(ctx, 523.25, 0.12, 0.24, 'triangle', 0.12);
      break;
    case 'whistle':
      playTone(ctx, 1950, 0, 0.18, 'sine', 0.07);
      playTone(ctx, 1850, 0.22, 0.28, 'sine', 0.07);
      break;
    case 'cheer':
      playCrowdSwell(ctx, 2.5, 0.44, 960);
      break;
    case 'ball':
    default:
      playBatCrack(ctx, 0.6);
      break;
  }
}
