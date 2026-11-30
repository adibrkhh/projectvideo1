# Engine API (`engine/kertas.js`)

## naskah.js

```js
globalThis.NASKAH = {
  judul, preset: "koran", tempo: 2.3,               // tempo = words/s for estimated timing
  vo: { file: "assets/vo.mp3", kata: "assets/vo.words.json", volume: 1, mulai: 0.3 },
  ambience: { nama: "ruang", volume: 0.18 },
  scene: [{
    id: "s1", adegan: "gunting",                       // scene type in adegan/
    vo: "Narration text for this scene.",
    pemicu: { potong: "gunting" },                     // trigger name -> word in this scene's vo (or seconds)
    kamera: "diam",                                    // diam | pan-turun | zoom | mundur | geser | dolly | mundur-penuh
    judul: { teks, pada: "potong", efek: "cap", langsung: false },   // efek: cap | ketik | coret ("A → B") | tempel
    caption: { teks, pada: "@0.3" },                   // ≤ 7 words
    sfx: [["kres", "potong"], ["whoosh", "@0"]],       // [sound, time ref, {volume}?]
    data: { ... },                                     // free data for the adegan; data.ekor = tail seconds (last scene)
  }],
};
```

**Time references** (everywhere a time is asked): `"@1.2"` = 1.2 s after scene start ·
`"potong"` = trigger · `"potong+0.3"` / `"potong-0.2"` · `"awal"` / `"akhir"`.

## Writing an adegan

```js
Kertas.adegan("nama", (c) => {
  const kartu = c.kertas({ x: 540, y: 1100, w: 600, h: 400, rot: -2, html: "..." });
  c.tempel(kartu, "@0.2");
  c.stempel({ teks: "LUNAS", x: 700, y: 1000 }, "bayar");
});
```

Context `c`:

| Member | Use |
|---|---|
| `c.s`, `c.d`, `c.w` | naskah scene, its `data`, its timing (`mulai`, `akhir`, `pemicu`) |
| `c.tl` | root GSAP timeline (absolute seconds) |
| `c.panggung` / `c.teks` | stage layer (camera moves it) / text layer (fixed) |
| `c.t(ref)` | time ref → absolute seconds |
| `c.acak()` | seeded random 0..1 (deterministic per scene) |
| `c.kertas({induk,x,y,w,h,rot,z,warna,kelas,html,robek,amp,bayang,polos})` | paper piece (hidden until entered). `robek`: `"semua"`, `"atas kiri"`…, or `false` |
| `c.tempel(el, ref, {dari,jarak,dur})` | stick it on (`dari`: atas/bawah/kiri/kanan/skala) |
| `c.muncul(el, ref)` / `c.hilang(el, ref)` | fade in/out (for drawn or already-present things) |
| `c.selotip({induk,x,y,w,rot}, ref)` | tape strip |
| `c.stempel({induk,teks,x,y,rot,ukuran,warna}, ref)` | rubber stamp |
| `c.ketik(node, teks, ref, {cps})` | typewriter; returns end time |
| `c.svg({x,y,w,h,z})`, `c.garis(svg, d, {warna,tebal})`, `c.gambar(path, ref, {dur})` | hand-drawn strokes |
| `c.buka(el, ref, {arah,dur})` | clip-reveal (dashed lines, handwriting) |
| `c.kamera(efek, ref)`, `c.punch(ref, {skala})`, `c.goyang(el, ref)` | camera / shake |
| `c.judul(cfg)`, `c.caption(cfg)` | called automatically from naskah |

Shared props: `Kertas.benda.uang(c, {x,y,w,h,nominal,tulisan,bagian:"utuh"|"kiri"|"kanan"})`,
`Kertas.benda.siluet.menteri | ibu` (SVG markup for `html`).

Register the file in the `ADEGAN` block of `index.html`. A scene whose adegan is not registered
still shows its title and caption (console warning).
