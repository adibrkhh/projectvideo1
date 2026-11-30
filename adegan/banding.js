// adegan/banding.js — the note splits; left half and right half are compared.
// pemicu: belah, kiri, berlaku, setengah, kanan, utang
// data: { nominal, tulisan, labelKiri, labelKanan, capKiri, dokumen }
Kertas.adegan("banding", (c) => {
  const { benda, buat, buatSvg } = Kertas;
  const tl = c.tl, d = c.d;
  const W = 760, H = 360, CX = 540, CY = 1040;

  const belah = benda.uangBelah(c, { x: CX, y: CY, w: W, h: H, nominal: d.nominal, tulisan: d.tulisan });
  const { pasangan, kiri, kanan } = belah;
  pasangan.style.zIndex = 5; // stays above the debt document it slides onto
  c.tempel(pasangan, "@0.05", { dari: "skala" });

  // dashed cut line, then the halves move apart
  const gh = H + 100;
  const garis = c.svg({ x: CX - 20, y: CY - gh / 2, w: 40, h: gh, z: 30 });
  buatSvg("line", { x1: 20, y1: 4, x2: 20, y2: gh - 4, stroke: "var(--merah)", "stroke-width": 6, "stroke-dasharray": "22 16", "stroke-linecap": "round" }, garis);
  gsap.set(garis, { opacity: 0 });
  c.buka(garis, "belah-0.3", { arah: "bawah", dur: 0.25 });
  const tB = c.t("belah");
  tl.to(garis, { opacity: 0, duration: 0.15 }, tB + 0.05);
  benda.bayangPisah(c, belah, tB);
  tl.to(kiri, { x: -120, rotation: -4, duration: 0.4, ease: "back.out(1.8)" }, tB);
  tl.to(kanan, { x: 120, rotation: 4, duration: 0.4, ease: "back.out(1.8)" }, tB);
  kiri._rot = -4; kanan._rot = 4;

  // label cards above each half
  const xKiri = CX - W / 4 - 120, xKanan = CX + W / 4 + 120;
  const label = (teks, x, ref, rot) => {
    const k = c.kertas({ x, y: CY - H / 2 - 95, w: 250, h: 92, rot, robek: "semua", amp: 3 });
    Object.assign(k.isi.style, { display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "var(--huruf-judul)", fontWeight: 900, fontSize: "56px", letterSpacing: "0.08em" });
    k.isi.insertAdjacentText("beforeend", teks);
    c.tempel(k, ref, { dari: "atas", jarak: 50 });
    return k;
  };
  label(d.labelKiri, xKiri, "kiri", -3);
  const tKiri = c.t("kiri");
  tl.to(kiri, { scale: 1.05, duration: 0.25, ease: "power2.out" }, tKiri);
  tl.to(kanan, { opacity: 0.55, duration: 0.25 }, tKiri);

  // "masih berlaku": hand-drawn tick + handwriting under the left half
  const sv = c.svg({ x: xKiri - 170, y: CY + H / 2 + 4, w: 340, h: 110, z: 45 });
  const centang = c.garis(sv, "M20 55 L 48 86 L 100 18", { warna: "var(--biru)", tebal: 10 });
  c.gambar(centang, "berlaku", { dur: 0.25 });
  const tulis = buat("div", "", c.panggung, { position: "absolute", left: xKiri - 40 + "px", top: CY + H / 2 + 12 + "px",
    fontFamily: "var(--huruf-tangan)", fontSize: "64px", color: "var(--biru)", zIndex: 45, whiteSpace: "nowrap" });
  tulis.textContent = "berlaku";
  gsap.set(tulis, { opacity: 0, rotation: -3 });
  c.buka(tulis, "berlaku+0.2", { arah: "kanan", dur: 0.4 });

  // stamp: half value
  c.stempel({ teks: d.capKiri, x: xKiri + 10, y: CY + 112, rot: -8, ukuran: 52 }, "setengah");

  // right half: label, then it slides onto the debt document
  label(d.labelKanan, xKanan, "kanan", 3);
  const tKanan = c.t("kanan");
  tl.to(kiri, { scale: 1, opacity: 0.6, duration: 0.25 }, tKanan);
  tl.to(kanan, { opacity: 1, scale: 1.05, duration: 0.25, ease: "power2.out" }, tKanan);

  const dok = c.kertas({ x: xKanan - 20, y: CY + 290, w: 420, h: 300, rot: 2, robek: "bawah", amp: 5, z: 1 });
  const kop = buat("div", "", dok.isi, { position: "absolute", left: "0", right: "0", top: "26px", textAlign: "center",
    fontFamily: "var(--huruf-ketik)", fontSize: "34px", color: "var(--tinta)" });
  buat("div", "", dok.isi, { position: "absolute", left: "36px", right: "36px", top: "84px", height: "170px",
    background: "repeating-linear-gradient(to bottom, transparent 0 30px, rgba(31,27,22,0.35) 30px 32px)" });
  c.tempel(dok, "utang", { dari: "kanan" });
  c.ketik(kop, d.dokumen, "utang+0.25", { cps: 24 });
  const tU = c.t("utang");
  tl.to(kanan, { y: 370, x: 105, rotation: 7, scale: 0.6, duration: 0.45, ease: "power2.inOut" }, tU + 0.15);
});
