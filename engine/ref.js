// engine/ref.js — shared by the browser engine and Node tools.
// Resolves a time reference inside a scene to absolute seconds:
//   "@1.2"          -> scene start + 1.2 s
//   "kiri"          -> time of pemicu "kiri"
//   "kiri+0.3"      -> 0.3 s after pemicu "kiri"   ("kiri-0.2" = before)
//   number          -> absolute seconds (rarely needed)
(function (g) {
  function resolve(ref, scene) {
    if (typeof ref === "number") return ref;
    if (ref == null) return scene.mulai;
    const s = String(ref).trim();
    if (s.startsWith("@")) { // "@1.2", "@1.2+0.3"
      const m = s.match(/^@(\d+(?:\.\d+)?)?((?:[+-]\d+(?:\.\d+)?)*)$/);
      if (!m) throw new Error(`Referensi waktu tidak valid: "${ref}" (scene ${scene.id})`);
      let v = parseFloat(m[1] || "0");
      for (const o of m[2].match(/[+-]\d+(?:\.\d+)?/g) || []) v += parseFloat(o);
      return Math.round((scene.mulai + v) * 1000) / 1000;
    }
    const m = s.match(/^(.*?)(?:([+-])(\d+(?:\.\d+)?))?$/);
    if (!m) throw new Error(`Referensi waktu tidak valid: "${ref}" (scene ${scene.id})`);
    const [, base, sign, off] = m;
    let t;
    if (base === "" || base === "awal") {
      t = scene.mulai;
    } else if (base === "akhir") {
      t = scene.akhir;
    } else {
      if (!(base in scene.pemicu)) throw new Error(`Pemicu "${base}" tidak ada di scene ${scene.id}`);
      t = scene.pemicu[base];
    }
    if (sign) t += (sign === "+" ? 1 : -1) * parseFloat(off);
    return Math.round(t * 1000) / 1000;
  }
  g.KertasRef = { resolve };
})(globalThis);
