#!/usr/bin/env node
// tools/sfx.mjs — synthesize the paper SFX bank as WAV files (deterministic, no deps).
// Usage: node tools/sfx.mjs            -> all sounds
//        node tools/sfx.mjs stempel    -> one sound (all its variants)
// Each recipe renders VARIAN variants (name-1.wav, name-2.wav, ...) with small
// pitch/timing differences; `npm run susun` rotates through them.
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "assets", "sfx");
const SR = 44100;
const VARIAN = 3;

// ---------- deterministic noise ----------
function prng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// ---------- tiny DSP ----------
const buf = (sec) => new Float32Array(Math.max(1, Math.round(sec * SR)));
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d)); // attack, exp decay

function biquad(type, f, q = 0.707) {
  const w = (2 * Math.PI * f) / SR, cw = Math.cos(w), sw = Math.sin(w), al = sw / (2 * q);
  let b0, b1, b2, a0, a1, a2;
  if (type === "lp") { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0; }
  else if (type === "hp") { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0; }
  else { b0 = al; b1 = 0; b2 = -al; } // band-pass
  a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => {
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}
// Band-pass with a frequency that changes over time (recomputed per sample block).
function sweepBP(out, src, fAt, q) {
  let f = biquad("bp", fAt(0), q);
  for (let i = 0; i < out.length; i++) {
    if (i % 64 === 0) f = rebuild(f, "bp", fAt(i / SR), q);
    out[i] += f(src[i]);
  }
}
function rebuild(_old, type, freq, q) {
  // Keep it simple: a fresh filter per block is fine for noise sources.
  return biquad(type, Math.min(Math.max(freq, 40), SR / 2.2), q);
}
function mix(out, src, at = 0, gain = 1) {
  const o = Math.round(at * SR);
  for (let i = 0; i < src.length && i + o < out.length; i++) out[i + o] += src[i] * gain;
}
function normalize(b, peak = 0.89) {
  let m = 0;
  for (const v of b) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < b.length; i++) b[i] *= peak / m;
  // 4 ms fade-out to avoid a click at the end
  const n = Math.min(b.length, Math.round(0.004 * SR));
  for (let i = 0; i < n; i++) b[b.length - 1 - i] *= i / n;
  return b;
}

// ---------- building blocks ----------
function noiseBurst(sec, rnd, { a = 0.002, d = 0.05, lp, hp, bp, q = 1 } = {}) {
  const b = buf(sec);
  const fl = lp && biquad("lp", lp), fh = hp && biquad("hp", hp), fb = bp && biquad("bp", bp, q);
  for (let i = 0; i < b.length; i++) {
    let x = rnd() * 2 - 1;
    if (fl) x = fl(x);
    if (fh) x = fh(x);
    if (fb) x = fb(x);
    b[i] = x * env(i / SR, a, d);
  }
  return b;
}
function thump(sec, f0, f1, d, rnd) {
  const b = buf(sec);
  let ph = 0;
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    const f = f1 + (f0 - f1) * Math.exp(-t / 0.03);
    ph += (2 * Math.PI * f) / SR;
    b[i] = Math.sin(ph) * env(t, 0.001, d) + (rnd() * 2 - 1) * 0.02 * env(t, 0.001, d / 3);
  }
  return b;
}
function click(sec, f, rnd, d = 0.006) {
  const b = buf(sec);
  const fb = biquad("bp", f, 3);
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    b[i] = fb(rnd() * 2 - 1) * env(t, 0.0003, d) * 3 + Math.sin(2 * Math.PI * f * 0.5 * t) * env(t, 0.0003, d) * 0.4;
  }
  return b;
}
function grains(sec, rnd, density, { bp = 2500, q = 1.2, d = 0.004, shape = () => 1 } = {}) {
  // Sparse random impulses through a band-pass: paper fibres, pencil grit.
  const b = buf(sec);
  const fb = biquad("bp", bp, q);
  let g = 0;
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    if (rnd() < density / SR) g = 1;
    g *= Math.exp(-1 / (d * SR));
    b[i] = fb((rnd() * 2 - 1) * g) * shape(t / sec);
  }
  return b;
}
function tone(sec, f, rnd, { d = 0.12, type = "sine" } = {}) {
  const b = buf(sec);
  const lp = biquad("lp", 2200);
  for (let i = 0; i < b.length; i++) {
    const t = i / SR, p = (f * t) % 1;
    const x = type === "sine" ? Math.sin(2 * Math.PI * p) : (p < 0.5 ? 1 : -1) * 0.5;
    b[i] = lp(x) * env(t, 0.004, d);
  }
  return b;
}
const hump = (x) => Math.sin(Math.PI * Math.min(Math.max(x, 0), 1)); // 0..1..0

// ---------- recipes: (rnd, v) -> Float32Array ; v = variant 0..VARIAN-1 ----------
const pitch = (v) => [1, 0.92, 1.08, 0.96, 1.04][v % 5];
const RESEP = {
  tempel(rnd, v) { // paper pressed onto paper
    const out = buf(0.22), p = pitch(v);
    mix(out, noiseBurst(0.2, rnd, { a: 0.003, d: 0.035, lp: 2600 * p, hp: 200 }), 0, 0.9);
    mix(out, thump(0.2, 220 * p, 110 * p, 0.04, rnd), 0.002, 0.6);
    return out;
  },
  "selotip-tempel"(rnd, v) { // tape pulled off the roll, then pressed down
    const out = buf(0.62), p = pitch(v);
    mix(out, grains(0.4, rnd, 900, { bp: 3200 * p, q: 0.9, d: 0.003, shape: (x) => hump(x) * (0.6 + x) }), 0, 1.2);
    const pull = buf(0.4), src = buf(0.4);
    for (let i = 0; i < src.length; i++) src[i] = (rnd() * 2 - 1) * hump(i / src.length) * 0.5;
    sweepBP(pull, src, (t) => 1800 * p + 3000 * t, 2);
    mix(out, pull, 0, 0.8);
    mix(out, noiseBurst(0.2, rnd, { a: 0.002, d: 0.03, lp: 1800 }), 0.42, 0.7);
    mix(out, thump(0.2, 160, 90, 0.03, rnd), 0.42, 0.4);
    return out;
  },
  stempel(rnd, v) { // rubber stamp: heavy thump + small clack
    const out = buf(0.35), p = pitch(v);
    mix(out, thump(0.35, 150 * p, 62 * p, 0.09, rnd), 0, 1);
    mix(out, click(0.05, 1600 * p, rnd, 0.008), 0, 0.5);
    mix(out, noiseBurst(0.12, rnd, { a: 0.001, d: 0.02, lp: 1200 }), 0, 0.5);
    return out;
  },
  kres(rnd, v) { // scissors closing through paper
    const out = buf(0.3), p = pitch(v);
    mix(out, noiseBurst(0.18, rnd, { a: 0.01, d: 0.05, bp: 4200 * p, q: 0.8 }), 0, 1);
    mix(out, grains(0.16, rnd, 2500, { bp: 3000 * p, q: 1, d: 0.002 }), 0, 0.8);
    mix(out, click(0.06, 5200 * p, rnd, 0.01), 0.13, 0.9);
    mix(out, click(0.06, 3400 * p, rnd, 0.012), 0.15, 0.6);
    return out;
  },
  "gunting-buka"(rnd, v) { // blades opening: metallic slide + tick
    const out = buf(0.3), p = pitch(v), src = buf(0.22), sl = buf(0.22);
    for (let i = 0; i < src.length; i++) src[i] = (rnd() * 2 - 1) * hump(i / src.length);
    sweepBP(sl, src, (t) => 6000 * p - 9000 * t, 6);
    mix(out, sl, 0, 0.7);
    mix(out, click(0.05, 4500 * p, rnd, 0.006), 0.2, 0.6);
    return out;
  },
  sobek(rnd, v) { // paper tear
    const out = buf(0.45), p = pitch(v);
    mix(out, grains(0.42, rnd, 3000, { bp: 2200 * p, q: 0.7, d: 0.0025, shape: (x) => hump(x * 0.9) }), 0, 1);
    mix(out, noiseBurst(0.42, rnd, { a: 0.05, d: 0.12, bp: 1500 * p, q: 0.6 }), 0, 0.35);
    return out;
  },
  spidol(rnd, v) { // marker stroke
    const out = buf(0.42), p = pitch(v), src = buf(0.38), s = buf(0.38);
    for (let i = 0; i < src.length; i++) src[i] = (rnd() * 2 - 1) * hump(i / src.length);
    sweepBP(s, src, (t) => 2300 * p + 900 * Math.sin(t * 20), 5);
    mix(out, s, 0, 1);
    mix(out, grains(0.38, rnd, 400, { bp: 1800, q: 1, d: 0.003, shape: hump }), 0, 0.3);
    return out;
  },
  pensil(rnd, v) { // pencil scratching
    const out = buf(0.5), p = pitch(v);
    mix(out, grains(0.48, rnd, 4000, { bp: 4800 * p, q: 0.9, d: 0.0015, shape: (x) => hump(x) * (0.7 + 0.3 * Math.sin(x * 40)) }), 0, 1);
    return out;
  },
  ketik(rnd, v) { // burst of typewriter strikes
    const out = buf(0.75), p = pitch(v);
    const n = 6;
    for (let k = 0; k < n; k++) {
      const at = k * 0.1 + rnd() * 0.02;
      mix(out, click(0.05, (2600 + rnd() * 600) * p, rnd, 0.01), at, 0.9);
      mix(out, thump(0.06, 260 * p, 180 * p, 0.012, rnd), at, 0.35);
    }
    mix(out, tone(0.25, 2400 * p, rnd, { d: 0.09 }), n * 0.1, 0.15); // tiny bell
    return out;
  },
  centang(rnd, v) { // quick tick mark: two short pen strokes
    const out = buf(0.3), p = pitch(v);
    for (const [at, f, len] of [[0, 2600, 0.07], [0.08, 3000, 0.14]]) {
      const src = buf(len), s = buf(len);
      for (let i = 0; i < src.length; i++) src[i] = (rnd() * 2 - 1) * hump(i / src.length);
      sweepBP(s, src, (t) => f * p + 4000 * t, 4);
      mix(out, s, at, 1);
    }
    return out;
  },
  salah(rnd, v) { // soft "uh-oh": two descending tones
    const out = buf(0.5), p = pitch(v);
    mix(out, tone(0.25, 392 * p, rnd, { d: 0.12, type: "square" }), 0, 0.6);
    mix(out, tone(0.3, 311 * p, rnd, { d: 0.16, type: "square" }), 0.16, 0.6);
    return out;
  },
  benar(rnd, v) { // two ascending tones
    const out = buf(0.5), p = pitch(v);
    mix(out, tone(0.25, 523 * p, rnd, { d: 0.12 }), 0, 0.6);
    mix(out, tone(0.35, 784 * p, rnd, { d: 0.2 }), 0.12, 0.6);
    return out;
  },
  whoosh(rnd, v) { // camera move between scenes
    const len = 0.5, out = buf(len), src = buf(len), p = pitch(v);
    for (let i = 0; i < src.length; i++) src[i] = (rnd() * 2 - 1) * Math.pow(hump(i / src.length), 1.6);
    sweepBP(out, src, (t) => 300 * p + 2200 * hump(t / len), 1.4);
    return out;
  },
  "balik-halaman"(rnd, v) { // page flip
    const out = buf(0.5), p = pitch(v);
    const src = noiseBurst(0.45, rnd, { a: 0.08, d: 0.12, bp: 1300 * p, q: 0.6 });
    for (let i = 0; i < src.length; i++) src[i] *= 0.6 + 0.4 * Math.sin((i / SR) * 2 * Math.PI * 28);
    mix(out, src, 0, 1);
    mix(out, noiseBurst(0.1, rnd, { a: 0.002, d: 0.03, lp: 2000 }), 0.38, 0.6);
    return out;
  },
};

// Ambience beds (one long file each, mp3).
const AMBIENCE = {
  ruang(rnd) { // quiet room tone with faint distant paper rustle
    const sec = 75, b = buf(sec), lp = biquad("lp", 380), lp2 = biquad("lp", 140);
    let brown = 0;
    for (let i = 0; i < b.length; i++) {
      brown = (brown + (rnd() * 2 - 1) * 0.02) * 0.995;
      b[i] = lp(brown) * 0.8 + lp2(rnd() * 2 - 1) * 0.15;
    }
    for (let k = 0; k < 18; k++) {
      const at = 2 + rnd() * (sec - 4);
      mix(b, grains(0.6, rnd, 300, { bp: 1800, q: 0.7, d: 0.004, shape: hump }), at, 0.05);
    }
    return b;
  },
};

// ---------- WAV writer ----------
function wav(path, f32) {
  const n = f32.length, data = Buffer.alloc(44 + n * 2);
  data.write("RIFF", 0); data.writeUInt32LE(36 + n * 2, 4); data.write("WAVE", 8);
  data.write("fmt ", 12); data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22);
  data.writeUInt32LE(SR, 24); data.writeUInt32LE(SR * 2, 28); data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34);
  data.write("data", 36); data.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, f32[i])) * 32767), 44 + i * 2);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
}
const seedOf = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const want = process.argv.slice(2);
const names = want.length ? want : [...Object.keys(RESEP), ...Object.keys(AMBIENCE)];
for (const name of names) {
  if (RESEP[name]) {
    for (let v = 0; v < VARIAN; v++) {
      const b = normalize(RESEP[name](prng(seedOf(name) + v * 101), v));
      wav(join(OUT, `${name}-${v + 1}.wav`), b);
    }
    console.log(`sfx  ${name} (${VARIAN} varian)`);
  } else if (AMBIENCE[name]) {
    const tmp = join(OUT, `_${name}.wav`);
    wav(tmp, normalize(AMBIENCE[name](prng(seedOf(name))), 0.5));
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-b:a", "96k", join(OUT, `amb-${name}.mp3`)]);
    rmSync(tmp);
    console.log(`amb  ${name}`);
  } else {
    console.error(`Tidak ada resep "${name}". Tersedia: ${[...Object.keys(RESEP), ...Object.keys(AMBIENCE)].join(", ")}`);
    process.exitCode = 1;
  }
}
