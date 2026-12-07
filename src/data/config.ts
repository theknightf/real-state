/**
 * Engine tunables (feel of the camera, colour grade, hotspot position).
 * Copy, numbers and contact details are in src/content/site.ts.
 * Frame counts / fps / size come from public/frames/manifest.json (written by
 * scripts/extract-frames.mjs), so re-exporting footage needs no code change.
 */
export type Role = 'tour'

export const config = {
  /**
   * Where the "Penthouse" button sits on the landing frame, in normalised
   * coordinates of the ORIGINAL video frame (0,0 = top-left, 1,1 = bottom-right).
   * Open the site with ?debug to drag it into place; the new value is shown on
   * screen, saved in localStorage, and can be pasted here.
   */
  hotspot: { x: 0.8, y: 0.3 },

  /** Scrub feel. Frame units are 60 fps frames (the interpolated sequence). */
  scrub: {
    wheelFramesPerPixel: 0.16, // wheel / trackpad delta → frames
    dragFramesPerPixel: 0.6, // vertical drag → frames (drag up = forward)
    arrowStep: 0.04, // fraction of the clip per key press
    smoothTime: 0.26, // seconds; critically-damped follow (lower = snappier)
    balconyDamping: 0.35, // input multiplier once the balcony view is reached (motion slows and holds)
    autoSpeed: 0.55, // auto-tour speed, × real time
    glideSecondsPerSourceSecond: 0.55, // chapter clicks: eased glide duration per second of footage crossed
    coastFriction: 3.4, // 1/s; how quickly drag momentum dies after release
    maxSpeed: 220, // frames per second the camera is allowed to travel
  },

  /** Look-around parallax. Frames are drawn `overscan` larger than the viewport. */
  look: {
    overscan: 1.07,
    maxShift: 0.03, // fraction of viewport width/height the image may shift
    follow: 0.07, // seconds-ish smoothing, higher = lazier
    tiltDegrees: 18,
  },

  /* The warm colour grade is baked into the frames by scripts/build-frames.mjs (a CSS filter on a
     full-screen canvas costs a GPU pass every frame). */
  crossfade: 0.9, // seconds

  /** Memory budget for fully-decoded frames (MB). The rest stay as compressed blobs. */
  decodeBudgetMB: { hd: 300, sd: 150 },
  /** Low-res fallback bitmap for every Nth frame, used only while a full frame is still decoding. */
  lowResEvery: 4,
  lowResWidth: 400,
}
