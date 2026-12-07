// Source clips in raw/ → interpolated 60 fps frame sequences in public/frames/.
//   node scripts/extract-frames.mjs [--skip-interp] [--only=interior]
//
// Pipeline per clip (always from the ORIGINAL mp4, never from already-compressed frames):
//   1. ffprobe: native resolution + fps (the highest available is used, nothing is downscaled before encoding)
//   2. ffmpeg minterpolate (motion-compensated, bidirectional, overlapped-block MC) → 60 fps, lossless PNG
//   3. sharp: PNG → WebP.  hd = 1920 px (q HD_Q), sd = 960 px (q SD_Q) for phones.
// The footage is 1080p, so there is nothing to gain from upscaling; frames are kept at native size.
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync, writeFileSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import ffmpeg from 'ffmpeg-static'
import ffprobe from '@ffprobe-installer/ffprobe'
import sharp from 'sharp'

const CLIPS = {
  aerial: 'raw/clip2.mp4', // drone descending toward the penthouse
  interior: 'raw/clip3.mp4', // walking through the penthouse living room
  balcony: 'raw/clip1.mp4', // camera revealing the compound panorama
}
const TARGET_FPS = 60
const SETS = { hd: { width: 1920, q: Number(process.env.HD_Q ?? 84) }, sd: { width: 960, q: Number(process.env.SD_Q ?? 82) } }
const skipInterp = process.argv.includes('--skip-interp')
const reencode = process.argv.includes('--reencode') // reuse PNGs from a previous run, only redo the WebP step
const only = process.argv.find((a) => a.startsWith('--only='))?.split('=')[1]

const scratch = join(tmpdir(), 'olea-png')
const manifest = { fps: TARGET_FPS, clips: {} }

for (const [role, file] of Object.entries(CLIPS)) {
  if (only && only !== role) continue
  const probe = JSON.parse(
    execFileSync(ffprobe.path, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate,nb_frames,codec_name,bit_rate:format=duration', '-of', 'json', file]).toString(),
  )
  const s = probe.streams[0]
  const [n, d] = s.r_frame_rate.split('/').map(Number)
  const srcFps = n / d
  console.log(`${role}: ${s.codec_name} ${s.width}x${s.height} @ ${srcFps.toFixed(3)} fps, ${s.nb_frames} frames, ${(s.bit_rate / 1e6).toFixed(1)} Mbps`)

  const png = join(scratch, role)
  if (!reencode) {
    rmSync(png, { recursive: true, force: true })
    mkdirSync(png, { recursive: true })
  }
  const vf = skipInterp
    ? `fps=${TARGET_FPS}`
    : `minterpolate=fps=${TARGET_FPS}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:me=epzs:vsbmc=1:mb_size=16:search_param=32`
  const t0 = Date.now()
  if (!reencode) {
    const r = spawnSync(ffmpeg, ['-v', 'error', '-i', file, '-vf', vf, '-pix_fmt', 'rgb24', join(png, '%04d.png')], { stdio: 'inherit' })
    if (r.status !== 0) throw new Error('ffmpeg failed')
  }
  const files = readdirSync(png).filter((f) => f.endsWith('.png')).sort()
  console.log(`  interpolated ${srcFps.toFixed(0)}→${TARGET_FPS} fps: ${files.length} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s`)

  for (const [set, { width, q }] of Object.entries(SETS)) {
    const dir = `public/frames/${role}/${set}`
    rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })
    let bytes = 0
    let i = 0
    const queue = [...files]
    await Promise.all(
      Array.from({ length: 6 }, async () => {
        for (let f; (f = queue.shift()); ) {
          const out = `${dir}/${f.replace('.png', '.webp')}`
          let img = sharp(join(png, f))
          if (width < s.width) img = img.resize({ width, kernel: 'lanczos3' })
          await img.webp({ quality: q, effort: 5, smartSubsample: false }).toFile(out)
          bytes += statSync(out).size
          i++
        }
      }),
    )
    console.log(`  ${set}: ${i} frames, ${(bytes / 1e6).toFixed(1)} MB (avg ${(bytes / i / 1024).toFixed(0)} KB)`)
    manifest.clips[role] = { ...(manifest.clips[role] ?? {}), frames: i, width: s.width, height: s.height, duration: Number(probe.format.duration), srcFps, [`${set}Bytes`]: bytes }
  }
}
if (!only) {
  writeFileSync('public/frames/manifest.json', JSON.stringify(manifest, null, 2))
  console.log('manifest written')
}
