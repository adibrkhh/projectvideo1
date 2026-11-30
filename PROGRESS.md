# PROGRESS

Proyek: "Hari Ketika Uang Digunting Dua" — Kit Kertas (ramping), preset `koran`.

| Fase | Status |
|---|---|
| 1 Wawancara | ✅ selesai |
| 2 BRIEF | ✅ disetujui |
| 3 Storyboard + naskah | ✅ disetujui |
| Kit: kerangka, mesin, SFX, susun, render | ✅ dibangun (Kit Kertas belum ada sebelumnya; opsi A "ramping" dipilih owner) |
| 4 Suara (Cartesia) | ✅ suara "mr Adi", sonic-3.6, 53,2 dtk, 99 kata bertimestamp, dinormalisasi -16 LUFS |
| 5 Scene contoh `gunting` (s1) | ✅ owner minta lanjut ke scene |
| 6 Produksi s2–s7 | ✅ papan (s2, s3), banding (s4), pasar (s5), daftar (s6), penutup (s7); snapshot dicek |
| 7 Audio | ✅ SFX per pemicu + ambience; mix final -13,3 LUFS, peak -1,1 dBFS |
| 8 QA & render | ✅ check passed (0 error); render `renders/kit-kertas-gunting-koran.mp4` 56,9 dtk (renders/ tidak di-commit) |

## Catatan teknis
- Timing dari suara asli (assets/vo.words.json). Semua pemicu ketemu.
- Cloud session: Node fetch butuh NODE_USE_ENV_PROXY=1 agar key Cartesia disisipkan proxy (otomatis di tools/suara.mjs).
- SVG feTurbulence dirender jauh lebih gelap oleh renderer HyperFrames → tekstur diganti PNG (`tools/tekstur.mjs`).
- `npm run check`: passed, 0 error; layout & safe-zone bersih. Sisa 2 warning struktur (timeline padat, #alas bersarang) — bawaan desain kit.
- Safe area sosmed (TikTok ∩ Reels ∩ Shorts): y 288–1248, x 120–888 → panggung diskalakan 0.84 lewat `.bingkai`.
