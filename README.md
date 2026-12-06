# Olea Residences — penthouse footage experience

All the realism comes from the real footage. The code only handles interaction:
an aerial landing view with a Penthouse button, a cinematic descent into the
interior, a scroll/drag/arrow-key walkthrough, and a balcony view over the compound.

Stack: React 19 · Vite · TypeScript · GSAP · zustand · Tailwind CSS v4.
There is no 3D engine. Footage plays as WebP frame sequences drawn on a `<canvas>`.

## Run

```bash
npm install
npm run frames     # only after replacing footage in raw/ — writes public/frames/
npm run dev        # http://localhost:5173
npm run build
```

Test (with the dev server running): `npm run e2e` or `npm run e2e -- --mobile`.
It takes a screenshot of every stage into `screenshots/` and fails if the console shows any error.

## Footage mapping

| Role | Source file | What it shows |
|---|---|---|
| `aerial` | `raw/clip2.mp4` (Drone_descending_toward_penthous…) | Drone over the lake, descending to the top-floor terrace |
| `interior` | `raw/clip3.mp4` (Walking_through_penthouse_living…) | Through the glass door → living room → kitchen island → dining |
| `balcony` | `raw/clip1.mp4` (Camera_revealing_compound_panora…) | From inside the glass doors, out onto the terrace, revealing the lake and skyline |

Change the mapping in `scripts/extract-frames.mjs` (`CLIPS`), then run `npm run frames`.

## Why frame sequences (not `-g 1` video)

Every source clip is 3.9 s, 94 frames at 1080p. As WebP sequences that is about 25 MB
for the desktop set (1920 px) and about 10 MB for the mobile set (960 px). Everything is
preloaded behind the loading screen, so any frame can be drawn instantly. Seeking a
`<video>`, even one with all keyframes (`-g 1`), is asynchronous and has to decode
on each seek. It stutters during fast scrubbing, Safari is the worst case, and mobile
browsers limit preloading. With frames on a canvas, scrubbing is exact and works the
same in every browser. When scrubbing between frames, the canvas also blends the two
neighbouring frames, so slow scrubs look smooth at 24 fps.

## Configuration — `src/data/config.ts`

- `hotspot`: position of the Penthouse button, as a fraction of the original video frame.
  Open `/?debug` and drag the button. The value is shown on screen and saved
  in localStorage; paste it into the config to make it permanent.
- `steps`: interior steps (label + position 0..1 in the interior clip). These drive the
  thumbnail strip and the step counter.
- `scrub`: wheel, drag and arrow-key sensitivity and smoothing.
- `grade`: colour grade (CSS filter on the canvas). `crossfade`: duration of the
  dissolve between clips.

## Structure

```
raw/                      source clips (not served)
public/frames/            generated WebP sequences + manifest.json
scripts/extract-frames.mjs  ffmpeg export (ffmpeg-static, no system install needed)
scripts/e2e.mjs           Playwright test with screenshots
src/data/config.ts        all settings
src/lib/sequences.ts      manifest, hd/sd choice, preloading
src/lib/engine.ts         canvas player + transitions (GSAP)
src/components/Stage.tsx  canvas, input, Penthouse hotspot (+ debug drag)
src/components/UI.tsx     loader, landing, interior HUD + strip, balcony HUD, grain/vignette
```
