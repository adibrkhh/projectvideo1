// adegan/gunting.js — a banknote taped to the page is cut in two by scissors.
// pemicu: potong (blades close = the cut), dua (halves drift apart); optional pemerintah.
// data: { nominal, tulisan }
Kertas.adegan("gunting", (c) => {
  const { benda, buatSvg } = Kertas;
  const tl = c.tl;
  const W = 820, H = 390, CX = 540, CY = 1160;
  const awalFilm = c.mulai === 0; // first scene: note already on the page at frame 0

  // --- the note: one wrapper, two halves side by side ---
  const pasangan = c.kertas({ x: CX, y: CY, w: W, h: H, robek: false, polos: false, bayang: false });
  pasangan.isi.style.overflow = "visible";
  const LH = W / 2 + 6; // half width incl. overlap (see benda.uang)
  const opsi = { induk: pasangan, y: H / 2, w: W, h: H, nominal: c.d.nominal, tulisan: c.d.tulisan, bayang: false };
  const kiri = benda.uang(c, { ...opsi, x: LH / 2, bagian: "kiri" });
  const kanan = benda.uang(c, { ...opsi, x: W - LH / 2, bagian: "kanan" });
  pasangan.classList.add("bayang"); // one shadow while whole; each half gets its own after the cut
  gsap.set([kiri, kanan], { opacity: 1 });
  if (awalFilm) gsap.set(pasangan, { opacity: 1 });
  else c.tempel(pasangan, "@0.1");

  // tape travels with each half
  c.selotip({ induk: kiri, x: 20, y: 18, w: 170, rot: -38 }, "@0.3");
  c.selotip({ induk: kanan, x: LH - 20, y: 18, w: 170, rot: 38 }, "@0.38");

  // --- dashed cut line + handwritten hint ---
  const garisH = H + 140;
  const sv = c.svg({ x: CX - 20, y: CY - garisH / 2, w: 40, h: garisH, z: 30 });
  buatSvg("line", { x1: 20, y1: 4, x2: 20, y2: garisH - 4, stroke: "var(--merah)", "stroke-width": 6, "stroke-dasharray": "22 16", "stroke-linecap": "round" }, sv);
  gsap.set(sv, { opacity: 0 });
  c.buka(sv, "@1.0", { arah: "bawah", dur: 0.45 });
  const catatan = Kertas.buat("div", "", c.panggung, {
    position: "absolute", left: CX + 40 + "px", top: CY - garisH / 2 - 30 + "px",
    fontFamily: "var(--huruf-tangan)", fontSize: "54px", color: "var(--merah)", zIndex: 31, whiteSpace: "nowrap",
  });
  catatan.textContent = "potong di sini";
  gsap.set(catatan, { rotation: -4, opacity: 0 });
  c.buka(catatan, "@1.35", { arah: "kanan", dur: 0.5 });

  // --- scissors (paper-cut style), blades pointing down; pivot at (100,150) ---
  const gw = 320, gh = 480;
  const g = c.svg({ x: CX - gw / 2, y: 0, w: gw, h: gh, z: 70 });
  g.setAttribute("viewBox", "0 0 200 300");
  g.setAttribute("class", "alat"); // not .coretan: keep the fills
  g.style.position = "absolute";
  g.style.filter = "drop-shadow(0 8px 6px rgba(40,30,15,0.3))";
  const bilah = (sisi) => {
    const m = sisi; // -1 left blade, +1 right blade
    const grp = buatSvg("g", {}, g);
    buatSvg("path", { d: `M100 150 L ${100 - 16 * m} 150 L ${100 - 3 * m} 296 Z`, fill: "#c9ccd0", stroke: "var(--tinta)", "stroke-width": 4, "stroke-linejoin": "round" }, grp);
    buatSvg("path", { d: `M${100 - 4 * m} 150 L ${100 + 26 * m} 84`, stroke: "var(--tinta)", "stroke-width": 13, "stroke-linecap": "round", fill: "none" }, grp);
    buatSvg("ellipse", { cx: 100 + 44 * m, cy: 58, rx: 34, ry: 30, fill: "var(--merah)", stroke: "var(--tinta)", "stroke-width": 4 }, grp);
    buatSvg("ellipse", { cx: 100 + 44 * m, cy: 58, rx: 18, ry: 15, fill: "var(--alas)", stroke: "var(--tinta)", "stroke-width": 3 }, grp);
    return grp;
  };
  const bA = bilah(-1), bB = bilah(1);
  buatSvg("circle", { cx: 100, cy: 150, r: 7, fill: "var(--tinta)" }, g);
  const pivot = { svgOrigin: "100 150" };
  const buka = (t, deg, d = 0.14) => {
    tl.to(bA, { rotation: -deg, duration: d, ease: "power2.out", ...pivot }, t);
    tl.to(bB, { rotation: deg, duration: d, ease: "power2.out", ...pivot }, t);
  };

  const tPotong = c.t("potong");
  // Scissors come from BELOW, blades up, and cut upwards: the text zone above stays clear.
  // Rotated 180°, so the blade tips sit at the top of the svg box.
  const yMulai = CY + H / 2 + 14, ySelesai = CY - H / 2 - 26;
  gsap.set(g, { rotation: 180 });
  gsap.set([bA, bB], { rotation: 0, ...pivot });
  tl.fromTo(g, { opacity: 0, y: yMulai + 320 }, { opacity: 1, y: yMulai, duration: 0.3, ease: "power3.out", immediateRender: true }, tPotong - 0.95);
  buka(tPotong - 0.78, 16);
  tl.to(g, { y: (yMulai + ySelesai) / 2, duration: 0.36, ease: "power1.inOut" }, tPotong - 0.62);
  buka(tPotong - 0.52, 0, 0.1);
  buka(tPotong - 0.38, 16);
  tl.to(g, { y: ySelesai, duration: 0.34, ease: "power1.inOut" }, tPotong - 0.34);
  buka(tPotong - 0.06, 0, 0.06); // KRES
  tl.to(sv, { opacity: 0, duration: 0.15 }, tPotong);

  // --- the cut: halves jump apart, camera punch ---
  const r1 = -5, r2 = 6;
  const BAYANG = "drop-shadow(0 6px 5px rgba(40,30,15,0.28)) drop-shadow(0 1px 1px rgba(0,0,0,0.18))";
  tl.set(pasangan, { filter: "none" }, tPotong);
  tl.set([kiri, kanan], { filter: BAYANG }, tPotong);
  tl.to(kiri, { x: -70, rotation: r1, duration: 0.3, ease: "back.out(2.2)" }, tPotong);
  tl.to(kanan, { x: 70, rotation: r2, duration: 0.3, ease: "back.out(2.2)" }, tPotong);
  c.punch(tPotong, { skala: 1.07, akhir: 1 });
  tl.to(g, { y: yMulai + 520, opacity: 0, duration: 0.45, ease: "power2.in" }, tPotong + 0.25);
  tl.to(catatan, { opacity: 0, duration: 0.2 }, tPotong);

  const tDua = c.t("dua");
  tl.to(kiri, { x: -72, y: 26, rotation: -7, duration: 0.6, ease: "power2.out" }, tDua);
  tl.to(kanan, { x: 72, y: -14, rotation: 8, duration: 0.6, ease: "power2.out" }, tDua);
});
