# PROGRESS

Proyek: "Hari Ketika Uang Digunting Dua" — Kit Kertas (ramping), preset `koran`.

| Fase | Status |
|---|---|
| 1 Wawancara | ✅ selesai |
| 2 BRIEF | ✅ disetujui |
| 3 Storyboard + naskah | ✅ disetujui |
| Kit: kerangka, mesin, SFX, susun, render | ✅ dibangun (Kit Kertas belum ada sebelumnya; opsi A "ramping" dipilih owner) |
| 4 Suara (Cartesia) | ⛔ `tools/suara.mjs` siap; suara "mr Adi" (6edece3c…) dipilih; API menolak key (401) — menunggu key valid |
| 5 Scene contoh `gunting` (s1) | ✅ owner minta lanjut ke scene |
| 6 Produksi s2–s7 | ✅ papan (s2, s3), banding (s4), pasar (s5), daftar (s6), penutup (s7); snapshot dicek |
| 7 Audio | ⬜ (SFX sudah dipasang per pemicu di naskah) |
| 8 QA & render | ⬜ |

## Catatan teknis
- Timing sekarang PERKIRAAN (tempo 2.3 kata/dtk, ±61 dtk). Akan memendek/menyesuaikan setelah suara asli.
- SVG feTurbulence dirender jauh lebih gelap oleh renderer HyperFrames → tekstur diganti PNG (`tools/tekstur.mjs`).
- `npm run check`: passed, 0 error; layout & safe-zone bersih. Sisa 2 warning struktur (timeline padat, #alas bersarang) — bawaan desain kit.
- Safe area sosmed (TikTok ∩ Reels ∩ Shorts): y 288–1248, x 120–888 → panggung diskalakan 0.84 lewat `.bingkai`.
