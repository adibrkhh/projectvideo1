// adegan/penutup.js — closing: the two halves are taped back together, the question,
// and the sources footnote.
// pemicu: hidup (halves rejoin + tape), rela (question)
// data: { nominal, tulisan, sumber }
Kertas.adegan("penutup", (c) => {
  const { benda, buat } = Kertas;
  const tl = c.tl, d = c.d;
  const W = 760, H = 360, CX = 540, CY = 1130;

  const belah = benda.uangBelah(c, { x: CX, y: CY, w: W, h: H, nominal: d.nominal, tulisan: d.tulisan });
  const { pasangan, kiri, kanan, LH } = belah;
  // start apart (as scene 1 ended), each half with its own shadow
  benda.bayangPisah(c, belah, c.mulai);
  gsap.set(kiri, { x: -90, y: 20, rotation: -8 });
  gsap.set(kanan, { x: 90, y: -12, rotation: 8 });
  c.tempel(pasangan, "@0.05", { dari: "skala" });

  // rejoin
  const tH = c.t("hidup");
  tl.to([kiri, kanan], { x: 0, y: 0, rotation: 0, duration: 0.45, ease: "power3.inOut" }, tH - 0.15);
  c.selotip({ induk: pasangan, x: LH - 6, y: H / 2, w: 300, rot: 88, z: 20 }, "hidup+0.35");

  // sources (facts must be traceable)
  if (d.sumber) {
    const s = buat("div", "sumber", c.teks);
    c.ketik(s, d.sumber, "rela+0.9", { cps: 45 });
  }
});
