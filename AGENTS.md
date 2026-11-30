# AGENTS.md — Kit Kertas

Kit Kertas makes vertical (1080×1920) paper-collage videos on [HyperFrames](https://hyperframes.heygen.com):
torn cards, tape, stamps, typewriter text, pencil/marker strokes, scissors — every object is
*stuck / typed / drawn / stamped* in sync with the narration.

Read this file fully, then `docs/api.md` (engine API), `docs/gaya.md` (look & rules),
`docs/kustomisasi.md` (presets, SFX, voices). Working examples: `adegan/*.js`, `naskah.js`.
Project state: `BRIEF.md`, `STORYBOARD.md`, `PROGRESS.md`.

## 1. Map

| Path | What | Edit? |
|---|---|---|
| `naskah.js` | The story: scenes, narration (`vo`), trigger words, titles, captions, SFX | **Yes — main file** |
| `adegan/*.js` | Scene types (`Kertas.adegan(nama, fn)`) | Yes (add new ones) |
| `index.html` | Root composition. `SUSUN:*` blocks are generated; `ADEGAN` block lists scene scripts | Only the ADEGAN block |
| `engine/` | `kertas.js` (toolkit), `kertas.css` (presets), `ref.js` (time refs) | Only with owner approval |
| `tools/` | `susun`, `sfx`, `suara`, `tekstur`, `snap`, `render` | Only with owner approval (adding an SFX recipe is fine) |
| `build/waktu.js` | Generated timing | Never by hand |
| `assets/` | fonts (OFL/Apache), sfx (generated), tekstur (generated), voiceover | Generated |

## 2. Commands

```bash
npm run susun                 # naskah.js (+ assets/vo.words.json) -> timing, scene + audio clips
npm run check                 # HyperFrames lint + runtime + layout + craft gate
npm run snap [-- s1 s4]       # snapshots at each scene start, trigger (+0.35 s) and end
npm run render -- koran [--start 0 --end 6] [--draft]   # MP4 to renders/
npm run suara -- cartesia [voice-id]                     # voiceover + word timestamps (uses credits!)
node tools/sfx.mjs [nama]     # (re)generate SFX bank
node tools/tekstur.mjs        # (re)generate paper-grain PNGs
```

Without a voiceover, `susun` estimates word timing from `tempo` (words/s). After `npm run suara`,
re-run `susun`: everything is keyed to words, so animation follows the real voice.

## 3. Workflow (one scene at a time)

write/adjust `naskah.js` → `adegan/<nama>.js` → `npm run susun` → `npm run check` →
`npm run snap -- <scene>` → **look at the PNGs** → fix → log in `PROGRESS.md`.

## 4. Hard rules

- Deterministic only: no `Math.random`, `Date.now`, `repeat: -1`, network fetches. Use `c.acak`.
- Never put a static SVG `transform` attribute on a group you animate (GSAP owns it).
- Objects enter by being stuck/typed/drawn/stamped (`c.tempel`, `c.ketik`, `c.gambar`, `c.stempel`) —
  never just pop in. Exception: frame 0 of the film may show the thumbnail state.
- Text zone is y 340–720 (title + caption). Subjects live in y 760–1500. Keep the bottom ~400 px
  and right edge free of key content (platform UI).
- Each trigger word must be in that scene's `vo` and not reused as a trigger in a later scene.
- Facts need a source (see `BRIEF.md`). No unchecked photos. No glow/neon. Not everything tilted/bouncy.
- No placeholders in code. Never commit `.env` or API keys.

## 5. HyperFrames contract (already satisfied by the engine)

One paused root timeline registered as `window.__timelines["main"]`; timed elements have
`data-start`/`data-duration` and `class="clip"`; audio is `<audio>` clips. See `npx hyperframes docs`.
