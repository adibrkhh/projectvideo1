// adegan/papan.js — a board of paper props, each entering on its own trigger.
// data.benda: [{ jenis, masuk, x, y, ...options }]
//   kalender     { hari, bulan, tahun, tandai }   tandai = ref: red marker circle around the day
//   jam          { pukul, label, jarum }           jarum = ref: hands swing to `pukul`
//   siluet       { tokoh: "menteri"|"ibu", label } polaroid with paper-cut silhouette
//   kartu-nama   { nama, jabatan }                 typed name card
//   gunting-kecil {}                               small scissors stuck on, snips once
(function () {
  const { benda, buat, buatSvg } = Kertas;
  const JENIS = {};

  JENIS.kalender = (c, o) => {
    const w = o.w ?? 420, h = o.h ?? 520;
    const k = c.kertas({ x: o.x, y: o.y, w, h, rot: o.rot ?? -3, robek: "bawah", amp: 7, html: `
      <div style="position:absolute;left:0;right:0;top:0;height:70px;background:var(--kraft)"></div>
      <div style="position:absolute;left:0;right:0;top:70px;height:96px;background:var(--merah);color:var(--kertas);
        font-family:var(--huruf-judul);font-weight:900;font-size:64px;letter-spacing:0.12em;display:flex;align-items:center;justify-content:center">${o.bulan}</div>
      <div class="kal-hari" style="position:absolute;left:0;right:0;top:170px;height:250px;display:flex;align-items:center;justify-content:center;
        font-family:var(--huruf-judul);font-weight:900;font-size:240px;line-height:1">${o.hari}</div>
      <div style="position:absolute;left:0;right:0;bottom:34px;text-align:center;font-family:var(--huruf-teks);font-weight:700;font-size:44px;letter-spacing:0.3em">${o.tahun}</div>` });
    // binder rings
    for (const dx of [-110, 110]) {
      const r = buat("div", "", k, { position: "absolute", left: w / 2 + dx - 14 + "px", top: "-22px", width: "28px", height: "62px",
        borderRadius: "14px", border: "6px solid var(--tinta)", background: "transparent", zIndex: 2 });
      r.setAttribute("aria-hidden", "true");
    }
    c.tempel(k, o.masuk);
    c.selotip({ x: o.x + w / 2 - 30, y: o.y + h / 2 - 50, w: 150, rot: -50 }, `${o.masuk}+0.25`);
    if (o.tandai) {
      const sv = c.svg({ induk: k, x: w / 2 - 170, y: 160, w: 340, h: 270, z: 5 });
      const p = c.garis(sv, "M300 60 C 360 150, 300 250, 170 255 C 40 258, 0 170, 20 100 C 40 30, 140 5, 230 20 C 280 30, 310 50, 318 80",
        { warna: "var(--merah)", tebal: 9 });
      c.gambar(p, `${o.tandai}+0.1`, { dur: 0.45 });
    }
    return k;
  };

  JENIS.jam = (c, o) => {
    const d = o.d ?? 380;
    const k = c.kertas({ x: o.x, y: o.y, w: d, h: d, rot: o.rot ?? 4, robek: false });
    k.isi.style.borderRadius = "50%";
    k.isi.style.border = "8px solid var(--tinta)";
    const sv = c.svg({ induk: k, x: 0, y: 0, w: d, h: d, z: 3 });
    const cx = d / 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, r1 = cx - 30, r2 = cx - (i % 3 === 0 ? 62 : 46);
      buatSvg("line", { x1: cx + Math.sin(a) * r1, y1: cx - Math.cos(a) * r1, x2: cx + Math.sin(a) * r2, y2: cx - Math.cos(a) * r2,
        stroke: "var(--tinta)", "stroke-width": i % 3 === 0 ? 8 : 4, "stroke-linecap": "round" }, sv);
    }
    const jarum = (len, tebal) => buatSvg("line", { x1: cx, y1: cx, x2: cx, y2: cx - len, stroke: "var(--tinta)", "stroke-width": tebal, "stroke-linecap": "round" }, sv);
    const jJam = jarum(cx * 0.48, 14), jMenit = jarum(cx * 0.7, 8);
    buatSvg("circle", { cx, cy: cx, r: 12, fill: "var(--merah)" }, sv);
    const pusat = { svgOrigin: `${cx} ${cx}` };
    gsap.set([jJam, jMenit], { rotation: 0, ...pusat });
    c.tempel(k, o.masuk, { dari: "kanan" });
    if (o.jarum) {
      const t = c.t(o.jarum);
      // minute hand sweeps a full turn, hour hand lands on `pukul`
      c.tl.to(jMenit, { rotation: 360, duration: 0.7, ease: "power2.inOut", ...pusat }, t);
      c.tl.to(jJam, { rotation: (o.pukul % 12) * 30, duration: 0.7, ease: "power2.inOut", ...pusat }, t);
      if (o.label) {
        const lb = buat("div", "", c.panggung, { position: "absolute", left: o.x - 300 + "px", top: o.y - d / 2 - 100 + "px", width: "280px",
          textAlign: "center", fontFamily: "var(--huruf-tangan)", fontSize: "76px", color: "var(--merah)", zIndex: 45 });
        lb.textContent = o.label;
        gsap.set(lb, { rotation: -5, opacity: 0 });
        c.buka(lb, `${o.jarum}+0.5`, { arah: "kanan", dur: 0.45 });
      }
    }
    return k;
  };

  JENIS.siluet = (c, o) => {
    const w = o.w ?? 470, h = o.h ?? 560;
    const k = c.kertas({ x: o.x, y: o.y, w, h, rot: o.rot ?? 2, robek: false, html: `
      <div style="position:absolute;left:28px;right:28px;top:28px;bottom:110px;background:var(--kertas-2);overflow:hidden">
        <div style="position:absolute;left:8%;right:8%;bottom:0;height:92%">${benda.siluet[o.tokoh]}</div></div>
      <div style="position:absolute;left:0;right:0;bottom:24px;text-align:center;font-family:var(--huruf-tangan);font-size:58px;color:var(--tinta)">${o.label ?? ""}</div>` });
    c.tempel(k, o.masuk, { dari: "atas" });
    c.selotip({ x: o.x, y: o.y - h / 2 + 4, w: 190, rot: -3 }, `${o.masuk}+0.25`);
    return k;
  };

  JENIS["kartu-nama"] = (c, o) => {
    const w = o.w ?? 700, h = o.h ?? 190;
    const k = c.kertas({ x: o.x, y: o.y, w, h, rot: o.rot ?? -1.5, robek: "kiri kanan", amp: 4 });
    const n1 = buat("div", "", k.isi, { position: "absolute", left: "0", right: "0", top: "30px", textAlign: "center",
      fontFamily: "var(--huruf-ketik)", fontSize: "50px", color: "var(--tinta)" });
    const n2 = buat("div", "", k.isi, { position: "absolute", left: "0", right: "0", top: "106px", textAlign: "center",
      fontFamily: "var(--huruf-ketik)", fontSize: "38px", color: "var(--tinta-pudar)" });
    c.tempel(k, o.masuk, { dari: "bawah" });
    const akhir = c.ketik(n1, o.nama, `${o.masuk}+0.3`, { cps: 26 });
    c.ketik(n2, o.jabatan, akhir + 0.1, { cps: 26 });
    return k;
  };

  JENIS["gunting-kecil"] = (c, o) => {
    const w = o.w ?? 150;
    const gt = benda.gunting(c, { x: o.x - w / 2, y: o.y - w * 0.75, w, z: 75 });
    gsap.set(gt.svg, { rotation: o.rot ?? -35 });
    const t = c.t(o.masuk);
    c.tl.fromTo(gt.svg, { opacity: 0, scale: 1.4 }, { opacity: 1, scale: 1, duration: 0.25, ease: "back.out(2)", immediateRender: true }, t);
    gt.buka(t + 0.25, 18);
    gt.buka(t + 0.45, 0, 0.07);
    return gt.svg;
  };

  Kertas.adegan("papan", (c) => {
    for (const o of c.d.benda || []) {
      const f = JENIS[o.jenis];
      if (!f) throw new Error(`papan: jenis benda "${o.jenis}" tidak dikenal (scene ${c.s.id})`);
      f(c, o);
    }
  });
})();
