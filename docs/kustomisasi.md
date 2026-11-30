# Kustomisasi

## Presets
Defined as `.preset-<nama>` blocks of CSS variables in `engine/kertas.css`; add the name to
`PRESETS` in `tools/render.mjs`. Available now: `koran`.

## SFX bank (`tools/sfx.mjs`, 3 variants each; `susun` rotates them)

| Name | Use |
|---|---|
| `tempel` | paper pressed onto paper |
| `selotip-tempel` | tape pulled and pressed |
| `stempel` | rubber stamp |
| `kres` | scissors closing through paper |
| `gunting-buka` | scissors opening |
| `sobek` | paper tear |
| `spidol` / `pensil` | marker / pencil stroke |
| `ketik` | burst of typewriter keys |
| `centang` | tick mark |
| `benar` / `salah` | success / fail tones |
| `whoosh` | camera move / transition |
| `balik-halaman` | page flip |
| ambience `ruang` | quiet room tone (mp3, 75 s) |

New sound: add a recipe to `RESEP` in `tools/sfx.mjs`, then `node tools/sfx.mjs <nama>`.

## Voice (`tools/suara.mjs`)
`npm run suara -- cartesia [voice-id]` → `assets/vo.mp3` + `assets/vo.words.json`
(word timestamps from the API). The key is read from `CARTESIA_API_KEY` in `.env` or the
environment; in cloud sessions the proxy can inject it instead. Never paste keys into chat.
