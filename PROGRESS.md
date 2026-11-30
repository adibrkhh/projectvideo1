# PROGRESS

Proyek: "Hari Ketika Uang Digunting Dua" — Kit Kertas (ramping), preset `koran`.

| Fase | Status |
|---|---|
| 1 Wawancara | ✅ selesai |
| 2 BRIEF | ✅ disetujui |
| 3 Storyboard + naskah | ✅ disetujui |
| Kit: kerangka, mesin, SFX, susun, render | ✅ dibangun (Kit Kertas belum ada sebelumnya; opsi A "ramping" dipilih owner) |
| 4 Suara (Cartesia) | ⏳ `tools/suara.mjs` belum ditulis; key Cartesia lewat form aman |
| 5 Scene contoh `gunting` (s1) | ⏳ selesai dibuat & dicek snapshot; menunggu persetujuan "rasa" owner |
| 6 Produksi s2–s7 | ⬜ adegan papan, banding, pasar, daftar, penutup |
| 7 Audio | ⬜ (SFX sudah dipasang per pemicu di naskah) |
| 8 QA & render | ⬜ |

## Catatan teknis
- Timing sekarang PERKIRAAN (tempo 2.3 kata/dtk, ±61 dtk). Akan memendek/menyesuaikan setelah suara asli.
- SVG feTurbulence dirender jauh lebih gelap oleh renderer HyperFrames → tekstur diganti PNG (`tools/tekstur.mjs`).
- Check: font error sudah diperbaiki; sisa warning "dead_stretch" berasal dari scene yang adegannya belum dibuat.
