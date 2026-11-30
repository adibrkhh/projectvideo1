#!/usr/bin/env node
// tools/tekstur.mjs — generate tileable paper-grain PNGs (deterministic, no deps).
// SVG feTurbulence renders much darker in the HyperFrames renderer than in a normal
// browser, so grain is baked into small PNG tiles instead.
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "assets", "tekstur");
mkdirSync(OUT, { recursive: true });

function prng(seed) {
  let s = seed >>> 0;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
// Tileable value noise (wraps at the edges).
function noise(size, cell, rnd) {
  const n = size / cell, grid = Array.from({ length: n * n }, rnd);
  const at = (x, y) => grid[((y % n + n) % n) * n + ((x % n + n) % n)];
  const sm = (t) => t * t * (3 - 2 * t);
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = sm(gx - x0), fy = sm(gy - y0);
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
    out[y * size + x] = a + (b - a) * fy;
  }
  return out;
}
function png(path, size, rgba) {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) { raw[y * (size * 4 + 1)] = 0; rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4); }
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
}

// grain: fine speckle + soft blotches, brown, alpha only (multiply-free)
for (const [name, seed, maxA, cells] of [["butir", 7, 34, [2, 8, 32]], ["serat", 3, 26, [1, 4, 16]]]) {
  const S = 256, rnd = prng(seed);
  const layers = cells.map((c) => noise(S, c, rnd));
  const buf = Buffer.alloc(S * S * 4);
  for (let i = 0; i < S * S; i++) {
    const v = layers[0][i] * 0.55 + layers[1][i] * 0.3 + layers[2][i] * 0.15;
    const a = Math.max(0, (v - 0.35) / 0.65) * maxA;
    buf[i * 4] = 92; buf[i * 4 + 1] = 74; buf[i * 4 + 2] = 46; buf[i * 4 + 3] = Math.round(a);
  }
  png(join(OUT, `${name}.png`), S, buf);
  console.log(`tekstur ${name}.png`);
}
