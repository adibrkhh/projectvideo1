// adegan/pasar.js — the effect at home and in the market: a wallet's note loses its
// right half, and a shopper at the market is left confused.
// pemicu: pegang, besok, belanja, pasar, bingung
// data: { nominal, tulisan }
Kertas.adegan("pasar", (c) => {
  const { benda, buat, buatSvg } = Kertas;
  const tl = c.tl, d = c.d;

  // wallet (kraft, stitched)
  const XD = 320, YD = 1300;
  const dompet = c.kertas({ x: XD, y: YD, w: 440, h: 300, rot: -2, robek: false, warna: "var(--kraft)", html: `
    <div style="position:absolute;inset:16px;border:4px dashed rgba(31,27,22,0.55);border-radius:14px"></div>
    <div style="position:absolute;left:0;right:0;top:0;height:120px;border-bottom:5px solid rgba(31,27,22,0.45);
      background:linear-gradient(to bottom, rgba(0,0,0,0.06), transparent)"></div>
    <div style="position:absolute;right:46px;top:96px;width:44px;height:44px;border-radius:50%;background:var(--tinta)"></div>` });
  dompet.isi.style.borderRadius = "22px";
  dompet.style.zIndex = 4;
  c.tempel(dompet, "@0.05", { dari: "bawah" });

  // the note rises out of the wallet (behind it), whole at first
  const W = 520, H = 246;
  const belah = benda.uangBelah(c, { x: XD + 10, y: YD - 190, w: W, h: H, nominal: d.nominal, tulisan: d.tulisan, rot: -4, z: 3 });
  c.tempel(belah.pasangan, "pegang", { dari: "bawah", jarak: 120 });

  // "besoknya": a small tag, the next day
  const tag = c.kertas({ x: 300, y: 860, w: 250, h: 96, rot: -4, robek: "semua", amp: 3 });
  Object.assign(tag.isi.style, { display: "flex", alignItems: "center", justifyContent: "center",
    fontFamily: "var(--huruf-tangan)", fontSize: "64px", color: "var(--tinta)" });
  tag.isi.insertAdjacentText("beforeend", "besoknya…");
  c.tempel(tag, "besok", { dari: "kiri", jarak: 60 });

  // "belanja setengahnya": the right half tears off and falls away
  const tB = c.t("belanja");
  benda.bayangPisah(c, belah, tB);
  tl.to(belah.kanan, { x: 160, y: 620, rotation: 38, opacity: 0, duration: 0.8, ease: "power2.in" }, tB);
  tl.to(belah.kiri, { x: 40, rotation: -3, duration: 0.3, ease: "back.out(2)" }, tB + 0.05);

  // market: striped awning + shopper silhouette
  const XP = 790, YP = 1260;
  const tenda = c.kertas({ x: XP, y: YP - 300, w: 460, h: 120, rot: 1, robek: false, polos: false, html: `
    <div style="position:absolute;inset:0;background:repeating-linear-gradient(90deg, var(--merah) 0 46px, var(--kertas) 46px 92px)"></div>` });
  // scalloped bottom edge
  const r = 23, n = 10, pts = ["0px 0px", "460px 0px", "460px 78px"];
  for (let i = n - 1; i >= 0; i--) {
    const cx = i * 46 + r;
    for (let k = 0; k <= 6; k++) {
      const a = (k / 6) * Math.PI;
      pts.push(`${(cx + Math.cos(a) * r).toFixed(1)}px ${(78 + Math.sin(a) * r * 1.2).toFixed(1)}px`);
    }
  }
  tenda.isi.style.clipPath = `polygon(${pts.join(",")})`;
  c.tempel(tenda, "pasar", { dari: "atas" });
  const ibu = c.kertas({ x: XP, y: YP, w: 400, h: 470, rot: 2, robek: "semua", amp: 4,
    html: `<div style="position:absolute;left:8%;right:8%;bottom:0;height:90%">${benda.siluet.ibu}</div>` });
  c.tempel(ibu, "pasar+0.12", { dari: "bawah" });
  c.selotip({ x: XP, y: YP - 235, w: 180, rot: 4 }, "pasar+0.3");

  // confused: two hand-drawn question marks + a little shake
  const sv = c.svg({ x: XP + 40, y: YP - 470, w: 240, h: 200, z: 46 });
  const q = (dx, s) => {
    const p = c.garis(sv, `M${dx} ${60 * s} C ${dx} ${10 * s}, ${dx + 70 * s} ${10 * s}, ${dx + 70 * s} ${55 * s} C ${dx + 70 * s} ${90 * s}, ${dx + 35 * s} ${90 * s}, ${dx + 35 * s} ${125 * s}`,
      { warna: "var(--merah)", tebal: 11 });
    const dot = buatSvg("circle", { cx: dx + 35 * s, cy: 160 * s, r: 9, fill: "var(--merah)" }, sv);
    gsap.set(dot, { opacity: 0 });
    return [p, dot];
  };
  const [q1, d1] = q(20, 1), [q2, d2] = q(150, 0.72);
  c.gambar(q1, "bingung", { dur: 0.3 });
  tl.to(d1, { opacity: 1, duration: 0.05 }, c.t("bingung") + 0.3);
  c.gambar(q2, "bingung+0.25", { dur: 0.25 });
  tl.to(d2, { opacity: 1, duration: 0.05 }, c.t("bingung") + 0.5);
  c.goyang(ibu, "bingung+0.1", { kuat: 7 });
});
