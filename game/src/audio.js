// Synthesised cabin sounds: sonar, clanks, keypad beeps, valve hiss.
// Everything is generated with WebAudio; no audio files ship with the game.

let ctx = null;
let master = null;
let muted = false;
let sonarTimer = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startAmbience();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, gain = 0.15, filterFreq = 1200, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

function startAmbience() {
  // Low hull hum plus a slow sonar ping from the surface ship.
  tone(58, 9999, 'sine', 0.035);
  tone(116, 9999, 'triangle', 0.012);
  const ping = () => {
    tone(880, 1.6, 'sine', 0.05, 860);
    tone(880, 1.6, 'sine', 0.02, 860, 0.35);
    sonarTimer = setTimeout(ping, 7000 + Math.random() * 5000);
  };
  sonarTimer = setTimeout(ping, 2500);
}

export const sfx = {
  click() { tone(1400, 0.06, 'square', 0.05); },
  search() { noise(0.35, 0.12, 700); tone(220, 0.2, 'triangle', 0.08, 180, 0.1); },
  pickup() { tone(660, 0.12, 'sine', 0.14); tone(990, 0.18, 'sine', 0.12, null, 0.09); },
  fuse() { tone(180, 0.1, 'square', 0.12); noise(0.2, 0.1, 3000, 0.05); tone(520, 0.4, 'sine', 0.12, 780, 0.15); },
  key() { tone(1175, 0.09, 'sine', 0.13); },
  keyBad() { tone(196, 0.35, 'square', 0.1, 147); },
  bolt() { noise(0.3, 0.22, 400); tone(98, 0.7, 'sine', 0.25, 65, 0.05); tone(784, 0.3, 'sine', 0.1, null, 0.25); },
  dialGood() { noise(0.5, 0.14, 2400); tone(587, 0.25, 'sine', 0.13); tone(880, 0.35, 'sine', 0.11, null, 0.12); },
  dialBad() { noise(0.4, 0.16, 3600); tone(233, 0.3, 'sawtooth', 0.05, 174); },
  crank() { noise(0.25, 0.14, 500); tone(130, 0.3, 'triangle', 0.14, 90); },
  escape() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.9, 'sine', 0.14, null, i * 0.16));
    noise(1.8, 0.1, 900, 0.2);
  },
  alarm() { tone(440, 0.25, 'square', 0.06); tone(440, 0.25, 'square', 0.06, null, 0.35); },
};
