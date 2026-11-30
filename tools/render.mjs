#!/usr/bin/env node
// tools/render.mjs — `npm run render -- [preset] [--start s --end s] [--draft]`
// Renders index.html to renders/<id>-<preset>.mp4 after re-running susun.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const preset = args.find((a) => !a.startsWith("--") && !/^\d/.test(a)) || null;
const opt = (k) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : null; };
const PRESETS = ["koran"]; // add a preset block in engine/kertas.css, then list it here

const html = join(ROOT, "index.html");
let src = readFileSync(html, "utf8");
const asli = src;
if (preset) {
  if (!PRESETS.includes(preset)) { console.error(`Preset "${preset}" belum ada. Tersedia: ${PRESETS.join(", ")}`); process.exit(1); }
  src = src.replace(/class="preset-[\w-]+"/, `class="preset-${preset}"`);
  writeFileSync(html, src);
}
const used = (src.match(/class="preset-([\w-]+)"/) || [])[1];
const id = JSON.parse(readFileSync(join(ROOT, "meta.json"), "utf8")).id;
mkdirSync(join(ROOT, "renders"), { recursive: true });
const range = opt("start") || opt("end") ? `-${opt("start") ?? 0}-${opt("end") ?? "akhir"}` : "";
const out = join("renders", `${id}-${used}${range}.mp4`);
try {
  execFileSync("node", ["tools/susun.mjs"], { cwd: ROOT, stdio: "inherit" });
  const cmd = ["--yes", "hyperframes@0.10.0", "render", "-o", out, "-q", args.includes("--draft") ? "draft" : "looks"];
  if (opt("start")) cmd.push("--start", opt("start"));
  if (opt("end")) cmd.push("--end", opt("end"));
  execFileSync("npx", cmd, { cwd: ROOT, stdio: "inherit" });
  console.log(`\nSelesai: ${out}`);
} finally {
  if (preset) writeFileSync(html, asli);
}
