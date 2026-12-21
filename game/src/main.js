// Browser shell for The Clockmaker's Last Hour: a Canvas2D adapter for the
// shared painter, mouse and keyboard input, the elapsed timer, and staged
// ?shot= poses for screenshots. All rules live in state.js, all drawing in
// render.js; this file only connects them to the page.

import { playSound } from './audio.js';
import { drawFrame } from './render.js';
import { SHOTS } from './shots.js';
import { HOTSPOTS, MOTHS, W, H, buttonsFor, clickButton, clickHotspot, clickMoth, createState, typeKey } from './state.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// The painter interface render.js draws through, adapted to Canvas2D.
const painter = {
  rect(x, y, w, h, color, alpha = 1) {
    ctx.fillStyle = rgb(color, alpha);
    ctx.fillRect(x, y, w, h);
  },
  poly(points, color, alpha = 1) {
    ctx.fillStyle = rgb(color, alpha);
    ctx.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
  },
  circle(x, y, r, color, alpha = 1) {
    ctx.fillStyle = rgb(color, alpha);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  },
  ellipse(x, y, rx, ry, color, alpha = 1) {
    ctx.fillStyle = rgb(color, alpha);
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  },
  line(x1, y1, x2, y2, color, width = 2, alpha = 1) {
    ctx.strokeStyle = rgb(color, alpha);
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  },
  ring(x, y, r, width, color, alpha = 1) {
    ctx.strokeStyle = rgb(color, alpha);
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  },
};

let state = createState();
const params = new URLSearchParams(location.search);
const shotIndex = Number(params.get('shot'));
const staged = params.has('shot') && SHOTS[shotIndex] ? SHOTS[shotIndex] : null;
if (staged) state = staged.make();

function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

function toGame(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

function afterAction() {
  if (state.sound) playSound(state.sound, state.muted);
  state.sound = null;
  status.textContent = state.message;
}

canvas.addEventListener('pointermove', (event) => {
  const p = toGame(event);
  const spot = state.panel ? null : HOTSPOTS.find((h) => inside(p, h));
  state.hover = spot ? spot.id : null;
  canvas.style.cursor = spot || buttonsFor(state).some((b) => inside(p, b)) ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (event) => {
  const p = toGame(event);
  const button = buttonsFor(state).find((b) => inside(p, b));
  if (button) {
    if (button.id === 'again') state = createState();
    else clickButton(state, button.id);
    afterAction();
    return;
  }
  if (state.panel) return;
  const moth = MOTHS.find((m) => inside(p, m) && !state.moths.includes(m.id));
  if (moth) {
    clickMoth(state, moth.id);
    afterAction();
    return;
  }
  const spot = HOTSPOTS.find((h) => inside(p, h));
  if (spot) {
    clickHotspot(state, spot.id);
    afterAction();
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === 'h' || key === 'H') { clickButton(state, 'hint'); afterAction(); return; }
  if (key === 'm' || key === 'M') { clickButton(state, 'sound'); afterAction(); return; }
  if (key === 'r' || key === 'R') { state = createState(); afterAction(); return; }
  if (typeKey(state, key)) { afterAction(); return; }
  if (!state.panel && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab'].includes(key)) {
    event.preventDefault();
    const back = key === 'ArrowLeft' || key === 'ArrowUp' || (key === 'Tab' && event.shiftKey);
    state.focus = (state.focus + (back ? -1 : 1) + HOTSPOTS.length) % HOTSPOTS.length;
    state.hover = null;
    status.textContent = HOTSPOTS[state.focus].label;
    return;
  }
  if (!state.panel && key === 'Enter' && state.focus >= 0) {
    clickHotspot(state, HOTSPOTS[state.focus].id);
    afterAction();
  }
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!staged && state.panel !== 'start' && !state.doorOpen) state.elapsed += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.4);
  drawFrame(painter, state, staged ? staged.time : now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
status.textContent = state.message;
