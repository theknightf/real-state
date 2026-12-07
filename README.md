# OLEA Residences: interactive penthouse tour + landing page (placeholder brand)

One continuous video, `raw/tour.mp4`, drives the hero: aerial view of the compound → **Penthouse** button →
cinematic glide down to the terrace and through the glass doors → free tour of the rooms → balcony with a
detail panel. A full landing page follows below the hero.

Stack: React 19 · Vite · TypeScript · Tailwind v4 · GSAP (+ScrollTrigger) · Lenis · zustand.
No 3D engine. The footage is drawn on a `<canvas>` from pre-extracted frames.

**All copy, numbers, contact details and the brand name live in `src/content/site.ts`, and all of it is SAMPLE content.**
Nothing there is a real figure, price, award or legal claim. The brand name is set in one place: `site.brand.name`.

## Run

```bash
npm install
npm run dev                # http://localhost:5173  (add ?debug to drag the Penthouse button into place)
npm run build && npm run preview
npm run e2e                # Playwright: screenshots of every stage + section → screenshots/  (add -- --mobile)
node scripts/perf.mjs      # frame-pacing probe (add --mobile / --headed)
```

## Footage timeline (detected from `raw/tour.mp4`, 1280×720, 24 fps, 361 frames, 15.04 s)

| Source time | What the footage shows | Chapter |
|---|---|---|
| 0.0 – 2.0 s | Drone orbit over the compound (lake, pools, towers) | 01 Aerial (landing hold) |
| 2.0 – 4.25 s | Descent to the top-floor terrace of the tower | 02 Arrival |
| 4.25 – 5.5 s | Terrace → through the folding glass doors | 03 Entrance |
| 5.5 – 7.0 s | Living room | 04 Living room |
| 7.0 – 8.75 s | Kitchen island | 05 Kitchen |
| 8.75 – 10.5 s | Dining area | 06 Dining |
| 10.5 – 12.0 s | Through the balcony doors | 07 Balcony |
| 12.0 – 15.04 s | Wide view of the compound from the balcony (steady from ≈ 13 s) | 07 Balcony (detail panel from 12.4 s) |

There is no bedroom in this footage, so the tour has no bedroom chapter. Chapter times, thumbnails and copy are in
`site.tour.chapters` (source seconds). The older clips in `raw/clip1-3.mp4` are kept only as a fallback source;
the site does not load them.

## Frame pipeline: `scripts/build-frames.mjs`

1. **Extract** every native frame of `raw/tour.mp4` to lossless PNG (no re-compression).
2. **Upscale ×2 with Real-ESRGAN** (`realesr-animevideov3`, ncnn-vulkan, runs on the GPU): 1280×720 → 2560×1440.
   Run separately (about 11 s per frame on an Intel UHD 620, about 65 min in total):
   `realesrgan-ncnn-vulkan -i <work>/src -o <work>/up -n realesr-animevideov3 -s 2 -f png`.
   `realesrgan-x4plus` looked marginally better but took more than 5 min per frame here.
3. **Interpolate 24 → 60 fps** with ffmpeg `minterpolate` (motion-compensated: `mci`, `aobmc`, bidirectional),
   at 1920×1080, in 4 parallel chunks stitched on exact 2:5 frame boundaries. (RIFE needs a CUDA or Vulkan build that
   was not practical here; minterpolate is the fallback the brief allows.)
4. **Encode** with the warm colour grade baked in (it used to be a CSS filter, which cost a GPU pass every frame):
   - `hd`: 1920 px **AVIF** q62, every 60 fps frame (desktop)
   - `sd`: 960 px **WebP** q85, every 2nd frame, i.e. 30 fps (phones, small windows, browsers without AVIF). The player blends between frames.
   - 8 gallery / card stills in `public/stills/`.

```bash
node scripts/build-frames.mjs --step=extract
# … run Real-ESRGAN (step 2) …
node scripts/build-frames.mjs --step=interp --src=up     # --src=src skips the upscale
node scripts/build-frames.mjs --step=encode --src=up     # --set=hd|sd for one set only
```

## Player (`src/lib/engine.ts`, `src/lib/sequences.ts`)

- **Playhead model:** the playhead is a float frame on the 60 fps grid. Wheel, drag, touch and arrow keys push a *target*. The playhead
  follows it with a critically damped spring, and releasing a drag keeps its velocity (momentum with friction).
- **Blending:** neighbouring frames are drawn with fractional alpha, so slow scrubbing never steps.
- **Chapter clicks:** GSAP eased glides, whose duration scales with the distance. The Penthouse button plays the descent
  as one slow-in, slow-out move, with a light push-in at the doors.
- **Auto-tour:** a round play/pause button with a progress ring. It plays at 0.55× speed and slows further on the balcony.
- **Balcony:** at the balcony the input is damped and the spring gets heavier, so the motion slows and holds on the
  wide view. A glass detail panel slides in with Back inside / Back to compound / Book a visit.
- **Look-around:** frames are drawn 7 % larger than the viewport and shifted up to 3 % by mouse position, horizontal
  touch drag or device tilt (iOS asks permission on the first tap). This is turned off for reduced motion.
- **Scroll lock:** while you are in the tour at the top of the page, wheel and touch drive the camera. The Details and nav
  buttons release the lock and scroll on (Lenis).
- **Loading:** files stream in playback order. The loading bar covers the opening (aerial → entrance) and the rest loads
  in the background. Every file is kept as a compressed Blob. Full-resolution `ImageBitmap`s are decoded off the main thread
  in a window around the playhead and evicted (LRU) against a memory budget (420 MB hd / 170 MB sd), with low-resolution
  bitmaps of every 4th file as an instant fallback. Holding all ~900 decoded 1080p frames would take about 7 GB.

## What is limited by the footage

- The source is **720p at 24 fps**. The 1080p frames are an AI upscale: edges and text are crisper, but very fine
  texture (floor grain, foliage far away) can look slightly painted. It cannot add detail the render never had.
- The 60 fps frames are **interpolated**. On fast lateral motion through the folding glass doors (≈ 4.5–5.5 s) and
  the balcony door frames (≈ 11–12 s), thin vertical mullions can show slight warping or ghosting. This is normal for
  motion-compensated interpolation.
- The look-around is a **2D pan** of a fixed camera path. You cannot actually turn your head or walk somewhere else.
- There are no bedrooms or bathrooms in the video, so those rooms are only in the (sample) specifications.
- The camera path and speed are baked into the video. Scrubbing changes *when* you are on the path, never the path itself.

## Structure

```
raw/tour.mp4                 main source (raw/clip1-3.mp4: older fallback clips, not used)
public/frames/tour/{hd,sd}   generated frames + public/frames/manifest.json
public/stills/               gallery / card stills (from the same pipeline)
scripts/build-frames.mjs     extract → (Real-ESRGAN) → interpolate → encode
scripts/e2e.mjs              Playwright end-to-end + screenshots + perf report
scripts/perf.mjs             frame-pacing probe
src/content/site.ts          ALL copy (EN/AR), chapters, sample specs, contact placeholders
src/data/config.ts           camera feel, hotspot position, memory budgets
src/lib/engine.ts            canvas player + state machine
src/lib/sequences.ts         frame store (streaming, decode window, LRU)
src/lib/scroll.ts            Lenis + tour scroll-lock
src/lib/leads.ts             form backend hook (set VITE_LEADS_ENDPOINT)
src/components/Hero.tsx      loader, landing, chapter corner, strip, play button, balcony panel
src/components/sections/*    landing-page sections (lazy-loaded)
```
