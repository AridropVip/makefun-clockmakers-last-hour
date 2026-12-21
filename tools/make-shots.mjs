// Deterministic screenshot renderer: runs the game's own render.js through
// a small software rasterizer with the same painter interface main.js adapts
// to Canvas2D, and writes the four 1280x480 PNGs. No browser, no fonts, no
// clock, no randomness: same code, same bytes.
//
//   node tools/make-shots.mjs

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { drawFrame } from '../game/src/render.js';
import { SHOTS } from '../game/src/shots.js';
import { W, H } from '../game/src/state.js';

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'screenshots');

class Raster {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.pixels = new Uint8ClampedArray(w * h * 4);
    for (let i = 3; i < this.pixels.length; i += 4) this.pixels[i] = 255;
  }

  blend(x, y, color, alpha) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || alpha <= 0) return;
    const i = (y * this.w + x) * 4;
    const a = Math.min(1, alpha);
    this.pixels[i] = color[0] * a + this.pixels[i] * (1 - a);
    this.pixels[i + 1] = color[1] * a + this.pixels[i + 1] * (1 - a);
    this.pixels[i + 2] = color[2] * a + this.pixels[i + 2] * (1 - a);
    this.pixels[i + 3] = 255;
  }

  span(y, x0, x1, color, alpha) {
    const from = Math.max(0, Math.ceil(Math.min(x0, x1)));
    const to = Math.min(this.w - 1, Math.floor(Math.max(x0, x1)));
    for (let x = from; x <= to; x++) this.blend(x, y, color, alpha);
  }

  rect(x, y, w, h, color, alpha = 1) {
    x = Math.round(x); y = Math.round(y); w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    const y0 = Math.max(0, Math.floor(y));
    const y1 = Math.min(this.h - 1, Math.ceil(y + h) - 1);
    for (let yy = y0; yy <= y1; yy++) this.span(yy, x, x + w - 1, color, alpha);
  }

  poly(points, color, alpha = 1) {
    if (points.length < 3) return;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [, y] of points) {
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(this.h - 1, Math.ceil(maxY)); y++) {
      const scanY = y + 0.5;
      const nodes = [];
      for (let i = 0; i < points.length; i++) {
        const [x1, y1] = points[i];
        const [x2, y2] = points[(i + 1) % points.length];
        if ((y1 <= scanY && y2 > scanY) || (y2 <= scanY && y1 > scanY)) {
          nodes.push(x1 + ((scanY - y1) / (y2 - y1)) * (x2 - x1));
        }
      }
      nodes.sort((a, b) => a - b);
      for (let i = 0; i + 1 < nodes.length; i += 2) this.span(y, nodes[i], nodes[i + 1], color, alpha);
    }
  }

  ellipse(x, y, rx, ry, color, alpha = 1) {
    for (let yy = Math.floor(y - ry); yy <= Math.ceil(y + ry); yy++) {
      const dy = (yy + 0.5 - y) / ry;
      if (Math.abs(dy) > 1) continue;
      const dx = rx * Math.sqrt(1 - dy * dy);
      this.span(yy, x - dx, x + dx, color, alpha);
    }
  }

  circle(x, y, r, color, alpha = 1) {
    this.ellipse(x, y, r, r, color, alpha);
  }

  ring(x, y, r, width, color, alpha = 1) {
    const steps = Math.max(24, Math.floor(r * 6));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      this.circle(x + Math.cos(a) * r, y + Math.sin(a) * r, width / 2, color, alpha);
    }
  }

  line(x1, y1, x2, y2, color, width = 2, alpha = 1) {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.ceil(dist * 2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      this.circle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, width / 2, color, alpha);
    }
  }
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(raster) {
  const raw = Buffer.alloc((raster.w * 4 + 1) * raster.h);
  for (let y = 0; y < raster.h; y++) {
    raw[y * (raster.w * 4 + 1)] = 0;
    Buffer.from(raster.pixels.buffer, y * raster.w * 4, raster.w * 4)
      .copy(raw, y * (raster.w * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(raster.w, 0);
  ihdr.writeUInt32BE(raster.h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(outDir, { recursive: true });
for (const shot of SHOTS) {
  const raster = new Raster(W, H);
  drawFrame(raster, shot.make(), shot.time);
  const png = encodePng(raster);
  writeFileSync(join(outDir, shot.name), png);
  console.log(`${shot.name} ${png.length} bytes`);
  if (png.length > 262144) throw new Error(`${shot.name} exceeds 256 KiB`);
}
