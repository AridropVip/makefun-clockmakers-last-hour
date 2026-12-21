// Synthesised sound for The Clockmaker's Last Hour: no audio files, every
// click, dial tick, chime and meow is a WebAudio oscillator with an envelope.

let ctx = null;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.12, slideTo = null) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + at;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playSound(name, muted) {
  if (!name || muted) return;
  switch (name) {
    case 'click': tone(660, 0, 0.06, 'triangle', 0.06); break;
    case 'tick': tone(1180, 0, 0.04, 'square', 0.035); tone(880, 0.05, 0.04, 'square', 0.03); break;
    case 'beep': tone(880, 0, 0.09, 'sine', 0.09); break;
    case 'buzz': tone(150, 0, 0.28, 'sawtooth', 0.07, 110); break;
    case 'clunk': tone(140, 0, 0.16, 'triangle', 0.16, 80); tone(320, 0.02, 0.08, 'triangle', 0.06); break;
    case 'page': tone(420, 0, 0.12, 'triangle', 0.05, 300); break;
    case 'unlock':
      tone(520, 0, 0.1, 'triangle', 0.1);
      tone(780, 0.09, 0.14, 'triangle', 0.1);
      tone(1040, 0.18, 0.22, 'sine', 0.1);
      break;
    case 'chime':
      [659, 880, 1108].forEach((f, i) => tone(f, i * 0.12, 0.5, 'sine', 0.08));
      break;
    case 'meow':
      tone(620, 0, 0.34, 'sine', 0.09, 940);
      tone(940, 0.3, 0.22, 'sine', 0.07, 560);
      break;
    case 'fanfare':
      [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.6, 'triangle', 0.11));
      tone(1318, 0.55, 0.9, 'sine', 0.09);
      break;
    default: break;
  }
}
