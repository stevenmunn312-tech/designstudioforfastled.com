# Rendering the "Live authoring" hero loop

The `Live authoring` section the home page used to have ("Move a slider, see
it immediately") played a seamlessly looping clip of a Juggle patch whose
`count` slider is dragged 1 → 8 → 1. The home page no longer shows it, but
`public/app/juggle-loop.*` and this tool remain for a section that wants it
back. The tool renders with the app's own engine (`engine.js`), so a new clip
shows Juggle as v1 draws it: bare dots, with no trail.

Run `npm run dev` and open `/dev/hero-loop` on the dev server. The route
404s outside development.

## Why it is rendered rather than screen-recorded

A screen recording cannot produce a clean seam here, for reasons that come
out of the app's `evalJuggle` (`src/nodes/generative/evaluate.ts` in the app
repository):

1. **Two sinusoids have to realign, not one.** Dot 0 is driven by
   `sin(t * speed * 2.5)` for position and `sin(t * speed * 3)` for its ±25%
   brightness pulse. Those frequencies are in a 6:5 ratio, so the shortest
   seamless interval is *five* position periods, not one. Cutting at one
   position period leaves the pulse 0.2 of a cycle out and steps the dot's
   brightness 0.75 → 0.99 across the seam.
2. **The phase is accumulated.** Juggle adds each pass's time to its phase
   rather than reading the clock, so a later lap carries float error of
   about 1e-13. At t = 0 exactly, dot 0 sits at x = 15.5, where that error
   flips its rounding and the wrap lands a pixel out. `tickForFrame` samples
   half a frame in, off every rounding edge.
3. **Sub-frame drift.** The loop period is an irrational number of frames at
   any real capture rate, so a hand-trimmed recording is always off by a
   fraction of a frame.

Trails cannot be added: it fades on a clock of whole 60ths of a second and
carries the unspent part over, and a lap is 628.3 60ths, so that carry never
repeats and the seam check never passes.

Colour needs no handling: `evalJuggle` samples the palette at
`(travel * 0.35 + i / dots) % 1`, and `i / dots` is 0 for dot 0 whatever
`count` is, so the surviving ball's colour is a pure function of its position
and realigns for free.

## What the tool does

- [`juggle-loop.ts`](../../src/lib/hero-loop/juggle-loop.ts) — the schedule.
  Loop period, frame sampling, the `count` keyframes, and the Juggle graph.
  Everything is a pure function of loop phase, which is what makes the seam
  provable instead of eyeballed. **This is the file to edit when tuning.**
- [`draw-overlay.ts`](../../src/lib/hero-loop/draw-overlay.ts) — the node card,
  sliders, cable, and matrix frame, drawn into the same canvas as the LEDs.
  Compositing the slider into the frames (rather than animating DOM over a
  `<video>`) is what keeps the handle and the matrix in lockstep; a CSS
  animation and a looping `<video>` drift apart within a minute.
- [`render-juggle-loop.ts`](../../src/lib/hero-loop/render-juggle-loop.ts) —
  runs discarded warm-up laps until the evaluator state stops changing between
  laps, captures one lap as PNGs, then re-evaluates phase 0 of the following
  lap and compares it against the captured frame 0.

**Do not encode a clip whose seam check failed.** The usual failure mode is a
handful of LEDs differing by 1/255 — invisible while scrubbing, visible as a
tick once it loops.

## Encoding

**Render & save frames…** writes `frame-0000.png` … `frame-0239.png` through
the dev-only route at
[`/api/dev/hero-loop-frame`](../../src/app/api/dev/hero-loop-frame/route.ts),
which drops them in `%TEMP%/hero-loop-frames` (`$TMPDIR/hero-loop-frames` on
Unix) and clears the directory first. The page prints the exact path when the
run finishes. They are a ~50MB intermediate that only ffmpeg consumes, which
is why they land outside the repo. From that folder:

```bash
ffmpeg -framerate 60 -i frame-%04d.png -c:v libvpx-vp9 -pix_fmt yuv420p -b:v 0 -crf 32 -row-mt 1 -an juggle-loop.webm
```

```bash
ffmpeg -framerate 60 -i frame-%04d.png -c:v libx264 -pix_fmt yuv420p -crf 20 -movflags +faststart -an juggle-loop.mp4
```

The MP4 is the Safari fallback — VP9 in WebM is not reliable there. Both go in
`public/app/`.

Verify the encode preserved the seam before shipping. VP9 with a long GOP can
smear the last frames; if the wrap looks soft, add `-g 240` so the clip is
exactly one GOP:

```bash
ffmpeg -i juggle-loop.webm -vf "select='eq(n\,0)+eq(n\,239)'" -vsync 0 seam-%d.png
```

## Embedding

Not wired at present. [`MotionSafeVideo`](../../src/components/motion-safe-video.tsx)
plays a `{ webm, mp4 }` pair with a poster, as the home hero does. It renders
the poster on the server and only upgrades to `<video>` once the client
confirms `prefers-reduced-motion` is not set, so a visitor who asked for less
motion never fetches the clip.

## Tuning

Edit `SLIDER_PATH` in `juggle-loop.ts` to change how the drag reads. The
handle is continuous and `countAt()` rounds it, which is how the real slider
behaves under a drag — the matrix snaps between lane layouts while the handle
glides.

Two constraints on any edit:

- First and last keyframes must sit at `COUNT_MIN`, so a lone dot sits on
  either side of the cut.
- Every `count` change re-lanes *all* dots (`laneY` divides the height by
  `dots`), so the whole set jumps rows on each step. Budget enough dwell time
  per step that this reads as the pattern reconfiguring rather than as noise.

The loop period comes from Juggle's rate at Speed 1, the app's
`SPEED_MAX.Juggle`, copied into `juggle-loop.ts`. Check it when the app
retunes Juggle.

Use **Verify seam only** while tuning — it skips PNG encoding, which is most
of the run time.
