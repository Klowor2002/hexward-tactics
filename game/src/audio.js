// A tiny WebAudio synth: bowstring, sword clang, ember whoosh, heal chime,
// river ambience. No audio files, everything is oscillators and noise.

let ctx = null;
function audio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  const ac = audio(); if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination);
  o.start(); o.stop(ac.currentTime + dur);
}

function noise(dur, gain = 0.1, freq = 1200) {
  const ac = audio(); if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start();
}

export const sfx = {
  select() { tone(660, 0.08, 'triangle', 0.06); },
  move() { noise(0.12, 0.05, 500); },
  bow() { noise(0.18, 0.12, 2400); tone(320, 0.15, 'sawtooth', 0.03, 140); },
  sword() { noise(0.1, 0.14, 3400); tone(190, 0.18, 'square', 0.05, 90); },
  fire() { noise(0.45, 0.16, 700); tone(120, 0.4, 'sawtooth', 0.05, 60); },
  heal() { tone(523, 0.25, 'sine', 0.08); setTimeout(() => tone(784, 0.35, 'sine', 0.08), 110); },
  hurt() { tone(220, 0.16, 'square', 0.07, 140); },
  splash() { noise(0.5, 0.18, 900); },
  turn() { tone(392, 0.14, 'triangle', 0.08); setTimeout(() => tone(587, 0.2, 'triangle', 0.08), 120); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.1), i * 160)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.45, 'triangle', 0.1), i * 200)); },
};
