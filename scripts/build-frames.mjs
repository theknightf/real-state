// raw/tour.mp4 (1280x720 @ 24 fps) → 60 fps WebP sequences in public/frames/tour/{hd,sd}.
//
//   1. ffmpeg: every native frame → lossless PNG                       (WORK/src)
//   2. Real-ESRGAN realesr-animevideov3 x2 (1280x720 → 2560x1440)      (WORK/up)   — run separately, see README
//   3. ffmpeg minterpolate (motion-compensated) 24 → 60 fps, 4 chunks in parallel  (WORK/i60)
//   4. sharp: hd = 1920 px WebP q90, sd = 960 px WebP q85
//
//   node scripts/build-frames.mjs [--step=extract|interp|encode] [--src=up|src]
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import ffmpeg from 'ffmpeg-static'
import ffprobe from '@ffprobe-installer/ffprobe'
import sharp from 'sharp'

const SRC = 'raw/tour.mp4'
const WORK = process.env.OLEA_WORK ?? join(tmpdir(), 'olea2')
const FPS = 60
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d
const step = arg('step', 'all')
const only = arg('set', '') // encode just one set (hd|sd)
const from = arg('src', 'up') // 'up' = ESRGAN output, 'src' = native frames (no upscale)
// hd: desktop, AVIF (≈ half the bytes of WebP q90 at the same look), every 60 fps frame
// sd: phones / small screens / no-AVIF fallback, WebP, every 2nd frame (30 fps; the player blends between them)
const SETS = {
  hd: { width: 1920, stride: 1, ext: 'avif', enc: (x) => x.avif({ quality: 62, effort: 4, chromaSubsampling: '4:2:0' }) },
  sd: { width: 960, stride: 2, ext: 'webp', enc: (x) => x.webp({ quality: 85, effort: 5 }) },
}

const probe = JSON.parse(execFileSync(ffprobe.path, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate,nb_frames:format=duration', '-of', 'json', SRC]).toString())
const s = probe.streams[0]
const [n, d] = s.r_frame_rate.split('/').map(Number)
const srcFps = n / d
console.log(`source: ${s.width}x${s.height} @ ${srcFps} fps, ${s.nb_frames} frames, ${Number(probe.format.duration).toFixed(2)} s`)

const run = (args) =>
  new Promise((res, rej) => {
    const p = spawn(ffmpeg, args, { stdio: 'inherit' })
    p.on('exit', (c) => (c === 0 ? res() : rej(new Error('ffmpeg ' + c))))
  })
// warm grade, baked in: ≈ CSS contrast(1.06) saturate(1.05) sepia(0.07) brightness(1.01)
const SEP = [[0.393, 0.769, 0.189], [0.349, 0.686, 0.168], [0.272, 0.534, 0.131]]
const A = 0.07
const RECOMB = SEP.map((row, r) => row.map((v, c) => (1 - A) * (r === c ? 1 : 0) + A * v))
const grade = (img) => img.recomb(RECOMB).modulate({ saturation: 1.05, brightness: 1.01 }).linear(1.06, -128 * 0.06)
const pngs = (dir) => readdirSync(dir).filter((f) => f.endsWith('.png')).sort()

if (step === 'all' || step === 'extract') {
  rmSync(join(WORK, 'src'), { recursive: true, force: true })
  mkdirSync(join(WORK, 'src'), { recursive: true })
  await run(['-v', 'error', '-i', SRC, '-map', '0:v:0', join(WORK, 'src', '%04d.png')])
  console.log('extracted', pngs(join(WORK, 'src')).length)
}

if (step === 'all' || step === 'interp') {
  const inDir = join(WORK, from)
  const files = pngs(inDir)
  const out = join(WORK, 'i60')
  rmSync(out, { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  // chunk boundaries on even source frames (2 source frames = 5 output frames at 24→60)
  const CH = 4
  const per = Math.ceil((files.length - 1) / CH / 2) * 2
  const chunks = []
  for (let a = 0; a < files.length - 1; a += per) chunks.push([a, Math.min(files.length - 1, a + per)])
  const t0 = Date.now()
  await Promise.all(
    chunks.map(async ([a, b], k) => {
      const dir = join(out, `c${k}`)
      mkdirSync(dir)
      await run([
        '-v', 'error', '-framerate', String(srcFps), '-start_number', String(a + 1), '-i', join(inDir, '%04d.png'),
        '-vf', `trim=end_frame=${b - a + 1},setpts=PTS-STARTPTS,scale=1920:-2:flags=lanczos,minterpolate=fps=${FPS}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:me=epzs:vsbmc=1:mb_size=16:search_param=32:scd=none`,
        '-pix_fmt', 'rgb24', join(dir, '%05d.png'),
      ])
    }),
  )
  // stitch: each chunk contributes (b-a)*2.5 frames; the last one keeps its final frame too
  let idx = 0
  chunks.forEach(([a, b], k) => {
    const dir = join(out, `c${k}`)
    const fs = pngs(dir)
    const keep = k === chunks.length - 1 ? Math.min(fs.length, Math.round(((b - a) * FPS) / srcFps) + 1) : Math.round(((b - a) * FPS) / srcFps)
    for (const f of fs.slice(0, keep)) renameSync(join(dir, f), join(out, `${String(++idx).padStart(4, '0')}.png`))
    rmSync(dir, { recursive: true, force: true })
  })
  console.log(`interpolated ${files.length} → ${idx} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s`)
}

if (step === 'all' || step === 'encode') {
  const inDir = join(WORK, 'i60')
  const files = pngs(inDir)
  let manifest = { fps: FPS, source: { file: SRC, width: s.width, height: s.height, fps: srcFps, frames: Number(s.nb_frames), upscaled: from === 'up' }, clips: {} }
  try {
    const prev = JSON.parse((await import('node:fs')).readFileSync('public/frames/manifest.json', 'utf8'))
    if (only) manifest = { ...prev, ...manifest, sets: prev.sets ?? {} }
  } catch {}
  const meta = await sharp(join(inDir, files[0])).metadata()
  for (const [set, { width, stride, ext, enc }] of Object.entries(SETS)) {
    if (only && only !== set) continue
    const dir = `public/frames/tour/${set}`
    rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })
    let bytes = 0
    const queue = files.filter((_, i) => i % stride === 0).map((f, i) => [f, i])
    const n = queue.length
    await Promise.all(
      Array.from({ length: 8 }, async () => {
        for (let job; (job = queue.shift()); ) {
          const o = `${dir}/${String(job[1] + 1).padStart(4, '0')}.${ext}`
          await enc(grade(sharp(join(inDir, job[0])).resize({ width, kernel: 'lanczos3' }))).toFile(o)
          bytes += statSync(o).size
        }
      }),
    )
    console.log(`${set}: ${n} frames (${ext}, stride ${stride}), ${(bytes / 1e6).toFixed(1)} MB, avg ${(bytes / n / 1024).toFixed(0)} KB`)
    manifest.clips.tour = { ...(manifest.clips.tour ?? {}), frames: files.length, width: 1920, height: Math.round((1920 * meta.height) / meta.width), duration: files.length / FPS }
    manifest.sets = { ...(manifest.sets ?? {}), [set]: { ext, stride, frames: n, width, bytes } }
  }
  writeFileSync('public/frames/manifest.json', JSON.stringify(manifest, null, 2))
  // stills for the page (cards / gallery), at source time t
  mkdirSync('public/stills', { recursive: true })
  const STILLS = { aerial: 0.4, tower: 3.6, entrance: 5.0, living: 6.2, kitchen: 7.8, dining: 9.4, doors: 11.2, balcony: 13.8 }
  for (const [name, t] of Object.entries(STILLS)) {
    const f = join(inDir, files[Math.min(files.length - 1, Math.round(t * FPS))])
    await grade(sharp(f).resize({ width: 1920 })).webp({ quality: 90 }).toFile(`public/stills/${name}-lg.webp`)
    await grade(sharp(f).resize({ width: 800 })).webp({ quality: 82 }).toFile(`public/stills/${name}-sm.webp`)
  }
  console.log('manifest + stills written')
}
