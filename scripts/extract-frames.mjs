// Turns the source clips in raw/ into WebP frame sequences in public/frames/.
//   node scripts/extract-frames.mjs
// Two sets per clip: "hd" (1920 px wide, desktop) and "sd" (960 px wide, mobile + thumbnails).
// Writes public/frames/manifest.json with frame counts, fps and size for each clip.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import ffmpeg from 'ffmpeg-static'
import ffprobe from '@ffprobe-installer/ffprobe'

// role → source file (see README "Footage mapping")
const CLIPS = {
  aerial: 'raw/clip2.mp4', // drone descending toward the penthouse
  interior: 'raw/clip3.mp4', // walking through the penthouse living room
  balcony: 'raw/clip1.mp4', // camera revealing the compound panorama
}
const FPS = 24
const SETS = { hd: { width: 1920, q: 72 }, sd: { width: 960, q: 68 } }

const manifest = { fps: FPS, clips: {} }
for (const [role, file] of Object.entries(CLIPS)) {
  const probe = JSON.parse(
    execFileSync(ffprobe.path, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', file]).toString(),
  )
  const { width, height } = probe.streams[0]
  for (const [set, { width: w, q }] of Object.entries(SETS)) {
    const dir = `public/frames/${role}/${set}`
    rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })
    execFileSync(ffmpeg, [
      '-v', 'error', '-i', file,
      '-vf', `fps=${FPS},scale=${w}:-2:flags=lanczos`,
      '-c:v', 'libwebp', '-quality', String(q), '-compression_level', '4',
      `${dir}/%04d.webp`,
    ])
    const frames = readdirSync(dir).filter((f) => f.endsWith('.webp')).length
    manifest.clips[role] = { ...(manifest.clips[role] ?? {}), frames, width, height, duration: Number(probe.format.duration) }
    console.log(`${role}/${set}: ${frames} frames`)
  }
}
writeFileSync('public/frames/manifest.json', JSON.stringify(manifest, null, 2))
console.log('manifest written')
