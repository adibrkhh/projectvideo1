// adegan/gunting.js — a banknote taped to the page is cut in two by scissors.
// pemicu: potong (blades close = the cut), dua (halves drift apart); optional pemerintah.
// data: { nominal, tulisan }
Kertas.adegan("gunting", (c) => {
  const { benda, buatSvg } = Kertas;
  const tl = c.tl;
  const W = 820, H = 390, CX = 540, CY = 1160;
  const awalFilm = c.mulai === 0; // first scene: note already on the page at frame 0

  // --- the note: two meshed halves ---
  const belah = benda.uangBelah(c, { x: CX, y: CY, w: W, h: H, nominal: c.d.nominal, tulisan: c.d.tulisan });
  const { pasangan, kiri, kanan, LH } = belah;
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

  // --- scissors (shared prop) ---
  const gw = 320, gh = 480;
  const gt = benda.gunting(c, { x: CX - gw / 2, y: 0, w: gw, z: 70 });
  const g = gt.svg, bA = gt.bA, bB = gt.bB, pivot = gt.pivot, buka = gt.buka;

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
  benda.bayangPisah(c, belah, tPotong);
  tl.to(kiri, { x: -70, rotation: r1, duration: 0.3, ease: "back.out(2.2)" }, tPotong);
  tl.to(kanan, { x: 70, rotation: r2, duration: 0.3, ease: "back.out(2.2)" }, tPotong);
  c.punch(tPotong, { skala: 1.07, akhir: 1 });
  tl.to(g, { y: yMulai + 520, opacity: 0, duration: 0.45, ease: "power2.in" }, tPotong + 0.25);
  tl.to(catatan, { opacity: 0, duration: 0.2 }, tPotong);

  const tDua = c.t("dua");
  tl.to(kiri, { x: -72, y: 26, rotation: -7, duration: 0.6, ease: "power2.out" }, tDua);
  tl.to(kanan, { x: 72, y: -14, rotation: 8, duration: 0.6, ease: "power2.out" }, tDua);
});
