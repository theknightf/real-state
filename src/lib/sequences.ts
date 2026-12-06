import type { Role } from '../data/config'

export interface ClipInfo {
  frames: number
  width: number
  height: number
  duration: number
}
export interface Manifest {
  fps: number
  clips: Record<Role, ClipInfo>
}

export type FrameSet = 'hd' | 'sd'

/** hd (1920px) on large screens, sd (960px) on phones / small windows. */
export function pickSet(): FrameSet {
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const px = window.innerWidth * Math.min(window.devicePixelRatio, 2)
  return coarse || px < 1400 ? 'sd' : 'hd'
}

export const frameUrl = (role: Role, set: FrameSet, i: number) =>
  `${import.meta.env.BASE_URL}frames/${role}/${set}/${String(i + 1).padStart(4, '0')}.webp`

/**
 * Preloads and decodes every frame. Images stay compressed in memory (an
 * ImageBitmap per 1080p frame would need ~8 MB each); the browser decodes on draw.
 */
export async function loadSequences(manifest: Manifest, set: FrameSet, onProgress: (p: number) => void) {
  const roles: Role[] = ['aerial', 'interior', 'balcony']
  const jobs: { role: Role; i: number }[] = []
  for (const role of roles) for (let i = 0; i < manifest.clips[role].frames; i++) jobs.push({ role, i })
  const out = Object.fromEntries(roles.map((r) => [r, new Array<HTMLImageElement>(manifest.clips[r].frames)])) as Record<Role, HTMLImageElement[]>
  let done = 0
  let next = 0
  const worker = async () => {
    while (next < jobs.length) {
      const { role, i } = jobs[next++]
      const img = new Image()
      img.src = frameUrl(role, set, i)
      try {
        await img.decode()
      } catch {
        // keep the element; a missing frame just repeats the previous one when drawn
      }
      out[role][i] = img
      onProgress((++done / jobs.length) * 100)
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker))
  return out
}
