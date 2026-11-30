// engine/kertas.js — paper toolkit. Adegan (scene types) are registered with
// Kertas.adegan(nama, fn) and receive a context `c` with helpers bound to their
// scene (see docs/api.md). Everything is deterministic: seeded randomness only.
(function (g) {
  const SVGNS = "http://www.w3.org/2000/svg";
  const ADEGAN = {};

  // ---------- utilities ----------
  function hash(str) {
    let h = 2166136261 >>> 0;
    for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    return h || 1;
  }
  function acak(seed) {
    let s = hash(seed);
    return () => {
      s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }
  function buat(tag, kelas, induk, gaya) {
    const e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (gaya) Object.assign(e.style, gaya);
    if (induk) induk.appendChild(e);
    return e;
  }
  function buatSvg(tag, attrs, induk) {
    const e = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
    if (induk) induk.appendChild(e);
    return e;
  }
  const px = (v) => (typeof v === "number" ? v + "px" : v);

  // Torn-paper outline as a CSS polygon (px). sisi: which edges are torn.
  function sobek(w, h, rnd, { sisi = "semua", amp = 5, langkah = 16 } = {}) {
    const torn = (s) => sisi === "semua" || sisi.includes(s);
    const pts = [];
    const edge = (x0, y0, x1, y1, s, nx, ny) => {
      const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(len / langkah));
      for (let i = 0; i < n; i++) {
        const f = i / n, j = torn(s) ? (rnd() - 0.5) * 2 * amp : 0;
        const jitterAlong = torn(s) ? (rnd() - 0.5) * langkah * 0.4 : 0;
        const x = x0 + (x1 - x0) * f + nx * (j - amp * 0.5) + (x1 - x0) / len * jitterAlong * (i ? 1 : 0);
        const y = y0 + (y1 - y0) * f + ny * (j - amp * 0.5) + (y1 - y0) / len * jitterAlong * (i ? 1 : 0);
        pts.push(`${x.toFixed(1)}px ${y.toFixed(1)}px`);
      }
    };
    edge(0, 0, w, 0, "atas", 0, -1);
    edge(w, 0, w, h, "kanan", 1, 0);
    edge(w, h, 0, h, "bawah", 0, 1);
    edge(0, h, 0, 0, "kiri", -1, 0);
    return `polygon(${pts.join(",")})`;
  }

  // ---------- per-scene context ----------
  function konteks({ scene, waktu, tl, akar }) {
    const rnd = acak(scene.id);
    const c = {
      s: scene, w: waktu, d: scene.data || {}, tl, el: akar, acak: rnd,
      mulai: waktu.mulai, akhir: waktu.akhir,
    };
    // static frame keeps the stage inside the platforms' safe area; the camera moves .panggung inside it
    c.bingkai = buat("div", "bingkai", akar);
    c.panggung = buat("div", "panggung", c.bingkai);
    c.teks = buat("div", "lapis-teks", akar);
    c.t = (ref) => g.KertasRef.resolve(ref, waktu);

    // A piece of paper. Returns the outer element (animate this one).
    c.kertas = ({ induk = c.panggung, x = 540, y = 1100, w = 400, h = 300, rot = 0, z, warna, kelas = "", html = "",
                  robek = "semua", amp = 5, bayang = true, polos = true } = {}) => {
      const luar = buat("div", "benda" + (bayang ? " bayang" : ""), induk, {
        left: px(x - w / 2), top: px(y - h / 2), width: px(w), height: px(h), zIndex: z ?? "",
      });
      const isi = buat("div", "isi " + (polos ? "kertas-polos " : "") + kelas, luar);
      if (warna) isi.style.background = warna;
      if (robek) isi.style.clipPath = sobek(w, h, rnd, { sisi: robek, amp });
      isi.innerHTML = html;
      luar.isi = isi;
      luar._rot = rot;
      gsap.set(luar, { rotation: rot, opacity: 0 });
      return luar;
    };

    // "Stick" a piece onto the page at `ref`.
    c.tempel = (benda, ref, { dari = "atas", jarak = 70, dur = 0.32, skala = 1.07, putar = 3 } = {}) => {
      const t = c.t(ref), r = benda._rot || 0;
      const d = { atas: [0, -jarak], bawah: [0, jarak], kiri: [-jarak, 0], kanan: [jarak, 0], skala: [0, 0] }[dari] || [0, -jarak];
      tl.fromTo(benda,
        { opacity: 0, x: d[0], y: d[1], scale: dari === "skala" ? 0.6 : skala, rotation: r + putar },
        { opacity: 1, x: 0, y: 0, scale: 1, rotation: r, duration: dur, ease: "back.out(1.7)", immediateRender: true }, t);
      return t + dur;
    };

    // Simple fade/scale for things that are drawn or already on the page.
    c.muncul = (benda, ref, { dur = 0.25, dariSkala = 0.9 } = {}) => {
      const t = c.t(ref);
      tl.fromTo(benda, { opacity: 0, scale: dariSkala }, { opacity: 1, scale: 1, duration: dur, ease: "power2.out", immediateRender: true }, t);
      return t + dur;
    };
    c.hilang = (benda, ref, { dur = 0.25 } = {}) => {
      const t = c.t(ref);
      tl.to(benda, { opacity: 0, duration: dur, ease: "power1.in" }, t);
      return t + dur;
    };

    // Strip of tape.
    c.selotip = ({ induk = c.panggung, x, y, w = 170, rot = 0, z = 50 }, ref) => {
      const e = buat("div", "selotip", induk, { left: px(x - w / 2), top: px(y - 23), width: px(w), zIndex: z });
      gsap.set(e, { rotation: rot });
      const t = c.t(ref);
      tl.fromTo(e, { opacity: 0, scaleX: 0 }, { opacity: 1, scaleX: 1, duration: 0.2, ease: "power2.out", immediateRender: true }, t);
      return e;
    };

    // Rubber stamp centred on (x, y).
    c.stempel = ({ induk = c.panggung, teks, x, y, rot = -6, ukuran = 64, warna, z = 60 }, ref) => {
      const luar = buat("div", "benda", induk, { left: px(x), top: px(y), width: "0px", height: "0px", zIndex: z });
      const s = buat("div", "stempel", luar, { fontSize: px(ukuran), transform: "translate(-50%,-50%)" });
      if (warna) s.style.color = warna;
      s.innerHTML = teks;
      const t = c.t(ref);
      tl.fromTo(luar, { opacity: 0, scale: 1.9, rotation: rot - 5 },
        { opacity: 0.94, scale: 1, rotation: rot, duration: 0.12, ease: "power4.in", immediateRender: true }, t);
      tl.to(luar, { scale: 1.025, duration: 0.05, ease: "power1.out" }, t + 0.12);
      tl.to(luar, { scale: 1, duration: 0.08, ease: "power1.in" }, t + 0.17);
      return luar;
    };

    // Typewriter: reveals `teks` into `node` char by char. Returns end time.
    c.ketik = (node, teks, ref, { cps = 20 } = {}) => {
      const t = c.t(ref);
      node.innerHTML = "";
      let i = 0;
      for (const kata of String(teks).split(/(\s+)/)) {
        if (/^\s+$/.test(kata)) { node.appendChild(document.createTextNode(" ")); i++; continue; }
        const w = buat("span", "", node, { display: "inline-block", whiteSpace: "nowrap" });
        for (const ch of kata) {
          const s = buat("span", "huruf", w);
          s.textContent = ch;
          tl.set(s, { opacity: 1 }, t + i / cps);
          i++;
        }
      }
      return t + i / cps;
    };

    // SVG layer for hand-drawn strokes. viewBox = its own pixel box.
    c.svg = ({ induk = c.panggung, x = 0, y = 0, w = 1080, h = 1920, z = 40 } = {}) => {
      const s = buatSvg("svg", { class: "coretan", width: w, height: h, viewBox: `0 0 ${w} ${h}` }, induk);
      Object.assign(s.style, { left: px(x), top: px(y), zIndex: z });
      return s;
    };
    // Stroke path (hidden until drawn with c.gambar). pathLength=1 keeps it layout-independent.
    c.garis = (svg, d, { warna = "var(--tinta)", tebal = 6, isi } = {}) =>
      buatSvg("path", { d, stroke: warna, "stroke-width": tebal, pathLength: 1, "stroke-dasharray": "1 1", "stroke-dashoffset": 1, ...(isi ? { fill: isi } : {}) }, svg);
    c.gambar = (path, ref, { dur = 0.4, ease = "power1.inOut" } = {}) => {
      const t = c.t(ref);
      tl.fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur, ease, immediateRender: true }, t);
      return t + dur;
    };
    // Reveal any element with a moving clip (for dashed lines, drawn areas).
    c.buka = (benda, ref, { arah = "bawah", dur = 0.4, ease = "none" } = {}) => {
      const t = c.t(ref);
      const awal = { bawah: "inset(0% 0% 100% 0%)", kanan: "inset(0% 100% 0% 0%)", atas: "inset(100% 0% 0% 0%)", kiri: "inset(0% 0% 0% 100%)" }[arah];
      tl.fromTo(benda, { clipPath: awal, opacity: 1 }, { clipPath: "inset(0% 0% 0% 0%)", duration: dur, ease, immediateRender: true }, t);
      return t + dur;
    };

    // Camera on the stage (never on the text layer).
    c.kamera = (efek, ref = "@0") => {
      const t = c.t(ref), p = c.panggung;
      const E = {
        diam: null,
        "pan-turun": [{ y: -380 }, { y: 0, duration: 0.75, ease: "power3.out" }],
        zoom: [{ scale: 0.82 }, { scale: 1, duration: 0.7, ease: "power3.out" }],
        mundur: [{ scale: 1.28 }, { scale: 1, duration: 0.8, ease: "power3.out" }],
        geser: [{ x: 520 }, { x: 0, duration: 0.7, ease: "power3.out" }],
        dolly: [{ scale: 1, y: 160 }, { scale: 1.07, y: 0, duration: Math.max(1, c.akhir - t), ease: "sine.inOut" }],
        "mundur-penuh": [{ scale: 1.45 }, { scale: 1, duration: 1.2, ease: "power2.inOut" }],
      };
      if (!(efek in E)) throw new Error(`Kamera "${efek}" tidak dikenal (scene ${c.s.id})`);
      if (E[efek]) tl.fromTo(p, E[efek][0], { ...E[efek][1], immediateRender: true }, t);
    };
    c.punch = (ref, { skala = 1.08, dur = 0.5, akhir = 1.03 } = {}) => {
      const t = c.t(ref);
      tl.to(c.panggung, { scale: skala, duration: 0.08, ease: "power2.out" }, t);
      tl.to(c.panggung, { scale: akhir, duration: dur, ease: "power2.out" }, t + 0.08);
    };
    c.goyang = (benda, ref, { kuat = 8 } = {}) => {
      const t = c.t(ref), r = benda._rot || 0;
      [[kuat, 0.05], [-kuat * 0.7, 0.07], [kuat * 0.35, 0.07], [0, 0.08]].reduce((acc, [dx, d]) => {
        tl.to(benda, { x: dx, rotation: r + dx * 0.15, duration: d, ease: "sine.inOut" }, acc);
        return acc + d;
      }, t);
    };

    // Text zone: big title (efek cap | ketik | coret | tempel).
    c.judul = ({ teks, pada = "@0.2", efek = "cap", langsung = false }) => {
      const box = buat("div", `judul ${efek}`, c.teks);
      const isi = buat("div", "isi-judul", box);
      const t = c.t(pada);
      if (langsung) { // already on the page (e.g. frame 0 thumbnail)
        isi.innerHTML = teks;
        gsap.set(box, { rotation: efek === "cap" ? -3 : 0, opacity: efek === "cap" ? 0.95 : 1 });
        return box;
      }
      if (efek === "cap") {
        isi.innerHTML = teks;
        gsap.set(box, { rotation: -3 });
        tl.fromTo(box, { opacity: 0, scale: 1.8, rotation: -9 }, { opacity: 0.95, scale: 1, rotation: -3, duration: 0.14, ease: "power4.in", immediateRender: true }, t);
      } else if (efek === "ketik") {
        c.ketik(isi, teks, t, { cps: 16 });
      } else if (efek === "coret") {
        const [a, b = ""] = String(teks).split("→").map((x) => x.trim());
        const sa = buat("span", "", isi, { position: "relative", display: "inline-block" });
        sa.textContent = a;
        // strike-through: a marker bar that grows from the left (size-independent)
        const ln = buat("div", "", sa, { position: "absolute", left: "-6%", width: "112%", top: "52%", height: "10px",
          borderRadius: "5px", background: "var(--merah)", transformOrigin: "0 50%" });
        gsap.set(ln, { rotation: -6, scaleX: 0 });
        isi.appendChild(document.createTextNode(" "));
        const sb = buat("span", "", isi);
        tl.fromTo(box, { opacity: 0 }, { opacity: 1, duration: 0.2, immediateRender: true }, c.mulai + 0.15);
        tl.to(ln, { scaleX: 1, duration: 0.3, ease: "power1.inOut" }, t);
        c.ketik(sb, "→ " + b, t + 0.35, { cps: 12 });
      } else {
        isi.innerHTML = teks;
        c.tempel(box, t);
      }
      return box;
    };
    c.caption = ({ teks, pada }) => {
      const box = buat("div", "caption", c.teks);
      const isi = buat("div", "isi kertas-polos bayang", box);
      isi.textContent = teks;
      gsap.set(isi, { rotation: -1 });
      isi._rot = -1;
      c.tempel(isi, pada ?? "@0.3", { dari: "bawah", jarak: 40 });
      return box;
    };
    return c;
  }

  // ---------- shared paper props ----------
  const benda = {};

  // A stylised (not real) banknote. bagian: "utuh" | "kiri" | "kanan".
  benda.uang = (c, { induk = c.panggung, x = 540, y = 1100, w = 760, h = 360, nominal = "10", tulisan = "SEPULUH", bagian = "utuh", rot = 0, z, bayang = true } = {}) => {
    // Halves overlap by LEBIH px so their shared jagged cut line meshes perfectly.
    const LEBIH = 6;
    const lebar = bagian === "utuh" ? w : w / 2 + LEBIH;
    const luar = c.kertas({ induk, x, y, w: lebar, h, rot, z, robek: false, polos: false, bayang, kelas: "uang-wadah" });
    const isi = luar.isi;
    Object.assign(isi.style, { overflow: "hidden", background: "var(--uang)" });
    if (bagian !== "utuh") {
      const r = acak(c.s.id + ":garis-potong"); // same seed for both halves -> same line
      const n = 26, ofs = bagian === "kiri" ? 0 : -(w / 2 - LEBIH);
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const xx = w / 2 + (r() - 0.5) * 6 + ofs, yy = (h * i) / n;
        pts.push(`${xx.toFixed(1)}px ${yy.toFixed(1)}px`);
      }
      isi.style.clipPath = bagian === "kiri"
        ? `polygon(0px 0px, ${pts.join(",")}, 0px ${h}px)`
        : `polygon(${pts.join(",")}, ${lebar}px ${h}px, ${lebar}px 0px)`;
    }
    luar.lebar = lebar;
    const note = buat("div", "uang", isi, { width: px(w), height: px(h), left: bagian === "kanan" ? px(-(w / 2 - LEBIH)) : "0px" });
    if (bagian !== "utuh") note.setAttribute("data-layout-ignore", ""); // half of the art is clipped on purpose
    note.innerHTML = `
      <div class="uang-pola"></div>
      <div class="uang-bingkai"></div>
      <div class="uang-medali"><div class="uang-medali-isi">${nominal}</div></div>
      <div class="uang-sudut kiri-atas">${nominal}</div><div class="uang-sudut kanan-atas">${nominal}</div>
      <div class="uang-sudut kiri-bawah">${nominal}</div><div class="uang-sudut kanan-bawah">${nominal}</div>
      <div class="uang-tengah"><div class="uang-kecil">UANG KERTAS</div><div class="uang-besar">${tulisan}</div><div class="uang-kecil">— ${nominal} —</div></div>`;
    return luar;
  };

  // A whole-looking note made of two meshed halves that can later split apart.
  // Returns { pasangan, kiri, kanan, LH }. pasangan is hidden until entered (c.tempel).
  benda.uangBelah = (c, { induk = c.panggung, x = 540, y = 1100, w = 760, h = 360, nominal = "10", tulisan = "SEPULUH", rot = 0, z } = {}) => {
    const LH = w / 2 + 6; // half width incl. overlap (see benda.uang)
    const pasangan = c.kertas({ induk, x, y, w, h, rot, z, robek: false, polos: false, bayang: false });
    pasangan.isi.style.overflow = "visible";
    const opsi = { induk: pasangan, y: h / 2, w, h, nominal, tulisan, bayang: false };
    const kiri = benda.uang(c, { ...opsi, x: LH / 2, bagian: "kiri" });
    const kanan = benda.uang(c, { ...opsi, x: w - LH / 2, bagian: "kanan" });
    gsap.set([kiri, kanan], { opacity: 1 });
    pasangan.classList.add("bayang"); // one shadow while whole
    return { pasangan, kiri, kanan, LH };
  };
  // Call when the halves separate: shadow moves from the pair to each half.
  benda.bayangPisah = (c, belah, t) => {
    const B = "drop-shadow(0 6px 5px rgba(40,30,15,0.28)) drop-shadow(0 1px 1px rgba(0,0,0,0.18))";
    c.tl.set(belah.pasangan, { filter: "none" }, t);
    c.tl.set([belah.kiri, belah.kanan], { filter: B }, t);
  };

  // Scissors, blades pointing down (rotate 180° for upward cuts). Pivot at (100,150) of a 200×300 box.
  // Returns { svg, bA, bB, pivot, buka(t, deg, dur) } — svg starts hidden (opacity 0).
  benda.gunting = (c, { induk = c.panggung, x = 0, y = 0, w = 200, z = 70 } = {}) => {
    const h = w * 1.5;
    const g = c.svg({ induk, x, y, w, h, z });
    g.setAttribute("viewBox", "0 0 200 300");
    g.setAttribute("class", "alat"); // not .coretan: keep the fills
    Object.assign(g.style, { position: "absolute", left: px(x), top: px(y), zIndex: z, overflow: "visible",
      filter: "drop-shadow(0 8px 6px rgba(40,30,15,0.3))" });
    const bilah = (m) => {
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
    gsap.set([bA, bB], { rotation: 0, ...pivot });
    gsap.set(g, { opacity: 0 });
    const buka = (t, deg, d = 0.14) => {
      c.tl.to(bA, { rotation: -deg, duration: d, ease: "power2.out", ...pivot }, t);
      c.tl.to(bB, { rotation: deg, duration: d, ease: "power2.out", ...pivot }, t);
    };
    return { svg: g, bA, bB, pivot, buka };
  };

  // Paper-cut silhouettes (SVG markup). Viewbox 0 0 400 480.
  benda.siluet = {
    menteri: `<svg viewBox="0 0 400 480" width="100%" height="100%">
      <path fill="var(--tinta)" d="M60 480 C 62 400, 92 352, 150 334 L 175 326 L 200 372 L 225 326 L 250 334 C 308 352, 338 400, 340 480 Z"/>
      <path fill="var(--kertas)" d="M175 326 L 200 372 L 225 326 L 214 322 L 200 340 L 186 322 Z"/>
      <path fill="var(--merah)" d="M196 344 L 204 344 L 210 420 L 200 436 L 190 420 Z"/>
      <path fill="var(--tinta)" d="M168 300 L 232 300 L 228 336 L 172 336 Z"/>
      <ellipse fill="var(--tinta)" cx="200" cy="232" rx="78" ry="92"/>
      <path fill="var(--tinta)" d="M124 168 C 124 120, 276 120, 276 168 L 280 190 L 120 190 Z"/>
      <rect x="120" y="182" width="160" height="10" fill="#000" opacity="0.35"/>
      <g fill="none" stroke="var(--kertas)" stroke-width="7">
        <circle cx="168" cy="238" r="22"/><circle cx="232" cy="238" r="22"/>
        <path d="M190 236 Q 200 230 210 236"/><path d="M146 234 L 126 228"/><path d="M254 234 L 274 228"/>
      </g></svg>`,
    ibu: `<svg viewBox="0 0 400 480" width="100%" height="100%">
      <path fill="var(--tinta)" d="M70 480 C 78 392, 110 340, 160 324 L 200 360 L 240 324 C 290 340, 322 392, 330 480 Z"/>
      <path fill="var(--kertas)" d="M168 330 L 200 362 L 232 330 L 222 326 L 200 344 L 178 326 Z"/>
      <path fill="var(--tinta)" d="M176 296 L 224 296 L 222 330 L 178 330 Z"/>
      <ellipse fill="var(--tinta)" cx="200" cy="236" rx="70" ry="84"/>
      <ellipse fill="var(--tinta)" cx="252" cy="176" rx="40" ry="34"/>
      <path fill="var(--tinta)" d="M132 214 C 128 150, 270 140, 270 214 L 262 196 C 240 168, 160 168, 140 200 Z"/></svg>`,
  };

  // ---------- registry + runner ----------
  g.Kertas = {
    adegan(nama, fn) { ADEGAN[nama] = fn; },
    benda, acak, buat, buatSvg, sobek, px,
    jalankan() {
      const N = g.NASKAH, W = g.WAKTU;
      if (!N || !W) throw new Error("NASKAH/WAKTU belum dimuat. Jalankan: npm run susun");
      const tl = gsap.timeline({ paused: true });
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = tl;
      for (const w of W.scene) {
        const s = N.scene.find((x) => x.id === w.id);
        const akar = document.getElementById("scene-" + w.id);
        if (!s || !akar) throw new Error(`Scene ${w.id} tidak sinkron dengan index.html. Jalankan: npm run susun`);
        const fn = ADEGAN[s.adegan];
        const c = konteks({ scene: s, waktu: w, tl, akar });
        c.kamera(s.kamera || "diam");
        if (fn) fn(c);
        else console.warn(`[kertas] Adegan "${s.adegan}" belum ada (scene ${s.id}); hanya judul & caption yang tampil.`);
        if (s.judul) c.judul(s.judul);
        if (s.caption) c.caption(s.caption);
      }
      tl.set({}, {}, W.durasi); // timeline spans the whole film
      tl.seek(0);
      return tl;
    },
  };
})(globalThis);
