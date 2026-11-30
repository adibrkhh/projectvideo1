// adegan/daftar.js — a memo with reasons, ticked one by one, then bracketed together.
// pemicu: kenapa (heading), one per butir, satu (scissors), sekaligus (bracket + shake)
// data: { kepala, butir: [{ teks, pemicu }] }
Kertas.adegan("daftar", (c) => {
  const { benda, buat } = Kertas;
  const tl = c.tl, d = c.d;
  const X = 500, Y = 1050, W = 760, H = 620;

  const memo = c.kertas({ x: X, y: Y, w: W, h: H, rot: -1.5, robek: "atas", amp: 6, html: `
    <div style="position:absolute;inset:0;background:repeating-linear-gradient(to bottom, transparent 0 118px, rgba(35,74,122,0.28) 118px 121px);background-position:0 40px"></div>
    <div style="position:absolute;left:96px;top:0;bottom:0;width:3px;background:rgba(176,40,31,0.55)"></div>` });
  memo._rot = -1.5;
  c.tempel(memo, "@0.05", { dari: "bawah" });
  c.selotip({ x: X - W / 2 + 40, y: Y - H / 2 + 20, w: 160, rot: -40 }, "@0.3");

  const kepala = buat("div", "", memo.isi, { position: "absolute", left: "120px", top: "36px",
    fontFamily: "var(--huruf-tangan)", fontSize: "78px", color: "var(--merah)" });
  c.ketik(kepala, d.kepala || "", "kenapa", { cps: 14 });

  const ROW0 = 200, ROWH = 120;
  (d.butir || []).forEach((b, i) => {
    const y = ROW0 + i * ROWH;
    const sv = c.svg({ induk: memo, x: 26, y: y - 6, w: 70, h: 70, z: 3 });
    const kotak = c.garis(sv, "M10 12 L 58 10 L 60 58 L 12 60 Z", { warna: "var(--tinta)", tebal: 5 });
    const cek = c.garis(sv, "M14 34 L 30 52 L 66 4", { warna: "var(--biru)", tebal: 9 });
    c.gambar(kotak, b.pemicu, { dur: 0.2 });
    c.gambar(cek, `${b.pemicu}+0.5`, { dur: 0.2 });
    const teks = buat("div", "", memo.isi, { position: "absolute", left: "120px", top: y + 6 + "px",
      fontFamily: "var(--huruf-ketik)", fontSize: "40px", color: "var(--tinta)", whiteSpace: "nowrap" });
    c.ketik(teks, b.teks, `${b.pemicu}+0.05`, { cps: 30 });
  });

  // one pair of scissors for all three
  const gt = benda.gunting(c, { x: X + W / 2 + 20, y: Y - 60, w: 150, z: 75 });
  gsap.set(gt.svg, { rotation: -90 });
  const tS = c.t("satu");
  tl.fromTo(gt.svg, { opacity: 0, x: 140 }, { opacity: 1, x: 0, duration: 0.3, ease: "power3.out", immediateRender: true }, tS);
  gt.buka(tS + 0.15, 18);
  gt.buka(tS + 0.38, 0, 0.07);

  // red bracket groups the three reasons, memo shakes as the title stamps
  const n = (d.butir || []).length;
  const top = ROW0 - 10, bot = ROW0 + (n - 1) * ROWH + 70;
  const br = c.svg({ induk: memo, x: W - 90, y: top, w: 80, h: bot - top, z: 4 });
  const m = (bot - top) / 2;
  const kurung = c.garis(br, `M10 6 C 40 6, 40 ${m - 30}, 40 ${m - 12} C 40 ${m}, 60 ${m}, 72 ${m} C 60 ${m}, 40 ${m}, 40 ${m + 12} C 40 ${m + 30}, 40 ${bot - top - 6}, 10 ${bot - top - 6}`,
    { warna: "var(--merah)", tebal: 9 });
  c.gambar(kurung, "sekaligus-0.25", { dur: 0.3 });
  c.goyang(memo, "sekaligus+0.12", { kuat: 6 });
});
