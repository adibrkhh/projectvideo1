# BRIEF — "Hari Ketika Uang Digunting Dua"

Status: Fase 2 (menunggu persetujuan). Proyek terpisah dari padi-creative-digital.

## Inti
- **Logline:** 10 Maret 1950 pukul 20.00, pemerintah memerintahkan uang kertas digunting dua: separuh kiri tetap berlaku setengah nilai, separuh kanan ditukar obligasi negara. Kenapa?
- **Tujuan:** edukasi sejarah ekonomi. Penonton "baru tahu" → save/share + komentar.
- **Tayang:** TikTok / Reels / Shorts, 1080×1920.
- **Penonton:** umum 18–35 tahun, Indonesia.
- **Durasi:** ±50 dtk (target 45–60).
- **Narasi:** santai ("eh, tahu nggak?"), ditulis Claude, ±2,3 kata/detik.
- **Alur emosi:** kaget (uang digunting?!) → bingung (rakyat rugi?) → paham (inflasi, banyak jenis uang, kas negara kosong).

## Visual
- **Preset:** `koran` (render 1 preset saja).
- **Bahan:** potongan kertas + kartu + stempel + selotip. Uang digambar ulang sebagai potongan kertas bergaya (bukan foto/replika uang asli). Tanpa foto arsip → Fase 4b dilewati.
- **Dunia:** bergantian — (A) meja kebijakan: dokumen, stempel, gunting, jam; (B) dompet & pasar rakyat.
- **Tokoh:**
  - *Menteri Keuangan* — siluet kertas hitam: kacamata bulat, peci, jas. Tidak menggambar wajah realistis.
  - *Rakyat* — siluet ibu berkebaya dengan dompet/bakul di pasar.
- **Teks:** caption ≤7 kata + 1 judul besar per scene. Zona teks y 340–720.
- **Brand:** tanpa brand/watermark. Tanpa opini politik.

## Suara & audio
- **Narasi:** Cartesia, suara cowok santai berbahasa Indonesia (kandidat: default Galang; final dikonfirmasi di Fase 4). Owner sudah punya API key → disimpan di `.env` / form kredensial aman, tidak pernah ditempel ke chat.
- **Audio:** SFX sintetis (gunting `kres`, stempel, tempel, selotip, balik halaman) + ambience pelan, tanpa musik.
- **CTA:** "Kalau kamu hidup tahun 1950, uangmu rela digunting?" (pancing komentar).

## Hook 2 detik pertama
Frame 0: uang kertas ditempel selotip di tengah halaman koran, judul besar "UANG DIGUNTING!". 0,8 dtk: gunting masuk → KRES → uang terbelah dua. Caption: "Ini perintah resmi pemerintah."

## Fakta & sumber (terverifikasi silang)
| Fakta | Sumber |
|---|---|
| Berlaku pukul 20.00, 10 Maret 1950; Sjafruddin Prawiranegara, Menteri Keuangan (Kabinet Hatta II) | Republika 2013; Setneg |
| Yang digunting: uang kertas pecahan 5 ke atas ("uang merah"/NICA & De Javasche Bank) | Republika; Museum BI |
| Separuh kiri tetap berlaku dengan nilai setengah | detikFinance; Museum BI |
| Separuh kanan tidak berlaku sebagai uang, ditukar obligasi/surat utang negara senilai setengah nilai semula | Museum BI; detikFinance |
| Separuh kiri wajib ditukar uang baru 22 Maret – 16 April 1950 | Republika; Okezone |
| Pecahan 2,50 ke bawah tidak digunting | detikFinance |
| Tujuan: satukan banyak jenis uang, kurangi uang beredar untuk tekan inflasi, isi kas negara lewat pinjaman wajib | Republika |

Link:
- https://ekonomi.republika.co.id/berita/mjftpo/hari-ini-10-maret-kebijakan-moneter-gunting-syafruddin
- https://www.bi.go.id/id/layanan/museum-bi/uang-awal-kemerdekaan-ri.aspx
- https://finance.detik.com/moneter/d-6242736/rupiah-pernah-digunting-lho-nilainya-jadi-cuma-setengah
- https://setneg.go.id/baca/index/pemimpin_bangsa_yang_terlupakan
- https://economy.okezone.com/read/2021/10/30/320/2494181/perjalanan-panjang-rupiah-ada-aksi-gunting-sjafruddin

## Asumsi yang diambil
1. Narasi menyebut "pecahan 5 ke atas" tanpa satuan, karena sumber berbeda-beda (Rp vs gulden).
2. Nama, tahun, dan bunga obligasi tidak disebut, karena sumber tidak sepakat (1950 vs 1959; 40 tahun 3% hanya dari satu sumber).
3. Nada netral-edukatif: tidak menilai kebijakan baik/buruk; dampak ke rakyat disebut apa adanya ("uangmu tinggal separuh").
4. Mesin Kit Kertas belum tersedia di sesi ini; Fase 4 ke atas menunggu repo/zip kit.
