// Writes public/frames/manifest.json from what is on disk + ffprobe (use after per-clip --only runs).
import { execFileSync } from 'node:child_process'
import { readdirSync, writeFileSync, statSync } from 'node:fs'
import ffprobe from '@ffprobe-installer/ffprobe'

const CLIPS = { aerial: 'raw/clip2.mp4', interior: 'raw/clip3.mp4', balcony: 'raw/clip1.mp4' }
const manifest = { fps: 60, clips: {} }
for (const [role, file] of Object.entries(CLIPS)) {
  const p = JSON.parse(execFileSync(ffprobe.path, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate:format=duration', '-of', 'json', file]).toString())
  const [n, d] = p.streams[0].r_frame_rate.split('/').map(Number)
  const info = { width: p.streams[0].width, height: p.streams[0].height, duration: Number(p.format.duration), srcFps: n / d }
  for (const set of ['hd', 'sd']) {
    const dir = `public/frames/${role}/${set}`
    const fs = readdirSync(dir).filter((f) => f.endsWith('.webp'))
    info.frames = fs.length
    info[`${set}Bytes`] = fs.reduce((s, f) => s + statSync(`${dir}/${f}`).size, 0)
  }
  manifest.clips[role] = info
}
writeFileSync('public/frames/manifest.json', JSON.stringify(manifest, null, 2))
console.log(JSON.stringify(manifest, null, 1))
