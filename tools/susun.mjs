#!/usr/bin/env node
// tools/susun.mjs — turn naskah.js (+ voiceover word timestamps) into timing.
// Writes build/waktu.js (scene + trigger times for the engine) and rewrites the
// SUSUN blocks in index.html (scene clips + audio clips + film duration).
// Without assets/vo.words.json it estimates timing from `tempo` (words/second),
// so visuals can be built before the voice exists; re-run after `npm run suara`.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { execFileSync } from "node:child_process";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const P = (...a) => join(ROOT, ...a);
const FPS = 30;

// ---------- load naskah.js + ref.js in a sandbox ----------
const sandbox = { globalThis: {} };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(readFileSync(P("engine/ref.js"), "utf8"), sandbox);
vm.runInContext(readFileSync(P("naskah.js"), "utf8"), sandbox);
const N = sandbox.NASKAH;
const { resolve } = sandbox.KertasRef;
if (!N || !Array.isArray(N.scene)) throw new Error("naskah.js harus mengisi globalThis.NASKAH.scene");

const peringatan = [];
const warn = (m) => peringatan.push(m);
const norm = (w) => String(w).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
const r3 = (x) => Math.round(x * 1000) / 1000;
const toFrame = (x) => Math.round(x * FPS) / FPS;

// ---------- tokens per scene ----------
const tokens = []; // {scene, raw, n}
N.scene.forEach((s, si) => {
  for (const raw of String(s.vo || "").split(/\s+/).filter(Boolean)) {
    const n = norm(raw);
    if (n) tokens.push({ si, raw, n });
  }
});

// ---------- word times: from voiceover, or estimated ----------
const VO_LEAD = N.vo?.mulai ?? 0.3; // seconds of silence before the voice starts
const kataPath = N.vo?.kata ? P(N.vo.kata) : null;
const voPath = N.vo?.file ? P(N.vo.file) : null;
let sumber;
if (kataPath && existsSync(kataPath)) {
  sumber = "suara";
  const words = JSON.parse(readFileSync(kataPath, "utf8"))
    .map((w) => ({ n: norm(w.word ?? w.text ?? w.w), s: +(w.start ?? w.s), e: +(w.end ?? w.e) }))
    .filter((w) => w.n);
  align(tokens, words);
  for (const t of tokens) { t.s = r3(t.s + VO_LEAD); t.e = r3(t.e + VO_LEAD); }
} else {
  sumber = "perkiraan";
  const per = 1 / (N.tempo || 2.3);
  let t = VO_LEAD;
  for (const tk of tokens) {
    const len = Math.max(0.6, Math.min(1.6, tk.n.length / 5)); // longer words take longer
    tk.s = r3(t);
    tk.e = r3(t + per * len);
    t = tk.e;
    if (/\.\.\.|…$/.test(tk.raw)) t += 0.45;
    else if (/[.?!]$/.test(tk.raw)) t += 0.35;
    else if (/[,;:]$/.test(tk.raw)) t += 0.15;
  }
  // extra breath between scenes
  for (let i = 1; i < tokens.length; i++) if (tokens[i].si !== tokens[i - 1].si) {
    const shift = 0.25;
    for (let j = i; j < tokens.length; j++) { tokens[j].s = r3(tokens[j].s + shift); tokens[j].e = r3(tokens[j].e + shift); }
  }
}

// Greedy alignment of script tokens to transcript words (handles split/merged words).
function align(tok, words) {
  let wi = 0;
  for (let ti = 0; ti < tok.length; ti++) {
    const t = tok[ti];
    let found = -1, span = 1;
    for (let k = wi; k < Math.min(words.length, wi + 6) && found < 0; k++) {
      if (words[k].n === t.n) { found = k; break; }
      // transcript split one script word into several ("macam-macam" -> "macam","macam")
      let acc = words[k].n, j = k;
      while (acc.length < t.n.length && t.n.startsWith(acc) && j + 1 < words.length) { j++; acc += words[j].n; }
      if (acc === t.n) { found = k; span = j - k + 1; }
      // script split what the transcript merged
      if (found < 0 && words[k].n.startsWith(t.n) && words[k].n !== t.n) { found = k; span = 0; }
    }
    if (found >= 0) {
      t.s = words[found].s;
      t.e = words[found + Math.max(span, 1) - 1].e;
      wi = found + span;
    } else {
      t.miss = true;
    }
  }
  // interpolate words that were not found
  for (let i = 0; i < tok.length; i++) if (tok[i].miss) {
    const prev = tok.slice(0, i).reverse().find((x) => !x.miss);
    const next = tok.slice(i + 1).find((x) => !x.miss);
    const a = prev ? prev.e : 0, b = next ? next.s : a + 0.4;
    tok[i].s = r3(a + (b - a) * 0.1); tok[i].e = r3(a + (b - a) * 0.9);
    warn(`Kata "${tok[i].raw}" (scene ${N.scene[tok[i].si].id}) tidak ketemu di transkrip; waktunya ditaksir.`);
  }
}

// ---------- scenes ----------
const scenes = N.scene.map((s, si) => ({ src: s, id: s.id, si, kata: tokens.filter((t) => t.si === si) }));
scenes.forEach((sc, i) => {
  const first = sc.kata[0];
  if (i === 0) sc.mulai = 0;
  else {
    const prevLast = scenes[i - 1].kata.at(-1);
    const lead = first ? first.s - 0.2 : scenes[i - 1].akhirSuara + 0.5;
    sc.mulai = toFrame(Math.max(lead, prevLast ? prevLast.e + 0.05 : 0));
  }
  sc.akhirSuara = sc.kata.length ? sc.kata.at(-1).e : sc.mulai + 1;
});
scenes.forEach((sc, i) => {
  const ekor = sc.src.data?.ekor ?? sc.src.ekor ?? 0.6;
  sc.akhir = i < scenes.length - 1 ? scenes[i + 1].mulai : toFrame(sc.akhirSuara + ekor);
  if (sc.akhir - sc.mulai < 0.5) warn(`Scene ${sc.id} sangat pendek (${r3(sc.akhir - sc.mulai)} dtk).`);
});

// ---------- triggers ----------
const dipakai = new Map(); // trigger word -> scene id that used it first
for (const sc of scenes) {
  sc.pemicu = {};
  for (const [nama, kata] of Object.entries(sc.src.pemicu || {})) {
    if (typeof kata === "number") { sc.pemicu[nama] = r3(sc.mulai + kata); continue; }
    const target = norm(kata);
    let tk = sc.kata.find((t) => t.n === target) || sc.kata.find((t) => t.n.startsWith(target));
    if (!tk) {
      warn(`Pemicu "${nama}" → kata "${kata}" tidak ada di narasi scene ${sc.id}. Dipasang di awal scene.`);
      sc.pemicu[nama] = sc.mulai;
      continue;
    }
    if (dipakai.has(target) && dipakai.get(target) !== sc.id) warn(`Kata pemicu "${kata}" sudah dipakai di scene ${dipakai.get(target)}.`);
    dipakai.set(target, sc.id);
    sc.pemicu[nama] = tk.s;
  }
}
const durasi = scenes.at(-1).akhir;

// ---------- audio clips ----------
const wavDur = (file) => {
  const b = readFileSync(file);
  if (b.toString("ascii", 0, 4) !== "RIFF") return null;
  return r3(b.readUInt32LE(40) / b.readUInt32LE(28));
};
// SFX gains, balanced under a -16 LUFS voiceover
const VOL = { whoosh: 0.22, ketik: 0.35, pensil: 0.4, spidol: 0.4, "balik-halaman": 0.4, salah: 0.35, benar: 0.35, centang: 0.45, stempel: 0.55, kres: 0.65, sobek: 0.45 };
const putar = new Map();
const audio = [];
for (const sc of scenes) {
  const ctx = { id: sc.id, mulai: sc.mulai, akhir: sc.akhir, pemicu: sc.pemicu };
  (sc.src.sfx || []).forEach(([nama, ref, opsi = {}], k) => {
    let t;
    try { t = resolve(ref, ctx); } catch (e) { warn(e.message); return; }
    const n = putar.get(nama) ?? 0;
    putar.set(nama, n + 1);
    let rel = `assets/sfx/${nama}-${(n % 3) + 1}.wav`;
    if (!existsSync(P(rel))) rel = `assets/sfx/${nama}.wav`;
    if (!existsSync(P(rel))) { warn(`SFX "${nama}" belum ada. Jalankan: node tools/sfx.mjs ${nama}`); return; }
    audio.push({
      id: `sfx-${sc.id}-${k}`, src: rel, start: r3(Math.max(0, t)), dur: wavDur(P(rel)) ?? 1,
      vol: opsi.volume ?? VOL[nama] ?? 0.5,
    });
  });
}
if (sumber === "suara" && voPath && existsSync(voPath)) {
  let voDur = durasi - VO_LEAD;
  try { // clip slot = media length
    voDur = Math.min(voDur, parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", voPath]).toString()));
  } catch { /* ffprobe missing: keep the scene-based length */ }
  audio.unshift({ id: "vo", src: N.vo.file, start: VO_LEAD, dur: r3(voDur), vol: N.vo.volume ?? 1 });
} else if (sumber === "suara") warn(`File suara ${N.vo.file} tidak ada, padahal ${N.vo.kata} ada.`);
if (N.ambience?.nama) {
  const rel = `assets/sfx/amb-${N.ambience.nama}.mp3`;
  if (existsSync(P(rel))) audio.unshift({ id: "ambience", src: rel, start: 0, dur: durasi, vol: N.ambience.volume ?? 0.15, fadeIn: 1, fadeOut: 1.5 });
  else warn(`Ambience "${N.ambience.nama}" belum ada. Jalankan: node tools/sfx.mjs ${N.ambience.nama}`);
}

// Studio lanes: give overlapping SFX their own lane (display only; the render mixes everything).
{
  const akhirLajur = [];
  for (const a of audio.filter((x) => x.id.startsWith("sfx-")).sort((p, q) => p.start - q.start)) {
    let i = akhirLajur.findIndex((e) => e <= a.start);
    if (i < 0) { i = akhirLajur.length; akhirLajur.push(0); }
    akhirLajur[i] = a.start + a.dur;
    a.lajur = 4 + i;
  }
}

// ---------- write build/waktu.js ----------
const WAKTU = {
  sumber, durasi, fps: FPS,
  scene: scenes.map((sc) => ({
    id: sc.id, adegan: sc.src.adegan, mulai: sc.mulai, akhir: sc.akhir, pemicu: sc.pemicu,
    kata: sc.kata.map((t) => ({ w: t.raw, s: t.s, e: t.e })),
  })),
};
mkdirSync(P("build"), { recursive: true });
writeFileSync(P("build/waktu.js"), `// GENERATED by tools/susun.mjs — do not edit.\nglobalThis.WAKTU = ${JSON.stringify(WAKTU, null, 1)};\n`);

// ---------- rewrite index.html blocks ----------
let html = readFileSync(P("index.html"), "utf8");
const block = (name, body) => {
  const re = new RegExp(`(<!-- SUSUN:${name} -->)[\\s\\S]*?(\\s*<!-- /SUSUN:${name} -->)`);
  if (!re.test(html)) throw new Error(`Blok <!-- SUSUN:${name} --> tidak ada di index.html`);
  html = html.replace(re, `$1\n${body}$2`);
};
const ind = "      ";
block("SCENE", scenes.map((sc) =>
  `${ind}<div id="scene-${sc.id}" class="clip scene" data-start="${sc.mulai}" data-duration="${r3(sc.akhir - sc.mulai)}" data-track-index="1"></div>`).join("\n"));
block("AUDIO", audio.map((a) =>
  `${ind}<audio id="${a.id}" src="${a.src}" data-start="${a.start}" data-duration="${a.dur}" data-volume="${a.vol}"` +
  (a.fadeIn ? ` data-fade-in="${a.fadeIn}"` : "") + (a.fadeOut ? ` data-fade-out="${a.fadeOut}"` : "") +
  ` data-track-index="${a.id === "vo" ? 2 : a.id === "ambience" ? 3 : a.lajur}"></audio>`).join("\n"));
html = html.replace(/(data-ikut-durasi[^>]*?data-duration=")[^"]*(")/g, `$1${durasi}$2`);
writeFileSync(P("index.html"), html);

// ---------- report ----------
console.log(`\nSusun selesai — waktu dari ${sumber === "suara" ? "SUARA (vo.words.json)" : "PERKIRAAN (belum ada suara)"}`);
console.log(`Durasi film: ${durasi.toFixed(2)} dtk · ${scenes.length} scene · ${audio.length} klip audio\n`);
for (const sc of scenes) {
  const pem = Object.entries(sc.pemicu).map(([k, v]) => `${k}@${(v - sc.mulai).toFixed(2)}`).join("  ");
  console.log(`  ${sc.id.padEnd(4)} ${String(sc.src.adegan).padEnd(9)} ${sc.mulai.toFixed(2).padStart(6)} → ${sc.akhir.toFixed(2).padStart(6)}  (${(sc.akhir - sc.mulai).toFixed(2)} dtk)  ${pem}`);
}
if (peringatan.length) {
  console.log(`\n⚠ ${peringatan.length} peringatan:`);
  for (const p of peringatan) console.log(`  - ${p}`);
  process.exitCode = 0;
}
console.log("");
