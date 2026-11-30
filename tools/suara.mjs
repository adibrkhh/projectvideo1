#!/usr/bin/env node
// tools/suara.mjs — voiceover + word timestamps from Cartesia.
//   npm run suara -- cartesia daftar [masculine|feminine]   list Indonesian voices (no credits)
//   npm run suara -- cartesia <voice-id>                     dry run: shows the text + character count
//   npm run suara -- cartesia <voice-id> --ya                generate (uses credits)
//   npm run suara -- cartesia --ya                           same, voice from naskah.js vo.suara
//   npm run suara -- cartesia <voice-id> --ya --coba "teks"  short test line -> assets/coba-<id>.mp3
// Key: CARTESIA_API_KEY from the environment or .env. In a cloud session whose proxy injects the
// key for api.cartesia.ai, no key is needed here (a placeholder is sent and replaced by the proxy).
// Output: assets/vo.mp3, assets/vo.words.json ([{word,start,end}]), assets/vo.meta.json
import { readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

// Node's built-in fetch ignores HTTPS_PROXY unless NODE_USE_ENV_PROXY=1 (Node >= 22.21).
// Behind a proxy (e.g. a cloud session that injects the key), re-run this script with it on.
if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const { status } = (await import("node:child_process")).spawnSync(process.execPath, process.argv.slice(1),
    { stdio: "inherit", env: { ...process.env, NODE_USE_ENV_PROXY: "1" } });
  process.exit(status ?? 1);
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const P = (...a) => join(ROOT, ...a);
const API = "https://api.cartesia.ai";
const VERSION = "2026-08-14";
const MODEL = "sonic-3.6";
const SR = 44100;

const args = process.argv.slice(2);
const [penyedia, perintah] = args;
if (penyedia !== "cartesia") {
  console.error("Pemakaian: npm run suara -- cartesia daftar | <voice-id> [--ya] [--coba \"teks\"]");
  process.exit(1);
}

function kunci() {
  if (process.env.CARTESIA_API_KEY) return process.env.CARTESIA_API_KEY;
  if (existsSync(P(".env"))) {
    const m = readFileSync(P(".env"), "utf8").match(/^CARTESIA_API_KEY=(.+)$/m);
    if (m && m[1].trim()) return m[1].trim();
  }
  return "sk_car_proxy_placeholder"; // replaced by the session proxy when it holds the key
}
const headers = () => ({
  Authorization: `Bearer ${kunci()}`,
  "Cartesia-Version": VERSION,
  "Content-Type": "application/json",
});

async function daftar(gender) {
  const q = new URLSearchParams({ language: "id", limit: "100" });
  if (gender) q.set("gender", gender);
  const r = await fetch(`${API}/voices?${q}`, { headers: headers() });
  if (!r.ok) throw new Error(`GET /voices ${r.status}: ${await r.text()}`);
  const j = await r.json();
  const list = j.data ?? j;
  for (const v of list) console.log(`${v.id}  ${String(v.name).padEnd(28)} ${v.gender ?? ""}  ${(v.description ?? "").slice(0, 90)}`);
  console.log(`\n${list.length} suara (language=id${gender ? ", " + gender : ""})`);
}

function muatNaskah() {
  const box = {}; box.globalThis = box; vm.createContext(box);
  vm.runInContext(readFileSync(P("naskah.js"), "utf8"), box);
  return box.NASKAH;
}
const naskahTeks = () => muatNaskah().scene.map((s) => s.vo.trim()).join(" ");

async function generate(voice, transcript) {
  const r = await fetch(`${API}/tts/sse`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      model_id: MODEL, transcript, voice: { id: voice }, language: "id",
      output_format: { container: "raw", encoding: "pcm_s16le", sample_rate: SR },
      add_timestamps: true,
    }),
  });
  if (!r.ok) throw new Error(`POST /tts/sse ${r.status}: ${await r.text()}`);
  const chunks = [], words = [];
  let buf = "";
  const dec = new TextDecoder();
  for await (const part of r.body) {
    buf += dec.decode(part, { stream: true });
    let i;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const frame = buf.slice(0, i); buf = buf.slice(i + 2);
      for (const line of frame.split("\n")) {
        if (!line.startsWith("data:")) continue;
        const ev = JSON.parse(line.slice(5).trim());
        if (ev.type === "chunk" && ev.data) chunks.push(Buffer.from(ev.data, "base64"));
        else if (ev.type === "timestamps" && ev.word_timestamps) {
          const w = ev.word_timestamps;
          w.words.forEach((word, k) => words.push({ word, start: w.start[k], end: w.end[k] }));
        } else if (ev.type === "error") throw new Error(`${ev.title ?? "error"}: ${ev.message ?? JSON.stringify(ev)}`);
      }
    }
  }
  return { pcm: Buffer.concat(chunks), words };
}

function simpanMp3(pcm, out) {
  const raw = P("assets", "_vo.pcm");
  writeFileSync(raw, pcm);
  try {
    // loudness-normalise for phones/social (-16 LUFS, true peak -1.5 dB)
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "s16le", "-ar", String(SR), "-ac", "1", "-i", raw,
      "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", String(SR), "-b:a", "160k", out]);
  } finally { rmSync(raw, { force: true }); }
}

(async () => {
  if (perintah === "daftar") return daftar(args[2]);
  // voice id: argument, or naskah.js vo.suara when the argument is a flag / missing
  const voice = perintah && !perintah.startsWith("--") ? perintah : muatNaskah().vo?.suara;
  if (!voice) throw new Error("Sebutkan voice-id (lihat: npm run suara -- cartesia daftar masculine)");
  const ci = args.indexOf("--coba");
  const transcript = ci >= 0 ? args[ci + 1] : naskahTeks();
  console.log(`Model ${MODEL} · suara ${voice} · ${transcript.length} karakter\n`);
  if (!args.includes("--ya")) {
    console.log(transcript);
    console.log("\n(Uji kering. Tambahkan --ya untuk generate; ini memakai kredit Cartesia.)");
    return;
  }
  const { pcm, words } = await generate(voice, transcript);
  if (!pcm.length) throw new Error("Tidak ada audio yang diterima.");
  if (ci >= 0) {
    const out = P("assets", `coba-${voice.slice(0, 8)}.mp3`);
    simpanMp3(pcm, out);
    console.log(`Contoh suara: ${out} (${(pcm.length / 2 / SR).toFixed(2)} dtk)`);
    return;
  }
  simpanMp3(pcm, P("assets", "vo.mp3"));
  writeFileSync(P("assets", "vo.words.json"), JSON.stringify(words, null, 1));
  writeFileSync(P("assets", "vo.meta.json"), JSON.stringify({ penyedia: "cartesia", model: MODEL, voice, versi: VERSION, karakter: transcript.length, detik: +(pcm.length / 2 / SR).toFixed(2), kata: words.length }, null, 1));
  console.log(`Suara: assets/vo.mp3 (${(pcm.length / 2 / SR).toFixed(2)} dtk) · ${words.length} kata bertimestamp`);
  console.log("Lanjut: npm run susun");
})().catch((e) => { console.error(`Gagal: ${e.message}`); process.exit(1); });
