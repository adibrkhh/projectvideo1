#!/usr/bin/env node
// tools/snap.mjs — snapshot every scene at its start, each trigger (+0.35 s) and its end.
// `npm run snap` (all scenes) or `npm run snap -- s1 s4` (some scenes).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
execFileSync("node", ["tools/susun.mjs"], { cwd: ROOT, stdio: "ignore" });
const box = {}; box.globalThis = box; vm.createContext(box);
vm.runInContext(readFileSync(join(ROOT, "build/waktu.js"), "utf8"), box);
const pilih = process.argv.slice(2);
const times = new Set();
for (const s of box.WAKTU.scene) {
  if (pilih.length && !pilih.includes(s.id)) continue;
  times.add(+(s.mulai + 0.15).toFixed(2));
  for (const t of Object.values(s.pemicu)) times.add(+(t + 0.35).toFixed(2));
  times.add(+(s.akhir - 0.1).toFixed(2));
}
const at = [...times].sort((a, b) => a - b).join(",");
execFileSync("npx", ["--yes", "hyperframes@0.10.0", "snapshot", "--at", at], { cwd: ROOT, stdio: "inherit" });
