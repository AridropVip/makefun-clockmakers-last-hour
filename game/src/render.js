// Painter for The Clockmaker's Last Hour: one moonlit study in a single
// 1280x480 frame. Immediate-mode primitives only (rect, poly, circle,
// ellipse, line, ring), so the browser shell and the screenshot renderer
// share this exact code. Every lock, the star clue, the keypad and the
// inventory are visible together in the room frame.

import { drawText, textWidth, wrapText } from './font.js';
import { HOTSPOTS, ITEMS, MOTHS, buttonsFor, locksOpen, objectiveOf, rankOf, scoreOf } from './state.js';

const INK = [18, 16, 34];
const WALL = [43, 52, 82];
const WALL_D = [32, 40, 66];
const WOOD = [92, 58, 38];
const WOOD_D = [64, 38, 26];
const WOOD_L = [128, 84, 50];
const BRASS = [212, 164, 74];
const BRASS_D = [150, 108, 42];
const PAPER = [238, 222, 182];
const MOON = [240, 238, 214];
const TEAL = [64, 150, 148];
const RED = [196, 70, 66];
const GREEN = [96, 196, 120];
const PLUM = [96, 58, 92];

function rnd(seed) {
  const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function box(g, x, y, w, h, fill, border, alpha = 1) {
  g.rect(x, y, w, h, fill, alpha);
  if (border) {
    g.rect(x, y, w, 2, border, alpha);
    g.rect(x, y + h - 2, w, 2, border, alpha);
    g.rect(x, y, 2, h, border, alpha);
    g.rect(x + w - 2, y, 2, h, border, alpha);
  }
}

function star(g, cx, cy, r, color, alpha = 1) {
  g.poly([[cx, cy - r], [cx + r * 0.28, cy - r * 0.28], [cx + r, cy], [cx + r * 0.28, cy + r * 0.28],
    [cx, cy + r], [cx - r * 0.28, cy + r * 0.28], [cx - r, cy], [cx - r * 0.28, cy - r * 0.28]], color, alpha);
  g.circle(cx, cy, Math.max(1.6, r * 0.22), MOON, alpha);
}

function plaque(g, x, y, text, open) {
  const w = textWidth(text, 2) + 18;
  box(g, x - w / 2, y, w, 26, open ? [34, 74, 48] : [52, 36, 30], open ? GREEN : BRASS_D);
  drawText(g, text, x, y + 6, 2, open ? [190, 240, 200] : PAPER, 'center');
}

function drawRoomShell(g, s, t) {
  g.rect(0, 40, 1280, 370, WALL);
  for (let i = 0; i < 8; i++) g.rect(0, 40 + i * 34, 1280, 17, WALL_D, 0.35);
  // Side walls in perspective, ceiling beams, wainscot.
  g.poly([[0, 40], [70, 78], [70, 372], [0, 410]], [36, 44, 72]);
  g.poly([[1280, 40], [1210, 78], [1210, 372], [1280, 410]], [36, 44, 72]);
  for (let i = 0; i < 5; i++) g.rect(120 + i * 260, 40, 26, 34, WOOD_D);
  g.rect(70, 330, 1140, 42, [52, 62, 92]);
  g.rect(70, 330, 1140, 4, BRASS_D, 0.7);
  for (let i = 0; i < 12; i++) box(g, 92 + i * 94, 338, 72, 26, [46, 56, 84], [70, 82, 116]);
  // Floorboards converging, rug in the middle.
  g.poly([[0, 410], [70, 372], [1210, 372], [1280, 410]], [74, 48, 34]);
  for (let i = 0; i <= 10; i++) {
    const x = 70 + i * 114;
    g.line(x, 372, x + (x - 640) * 0.22, 410, WOOD_D, 2, 0.8);
  }
  g.poly([[392, 410], [470, 376], [830, 376], [918, 410]], PLUM);
  g.poly([[430, 410], [496, 384], [806, 384], [876, 410]], [122, 74, 110]);
  for (let i = 0; i < 9; i++) star(g, 500 + i * 38, 397, 5, BRASS, 0.55);
  // Moonlight shaft from the window and the hanging lamp's warm pool.
  g.poly([[268, 300], [420, 300], [560, 410], [330, 410]], [190, 214, 255], 0.13);
  g.line(828, 40, 828, 74, INK, 3);
  g.poly([[800, 96], [856, 96], [840, 72], [816, 72]], BRASS_D);
  g.circle(828, 100, 9, [255, 214, 130]);
  const flicker = 0.035 + Math.sin(t * 7.3) * 0.006;
  g.circle(828, 104, 118, [255, 196, 110], flicker);
  g.circle(828, 104, 84, [255, 206, 124], flicker);
  g.circle(828, 104, 50, [255, 220, 150], flicker + 0.02);
}

function drawBookshelf(g, s) {
  box(g, 34, 92, 178, 286, WOOD_D, WOOD_L);
  const palette = [[150, 64, 58], [58, 110, 116], [196, 150, 74], [84, 70, 140], [70, 128, 84], [170, 104, 60]];
  for (let shelf = 0; shelf < 4; shelf++) {
    const y = 108 + shelf * 66;
    g.rect(42, y + 52, 162, 6, WOOD_L);
    let x = 46;
    let n = 0;
    while (x < 192 && n < 14) {
      const bw = 9 + Math.floor(rnd(shelf * 31 + n * 7) * 8);
      const bh = 38 + Math.floor(rnd(shelf * 17 + n * 13) * 12);
      if (rnd(shelf * 41 + n * 3) > 0.12) {
        g.rect(x, y + 52 - bh, bw, bh, palette[Math.floor(rnd(n * 5 + shelf) * palette.length)]);
        g.rect(x + 1, y + 52 - bh + 5, bw - 2, 3, BRASS, 0.8);
      }
      x += bw + 2;
      n++;
    }
  }
  // A small globe and the notebook that opens the book panel.
  g.circle(178, 150, 17, TEAL);
  g.ellipse(172, 144, 8, 5, [120, 190, 130]);
  g.line(164, 168, 192, 168, BRASS_D, 3);
  box(g, 58, 326, 54, 40, [120, 44, 52], BRASS);
  drawText(g, 'NOTES', 85, 342, 1, PAPER, 'center');
}

const PANE_STARS = [3, 1, 4];
function drawWindow(g, s, t) {
  box(g, 252, 66, 182, 238, WOOD_D, BRASS_D);
  g.rect(262, 76, 162, 218, [16, 24, 54]);
  for (let i = 0; i < 40; i++) {
    const x = 268 + rnd(i * 3 + 1) * 150;
    const y = 82 + rnd(i * 7 + 2) * 200;
    g.circle(x, y, 1.4, MOON, 0.35 + rnd(i) * 0.4);
  }
  // Crescent moon in the arch, clear of the three counted panes below.
  g.circle(343, 104, 20, MOON);
  g.circle(354, 98, 17, [16, 24, 54]);
  g.rect(262, 132, 162, 5, WOOD_L);
  for (let pane = 0; pane < 3; pane++) {
    const x = 262 + pane * 54;
    if (pane > 0) g.rect(x - 2, 132, 5, 162, WOOD_L);
    const count = PANE_STARS[pane];
    const spots = [[27, 34], [14, 76], [40, 78], [27, 118]];
    for (let i = 0; i < count; i++) {
      const tw = 1 + Math.sin(t * 2 + i * 1.7 + pane) * 0.12;
      star(g, x + spots[i][0], 140 + spots[i][1], 11 * tw, [255, 226, 140]);
    }
  }
  // Rooftop silhouettes along the sill.
  g.poly([[262, 294], [262, 268], [292, 252], [322, 268], [352, 256], [386, 270], [424, 258], [424, 294]], [10, 14, 34]);
  // Brass tally dots under each pane echo the count, hidden in plain sight.
  for (let pane = 0; pane < 3; pane++) {
    const x = 262 + pane * 54;
    const count = PANE_STARS[pane];
    for (let i = 0; i < count; i++) g.circle(x + 27 + (i - (count - 1) / 2) * 13, 286, 3.4, BRASS);
  }
  g.rect(246, 300, 194, 10, WOOD_L);
  plaque(g, 343, 310, 'COUNT STARS', s.safeOpen);
}

function drawClock(g, s, t) {
  box(g, 486, 64, 82, 272, WOOD_D, WOOD_L);
  box(g, 494, 72, 66, 66, WOOD, BRASS_D);
  g.circle(527, 105, 29, PAPER);
  g.ring(527, 105, 29, 3, BRASS_D);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.circle(527 + Math.sin(a) * 24, 105 - Math.cos(a) * 24, i % 3 === 0 ? 2.6 : 1.4, INK);
  }
  const hour = s.clockWound ? 9 + 26 / 60 : 7 + 4 / 60;
  const minute = s.clockWound ? 26 : 4;
  const ha = ((hour % 12) / 12) * Math.PI * 2;
  const ma = (minute / 60) * Math.PI * 2;
  g.line(527, 105, 527 + Math.sin(ha) * 15, 105 - Math.cos(ha) * 15, INK, 4);
  g.line(527, 105, 527 + Math.sin(ma) * 23, 105 - Math.cos(ma) * 23, RED, 3);
  g.circle(527, 105, 3.5, BRASS_D);
  drawText(g, s.clockWound ? '9:26' : '7:04', 527, 142, 2, s.clockWound ? GREEN : PAPER, 'center');
  // Pendulum behind glass: still until wound, then swinging.
  box(g, 498, 168, 58, 128, [24, 30, 52], BRASS_D);
  const swing = s.clockWound ? Math.sin(t * 3.4) * 14 : 9;
  g.line(527, 176, 527 + swing, 262, BRASS, 3);
  g.circle(527 + swing, 272, 13, BRASS);
  g.ring(527 + swing, 272, 13, 2, BRASS_D);
  g.rect(520, 306, 14, 14, s.clockWound ? GREEN : INK);
  drawText(g, s.clockWound ? 'TICK' : 'SLEEPING', 527, 338, 1, s.clockWound ? GREEN : PAPER, 'center');
}

function drawPaintingAndSafe(g, s, t) {
  if (!s.paintingOpen) {
    box(g, 614, 84, 152, 168, [70, 48, 22], BRASS);
    g.rect(626, 96, 128, 144, [22, 34, 70]);
    g.circle(700, 138, 24, MOON);
    g.circle(712, 130, 20, [22, 34, 70]);
    for (let i = 0; i < 12; i++) star(g, 638 + rnd(i * 9) * 104, 104 + rnd(i * 4) * 70, 4, MOON, 0.8);
    g.poly([[626, 240], [626, 206], [662, 188], [698, 206], [724, 192], [754, 208], [754, 240]], [12, 18, 40]);
    g.circle(690, 226, 5, BRASS);
    g.rect(688, 226, 4, 10, BRASS);
    plaque(g, 690, 256, 'PAINTING', false);
    return;
  }
  // Painting swung open on its hinge; the safe behind it, dial out.
  g.poly([[614, 84], [566, 104], [566, 232], [614, 252]], [70, 48, 22]);
  g.poly([[606, 96], [574, 110], [574, 222], [606, 238]], [22, 34, 70]);
  g.circle(590, 140, 10, MOON);
  g.circle(595, 135, 8, [22, 34, 70]);
  star(g, 588, 176, 5, MOON, 0.85);
  star(g, 596, 204, 4, MOON, 0.7);
  box(g, 620, 90, 140, 156, [52, 58, 70], [130, 140, 158]);
  box(g, 630, 100, 120, 136, s.safeOpen ? [30, 36, 46] : [66, 74, 88], BRASS_D);
  if (s.safeOpen) {
    g.rect(642, 116, 96, 86, [18, 22, 30]);
    g.rect(642, 158, 96, 4, [90, 100, 118]);
    g.circle(690, 138, 17, [40, 46, 58]);
    g.ring(690, 138, 17, 3, BRASS);
    g.line(690, 138, 702, 150, RED, 3);
    drawText(g, 'SAFE OPEN', 690, 172, 2, GREEN, 'center');
    drawText(g, '3-1-4', 690, 192, 2, BRASS, 'center');
  } else {
    g.circle(690, 158, 40, [40, 46, 58]);
    g.ring(690, 158, 40, 4, BRASS);
    for (let n = 0; n < 10; n++) {
      const a = (n / 10) * Math.PI * 2 - Math.PI / 2;
      drawText(g, String(n), 690 + Math.cos(a) * 30, 154 + Math.sin(a) * 30, 1, n === s.safeDial ? GREEN : PAPER, 'center');
    }
    const a = (s.safeDial / 10) * Math.PI * 2 - Math.PI / 2;
    g.line(690, 158, 690 + Math.cos(a) * 24, 158 + Math.sin(a) * 24, RED, 4);
    g.circle(690, 158, 7, BRASS);
    drawText(g, s.safeSeq.length ? `SET ${s.safeSeq.join('-')}` : 'DIAL', 690, 210, 1, PAPER, 'center');
  }
  g.circle(742, 168, 9, BRASS);
  plaque(g, 690, 240, s.safeOpen ? '2 SAFE OPEN' : '2 SAFE DIAL', s.safeOpen);
}

function drawDesk(g, s, t) {
  g.rect(596, 276, 252, 12, WOOD_L);
  g.rect(606, 288, 232, 84, WOOD);
  g.rect(614, 372, 16, 22, WOOD_D);
  g.rect(814, 372, 16, 22, WOOD_D);
  // Papers, inkwell and a candle on top.
  g.poly([[630, 276], [640, 264], [696, 264], [704, 276]], PAPER);
  g.poly([[706, 276], [716, 266], [762, 266], [770, 276]], [224, 206, 168]);
  g.line(646, 270, 690, 270, INK, 2, 0.45);
  g.line(722, 271, 756, 271, INK, 2, 0.45);
  g.rect(782, 258, 16, 18, INK);
  g.rect(616, 248, 10, 28, PAPER);
  const fl = 1 + Math.sin(t * 9) * 0.18;
  g.ellipse(621, 240, 5, 9 * fl, [255, 190, 90]);
  g.circle(621, 242, 26, [255, 180, 90], 0.12);
  // The drawer itself: wheels and handle, slid open once solved.
  const dy = s.drawerOpen ? 14 : 0;
  box(g, 622, 296 + dy, 200, 62, s.drawerOpen ? [48, 32, 22] : WOOD_D, BRASS_D);
  if (s.drawerOpen) g.rect(630, 300, 184, 16, [24, 16, 12]);
  for (let i = 0; i < 3; i++) {
    const x = 652 + i * 52;
    box(g, x, 308 + dy, 40, 36, [30, 30, 44], BRASS);
    drawText(g, String(s.drawerDigits[i]), x + 20, 317 + dy, 3, s.drawerOpen ? GREEN : PAPER, 'center');
  }
  g.ring(722, 352 + dy, 9, 3, BRASS);
  plaque(g, 722, 382, s.drawerOpen ? '1 DRAWER OPEN' : '1 DRAWER', s.drawerOpen);
}

function drawFernAndChair(g, s) {
  // Armchair the cat has claimed, fern beside it.
  box(g, 856, 300, 96, 82, [88, 44, 62], [120, 64, 86]);
  box(g, 848, 336, 24, 52, [76, 38, 54], [120, 64, 86]);
  box(g, 936, 336, 24, 52, [76, 38, 54], [120, 64, 86]);
  g.rect(876, 344, 56, 26, [150, 96, 70]);
  g.poly([[884, 382], [924, 382], [916, 340], [892, 340]], [150, 84, 54]);
  g.rect(888, 332, 32, 12, [176, 102, 64]);
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.34;
    const len = 62 + rnd(i * 6) * 34;
    const ex = 904 + Math.cos(a) * len;
    const ey = 336 + Math.sin(a) * len;
    g.line(904, 336, ex, ey, [52, 140, 84], 3);
    g.ellipse(ex, ey, 9, 3.5, [70, 168, 100], 0.9);
    g.ellipse((904 + ex) / 2, (336 + ey) / 2, 7, 3, [62, 154, 92], 0.85);
  }
}

function drawDoor(g, s, t) {
  if (s.doorOpen) {
    g.rect(1006, 66, 172, 322, [24, 38, 78]);
    g.circle(1108, 128, 30, MOON);
    g.circle(1122, 118, 25, [24, 38, 78]);
    for (let i = 0; i < 16; i++) star(g, 1020 + rnd(i * 8) * 140, 82 + rnd(i * 5) * 150, 5, MOON, 0.9);
    g.poly([[1006, 388], [1006, 300], [1052, 272], [1100, 300], [1136, 280], [1178, 306], [1178, 388]], [12, 18, 42]);
    for (let i = 0; i < 8; i++) g.rect(1024 + i * 18, 322 + (i % 3) * 16, 8, 10, [255, 206, 120], 0.9);
    g.poly([[1006, 66], [946, 96], [946, 388], [1006, 388]], WOOD_D);
    g.poly([[998, 84], [958, 106], [958, 368], [998, 368]], WOOD);
    plaque(g, 1092, 356, '3 DOOR OPEN', true);
  } else {
    box(g, 1006, 66, 172, 322, WOOD_D, WOOD_L);
    box(g, 1022, 84, 64, 128, WOOD, WOOD_L);
    box(g, 1098, 84, 64, 128, WOOD, WOOD_L);
    box(g, 1022, 230, 64, 140, WOOD, WOOD_L);
    box(g, 1098, 230, 64, 140, WOOD, WOOD_L);
    g.circle(1152, 238, 9, BRASS);
    g.rect(1100, 120, 56, 22, [30, 34, 52]);
    drawText(g, 'EXIT', 1128, 127, 1, RED, 'center');
    plaque(g, 1092, 356, '3 DOOR', false);
  }
  // Keypad beside the door, display and mini grid always readable.
  box(g, 1188, 176, 62, 108, [30, 34, 48], BRASS_D);
  box(g, 1196, 184, 46, 22, [14, 26, 22], GREEN);
  drawText(g, (s.keypadEntry || '').padEnd(4, '-'), 1219, 191, 1, GREEN, 'center');
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      g.rect(1197 + c * 16, 214 + r * 16, 12, 12, [70, 80, 100]);
    }
  }
  g.circle(1219, 168, 5, s.doorOpen ? GREEN : RED);
  drawText(g, 'KEYPAD', 1219, 290, 1, PAPER, 'center');
}

function drawCat(g, s, t) {
  const breathe = Math.sin(t * 1.6) * 1.5;
  g.ellipse(545, 386, 52, 17 + breathe * 0.4, [58, 52, 74]);
  for (let i = 0; i < 4; i++) g.line(528 + i * 16, 374, 534 + i * 16, 392, [44, 40, 60], 4, 0.8);
  g.circle(500, 378, 17, [66, 60, 84]);
  g.poly([[486, 368], [488, 350], [500, 362]], [66, 60, 84]);
  g.poly([[502, 362], [514, 350], [516, 368]], [66, 60, 84]);
  g.poly([[490, 364], [491, 356], [497, 362]], [196, 130, 140]);
  g.line(490, 380, 498, 380, INK, 2);
  g.circle(506, 386, 2.4, [196, 130, 140]);
  g.line(596, 388, 626, 378 + Math.sin(t * 1.6) * 3, [58, 52, 74], 6);
  drawText(g, 'Z', 478, 344 + Math.sin(t * 1.6) * 2, 2, [170, 190, 230], 'center', 0.8);
  drawText(g, 'Z', 462, 328 + Math.sin(t * 1.6 + 1) * 2, 1, [170, 190, 230], 'center', 0.6);
}

function drawMoths(g, s, t) {
  for (const m of MOTHS) {
    if (s.moths.includes(m.id)) continue;
    const cx = m.x + m.w / 2;
    const cy = m.y + m.h / 2 + Math.sin(t * 2.4 + cx) * 1.5;
    g.ellipse(cx - 7, cy, 8, 5, BRASS, 0.95);
    g.ellipse(cx + 7, cy, 8, 5, BRASS, 0.95);
    g.ellipse(cx, cy, 3, 7, BRASS_D);
    star(g, cx, cy - 12, 4, [255, 230, 150], 0.9);
  }
}

function itemIcon(g, item, cx, cy) {
  if (item === 'key') {
    g.ring(cx - 12, cy, 9, 4, BRASS);
    g.line(cx - 4, cy, cx + 20, cy, BRASS, 5);
    g.line(cx + 14, cy, cx + 14, cy + 9, BRASS, 4);
    g.line(cx + 21, cy, cx + 21, cy + 7, BRASS, 4);
  } else if (item === 'crank') {
    g.ring(cx - 14, cy, 8, 4, [170, 180, 196]);
    g.line(cx - 7, cy, cx + 8, cy, [170, 180, 196], 5);
    g.line(cx + 8, cy, cx + 8, cy - 13, [170, 180, 196], 5);
    g.line(cx + 8, cy - 13, cx + 22, cy - 13, WOOD_L, 6);
  } else {
    g.poly([[cx - 14, cy - 14], [cx + 10, cy - 14], [cx + 16, cy - 6], [cx + 16, cy + 14], [cx - 14, cy + 14]], PAPER);
    g.line(cx - 9, cy - 6, cx + 10, cy - 6, INK, 2, 0.6);
    g.line(cx - 9, cy, cx + 10, cy, INK, 2, 0.6);
    g.line(cx - 9, cy + 6, cx + 4, cy + 6, INK, 2, 0.6);
  }
}

function drawHud(g, s) {
  g.rect(0, 0, 1280, 40, [16, 18, 34]);
  g.rect(0, 38, 1280, 2, BRASS_D);
  drawText(g, "THE CLOCKMAKER'S LAST HOUR", 16, 13, 2, BRASS);
  const mm = String(Math.floor(s.elapsed / 60)).padStart(2, '0');
  const ss = String(Math.floor(s.elapsed % 60)).padStart(2, '0');
  drawText(g, `TIME ${mm}:${ss}`, 470, 13, 2, PAPER);
  drawText(g, `LOCKS ${locksOpen(s)}/3`, 640, 13, 2, locksOpen(s) === 3 ? GREEN : PAPER);
  drawText(g, `MOTHS ${s.moths.length}/3`, 790, 13, 2, BRASS);
  drawText(g, `SCORE ${scoreOf(s)}`, 920, 13, 2, PAPER);
}

function drawBottom(g, s) {
  g.rect(0, 410, 1280, 70, [16, 18, 34]);
  g.rect(0, 410, 1280, 2, BRASS_D);
  drawText(g, 'INVENTORY', 16, 424, 2, BRASS);
  drawText(g, 'CLICK AN ITEM,', 16, 444, 1, [170, 180, 210]);
  drawText(g, 'THEN ITS LOCK', 16, 454, 1, [170, 180, 210]);
  for (let i = 0; i < 4; i++) {
    const x = 150 + i * 118;
    const item = s.inventory[i];
    box(g, x, 420, 110, 48, item ? [38, 42, 66] : [24, 26, 44], s.selected === item && item ? GREEN : BRASS_D);
    if (item) {
      itemIcon(g, item, x + 55, 438);
      drawText(g, ITEMS[item].name, x + 55, 456, 1, PAPER, 'center');
    } else drawText(g, '- EMPTY -', x + 55, 440, 1, [110, 118, 150], 'center');
  }
  const lines = wrapText(s.message, 590, 1).slice(0, 3);
  lines.forEach((line, i) => drawText(g, line, 648, 422 + i * 13, 1, [226, 232, 250]));
  drawText(g, objectiveOf(s), 648, 464, 1, BRASS);
}

function drawButtons(g, s, onlyPanel) {
  for (const b of buttonsFor(s)) {
    const inPanel = b.y >= 100 && s.panel;
    if (onlyPanel && !inPanel) continue;
    if (!onlyPanel && inPanel) continue;
    const isItem = b.id.startsWith('item:');
    if (isItem) continue; // inventory slots are painted by drawBottom
    box(g, b.x, b.y, b.w, b.h, [44, 50, 78], BRASS);
    const scale = textWidth(b.label, 2) <= b.w - 10 && b.h >= 34 ? 2 : 1;
    drawText(g, b.label, b.x + b.w / 2, b.y + b.h / 2 - (scale === 2 ? 7 : 4), scale, PAPER, 'center');
  }
}

function panelShell(g, s, x, y, w, h, title) {
  g.rect(0, 40, 1280, 370, [8, 8, 20], 0.55);
  const shakeX = s.shake > 0 ? Math.sin(s.shake * 40) * 5 * s.shake : 0;
  box(g, x + shakeX, y, w, h, [34, 38, 62], BRASS);
  box(g, x + shakeX + 8, y + 8, w - 16, h - 16, [42, 48, 76], BRASS_D);
  drawText(g, title, x + shakeX + w / 2, y + 22, 3, BRASS, 'center');
  return shakeX;
}

function drawPanel(g, s, t) {
  if (!s.panel) return;
  if (s.panel === 'start') {
    panelShell(g, s, 290, 66, 700, 348, "THE CLOCKMAKER'S");
    drawText(g, 'LAST HOUR', 640, 104, 4, MOON, 'center');
    const story = [
      'Midnight. The study door clicked shut behind you,',
      'and its keypad wants four digits you do not have.',
      'One room, three locks, and everything in it answers',
      'something else: a stopped clock, a starry window,',
      'a painting that is heavier than it looks.',
    ];
    story.forEach((line, i) => drawText(g, line, 640, 152 + i * 20, 2, PAPER, 'center'));
    drawText(g, 'CLICK THE ROOM - ARROWS + ENTER WORK TOO', 640, 268, 1, [170, 190, 230], 'center');
    drawText(g, 'H HINT (ONCE STALLED) - M SOUND - ESC STEP BACK', 640, 284, 1, [170, 190, 230], 'center');
    drawText(g, 'THREE BRASS MOTHS HIDE IN PLAIN SIGHT. +150 EACH.', 640, 308, 1, BRASS, 'center');
  } else if (s.panel === 'drawer') {
    panelShell(g, s, 340, 92, 600, 322, 'LOCK 1 - DESK DRAWER');
    drawText(g, 'THREE WHEELS. THE ROOM REMEMBERS AN HOUR.', 640, 140, 1, [190, 200, 230], 'center');
    for (let i = 0; i < 3; i++) {
      const x = 468 + i * 128;
      box(g, x, 244, 84, 42, [22, 24, 42], BRASS);
      drawText(g, String(s.drawerDigits[i]), x + 42, 252, 4, PAPER, 'center');
    }
    drawText(g, 'TYPE DIGITS OR CLICK + AND -', 640, 172, 1, [150, 162, 200], 'center');
  } else if (s.panel === 'safe') {
    panelShell(g, s, 340, 84, 600, 330, 'LOCK 2 - WALL SAFE');
    drawText(g, 'TURN THE DIAL TO THE STARS, PANE BY PANE.', 640, 132, 1, [190, 200, 230], 'center');
    g.circle(640, 262, 82, [40, 46, 58]);
    g.ring(640, 262, 82, 5, BRASS);
    g.ring(640, 262, 58, 2, BRASS_D);
    for (let n = 0; n < 10; n++) {
      const a = (n / 10) * Math.PI * 2 - Math.PI / 2;
      const x = 640 + Math.cos(a) * 69;
      const y = 262 + Math.sin(a) * 69;
      if (n === s.safeDial) g.circle(x, y, 13, GREEN, 0.35);
      drawText(g, String(n), x, y - 7, 2, n === s.safeDial ? GREEN : PAPER, 'center');
    }
    const a = (s.safeDial / 10) * Math.PI * 2 - Math.PI / 2;
    g.line(640, 262, 640 + Math.cos(a) * 50, 262 + Math.sin(a) * 50, RED, 5);
    g.circle(640, 262, 14, BRASS);
    drawText(g, String(s.safeDial), 640, 255, 2, INK, 'center');
    for (let i = 0; i < 3; i++) {
      box(g, 566 + i * 56, 150, 44, 34, [22, 24, 42], BRASS_D);
      drawText(g, s.safeSeq[i] !== undefined ? String(s.safeSeq[i]) : '-', 588 + i * 56, 158, 3, GREEN, 'center');
    }
  } else if (s.panel === 'keypad') {
    panelShell(g, s, 430, 84, 420, 330, 'LOCK 3 - DOOR KEYPAD');
    box(g, 520, 138, 240, 44, [14, 26, 22], GREEN);
    drawText(g, (s.keypadEntry || '').padEnd(4, '-').split('').join(' '), 640, 148, 3, GREEN, 'center');
    drawText(g, 'FOUR DIGITS. THE CLOCK KNOWS THEM.', 640, 116, 1, [190, 200, 230], 'center');
  } else if (s.panel === 'note1' || s.panel === 'note2' || s.panel === 'book') {
    panelShell(g, s, 360, 96, 560, 318, s.panel === 'book' ? "CLOCKMAKER'S NOTEBOOK" : 'A NOTE, IN PENCIL');
    g.poly([[410, 150], [850, 150], [870, 356], [390, 356]], PAPER);
    const text = s.panel === 'book'
      ? 'Seventh of the month. The tall clock stopped at 7:04 and will not be hurried. I keep the drawer honest with the hour it died. The safe behind the moon painting turns to the stars, pane by pane. And the door - the door takes the hour the clock wakes to. Wind it, and read.'
      : ITEMS[s.panel].blurb;
    wrapText(text, 400, 2).slice(0, 8).forEach((line, i) => {
      drawText(g, line, 640, 176 + i * 22, 2, [52, 44, 36], 'center');
    });
  } else if (s.panel === 'help') {
    panelShell(g, s, 340, 84, 600, 330, 'HOW TO ESCAPE');
    const lines = [
      'CLICK ANYTHING THAT LOOKS INTERESTING.',
      'ITEMS GO TO THE INVENTORY BAR BELOW.',
      'CLICK AN ITEM, THEN CLICK ITS LOCK,',
      'OR JUST CLICK THE LOCK HOLDING IT.',
      'KEYBOARD: ARROWS CHOOSE, ENTER USES,',
      'DIGITS TYPE INTO LOCKS, ESC STEPS BACK.',
      'H ASKS FOR A HINT ONCE THE ROOM STALLS.',
      'WRONG TRIES AND HINTS COST SCORE.',
      'FIND 3 BRASS MOTHS FOR +150 EACH.',
    ];
    lines.forEach((line, i) => drawText(g, line, 640, 146 + i * 24, 2, PAPER, 'center'));
  } else if (s.panel === 'ending') {
    box(g, 300, 104, 520, 312, [24, 34, 58], BRASS);
    box(g, 310, 114, 500, 292, [32, 44, 72], BRASS_D);
    drawText(g, 'YOU ESCAPED', 560, 134, 4, MOON, 'center');
    drawText(g, 'THE CLOCK TICKS ON WITHOUT YOU.', 560, 176, 1, [190, 200, 230], 'center');
    const mm = String(Math.floor((s.finishedAt ?? s.elapsed) / 60)).padStart(2, '0');
    const ss = String(Math.floor((s.finishedAt ?? s.elapsed) % 60)).padStart(2, '0');
    drawText(g, `TIME ${mm}:${ss}   MOTHS ${s.moths.length}/3`, 560, 210, 2, PAPER, 'center');
    drawText(g, `HINTS ${s.hintsUsed}   WRONG TRIES ${s.wrong}`, 560, 240, 2, PAPER, 'center');
    drawText(g, `SCORE ${scoreOf(s)}`, 560, 278, 3, BRASS, 'center');
    drawText(g, rankOf(s), 560, 316, 2, GREEN, 'center');
  }
  drawButtons(g, s, true);
}

export function drawFrame(g, s, t = 0) {
  drawRoomShell(g, s, t);
  drawBookshelf(g, s);
  drawWindow(g, s, t);
  drawClock(g, s, t);
  drawPaintingAndSafe(g, s, t);
  drawDesk(g, s, t);
  drawFernAndChair(g, s);
  drawDoor(g, s, t);
  drawCat(g, s, t);
  drawMoths(g, s, t);
  // Hover / keyboard-focus ring with a name tag.
  const focusId = s.hover || (s.focus >= 0 ? HOTSPOTS[s.focus]?.id : null);
  const spot = HOTSPOTS.find((h) => h.id === focusId);
  if (spot && !s.panel) {
    g.rect(spot.x, spot.y, spot.w, 3, MOON, 0.9);
    g.rect(spot.x, spot.y + spot.h - 3, spot.w, 3, MOON, 0.9);
    g.rect(spot.x, spot.y, 3, spot.h, MOON, 0.9);
    g.rect(spot.x + spot.w - 3, spot.y, 3, spot.h, MOON, 0.9);
    const w = textWidth(spot.label, 1) + 16;
    const x = Math.min(Math.max(spot.x + spot.w / 2 - w / 2, 6), 1280 - w - 6);
    const y = spot.y > 90 ? spot.y - 26 : spot.y + spot.h + 6;
    box(g, x, y, w, 20, [16, 18, 34], BRASS);
    drawText(g, spot.label, x + w / 2, y + 6, 1, PAPER, 'center');
  }
  drawHud(g, s);
  drawBottom(g, s);
  drawButtons(g, s, false);
  drawPanel(g, s, t);
}
