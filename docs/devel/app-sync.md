# Syncing patterns and previews from the app

The gallery's built-in patterns and every live preview on the site come straight
from the Design Studio for FastLED app repository. Nothing is hand-copied, so
re-run the sync whenever the app changes a node, its LED Preview renderer or its
built-in Pattern Library.

## Running it

The app checkout needs its own `npm install`. Then, from this repo:

```bash
node scripts/app-sync/sync.mjs
```

The script finds the app at `$DESIGN_STUDIO_APP`, or a
`Design-Studio-for-FastLED` checkout beside this repo. You can also pass the
path as the first argument. Commit everything it writes.

## What it writes

| Output | What it is |
| --- | --- |
| `src/lib/app-engine/engine.js` | The app's evaluator (`evaluateGraphFull`) plus its WebGL and 2D LED renderers, bundled with the app's own esbuild. |
| `src/lib/app-engine/rating.js` | The app's Studio Score judgement (`assessPattern`) and trust check (`patternNeedsTrust`), from `rating-entry.ts`. It carries the app's graph diagnostics, which roughly double its size, so only the review page loads it. |
| `src/lib/app-engine/codeSandbox.worker.js` | The app's Code-node sandbox worker, which both bundles spawn. |
| `src/lib/app-engine/audio.js` | The app's mic/track analysis (`FastLedAudioAnalyzer`, channel levels). The site's `AudioEngine` captures audio and runs this on every frame, so patterns get the app's full signal: bands, beat, spectrum, channel levels, and the Vibe, Song Structure and Pitch payloads. It also carries the audio dock's spectrum visualiser modes. |
| `src/lib/app-engine/ANIMARTRIX-LICENSE.md` | The licence of the AnimARTrix code inside `engine.js` and `rating.js` (CC BY-NC-SA 4.0), copied from the app. |
| `src/lib/built-in-patterns.json` | Catalogue of the app's `BUNDLED_PATTERNS`: title, generated description, tags (category plus "best on" forms) and three accent colours sampled from a render. |
| `public/pattern-files/built-in/*.fastled-pattern.json` | One file per built-in pattern, in the same `{ name, subgraph, groups }` shape the app's share produces. The preview fetches it and visitors download it. |

| `src/lib/node-reference.json` | The app's Help › Node Reference for every node in `NODE_LIBRARY`: overview, set-up steps, parts, port and property copy with defaults, and the example's title, path and explanation, resolved to plain text. `/nodes` renders it. `dump-node-reference.ts` mirrors the formatting helpers in the app's `HelpModal/NodeReference.tsx`; keep them in step. |
| `public/node-cards/**.svg` | The node cards, example graphs and LED previews the app generates with `npm run gen:node-cards`. Regenerate them in the app first when its reference changes. The copy replaces each graph's per-dot canvas grid with a pattern fill, which cuts the graphs from about 48 MB to 16 MB. |

The script only bundles the exports listed in `scripts/app-sync/engine-entry.ts`
and `rating-entry.ts`. `engine.d.ts` and `rating.d.ts` type them by hand, so
update each pair together. The app's `state/graphStore` is replaced with
`graph-store-stub.ts`: it is the editor's whole project store. The evaluator
reads only two empty-for-a-pattern fields from it, and the graph diagnostics
read the root graph, which a shared pattern does not have.

## How the site uses it

- `src/lib/app-engine/pattern-runner.ts` runs one pattern in its own evaluator
  namespace, the same way the app's rating driver does. It binds the pattern's
  audio GroupInputs to the visitor's live audio, or to silence when none is
  playing. Silent audio-reactive patterns rest at their silence floor, often
  black, exactly as in the app. Only the sync's accent-colour sampling feeds a
  synthetic beat.
- Live audio must carry every field the app's analyser emits. Before
  `audio.js`, the site's analyser omitted channel levels and the detector
  payloads. Audio Features then fell back to a slow derived level, so patterns
  lagged the mic by 1–3 s or never reacted, while the spectrum strip stayed
  instant.
- `LivePatternCanvas` renders at 16×16, the app's LED Preview default, in the
  app's "standard" preview style. Gallery cards use the app's 2D renderer,
  because a page gets only about 16 WebGL contexts. The detail page uses the
  WebGL shader.
- Built-in patterns are first-party, so the site runs their Formula and Code
  nodes without a trust prompt, as the app does. Community uploads still ask.
- The gallery lists published community uploads first, then the built-ins in the
  app's library order.

- The moderator Studio Score (`studio-score.ts`) runs the app's own
  `assessPattern`: the same displays, audio scenarios and criteria as the app's
  Pattern Insights. Shared files carry no "best on" tags, so uploads are judged
  on a matrix. A pattern with Formula, Expression or Code nodes is not scored,
  because the moderator bench never runs them.
- The clip backfill (`generate-preview-clip.ts`) captures through a pattern
  runner and the engine's renderers.

- The dev-only hero-loop renderer (`src/lib/hero-loop/`) draws through the
  engine too; see [hero-loop-render.md](hero-loop-render.md).

## Site-owned pieces

The site keeps no copy of the app's evaluator. What it owns itself:

- `src/lib/audio-engine.ts`: microphone and local-track capture. It runs the
  app's analysis from `audio.js` on each frame.
- The node, edge and audio types in `engine.d.ts`, declared by hand.
- The gallery's trust check, `src/lib/pattern-trust.ts`. It is synchronous so
  it can ask before the engine has loaded. Keep its list in step with the app's.
