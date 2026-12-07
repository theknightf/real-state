// Gallery / card stills from the interpolated PNG sequences (run after extract-frames).
//   node scripts/make-stills.mjs
import { mkdirSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'

const scratch = join(tmpdir(), 'olea-png')
const PICKS = {
  'interior-0': ['interior', 0.0],
  'interior-1': ['interior', 0.3],
  'interior-2': ['interior', 0.62],
  'interior-3': ['interior', 0.94],
  'aerial-0': ['aerial', 0.0],
  'aerial-1': ['aerial', 1.0],
  'balcony-0': ['balcony', 0.35],
  'balcony-1': ['balcony', 0.7],
  'balcony-2': ['balcony', 1.0],
}
mkdirSync('public/stills', { recursive: true })
for (const [name, [role, at]] of Object.entries(PICKS)) {
  const files = readdirSync(join(scratch, role)).filter((f) => f.endsWith('.png')).sort()
  const src = join(scratch, role, files[Math.round(at * (files.length - 1))])
  await sharp(src).resize({ width: 1920 }).webp({ quality: 88, effort: 5 }).toFile(`public/stills/${name}-lg.webp`)
  await sharp(src).resize({ width: 800 }).webp({ quality: 80, effort: 5 }).toFile(`public/stills/${name}-sm.webp`)
  console.log(name, '<-', src.split(/[\/]/).pop())
}
