import { config, type Role } from '../data/config'

export interface ClipInfo {
  frames: number
  width: number
  height: number
  duration: number
}
export interface SetInfo {
  ext: 'avif' | 'webp'
  stride: number // 1 = every 60 fps frame, 2 = every 2nd (30 fps)
  frames: number
  width: number
  bytes: number
}
export interface Manifest {
  fps: number
  source?: { width: number; height: number; fps: number; frames: number; upscaled: boolean }
  clips: Record<Role, ClipInfo>
  sets: Record<FrameSet, SetInfo>
}

export type FrameSet = 'hd' | 'sd'

/** Does this browser decode AVIF via createImageBitmap? (tiny 1x1 probe) */
async function avifOK() {
  const AVIF =
    'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A='
  try {
    const b = await (await fetch(AVIF)).blob()
    const bmp = await createImageBitmap(b)
    bmp.close()
    return true
  } catch {
    return false
  }
}

/** hd (1920 px AVIF, 60 fps) on large screens; sd (960 px WebP, 30 fps) on phones, small windows or without AVIF. */
export async function pickSet(): Promise<FrameSet> {
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const px = window.innerWidth * Math.min(window.devicePixelRatio, 2)
  if (coarse || px < 900 || new URLSearchParams(location.search).get('set') === 'sd') return 'sd'
  return (await avifOK()) ? 'hd' : 'sd'
}

/** URL of the n-th FILE of a set (n counts files, not 60 fps frames). */
export const fileUrl = (role: Role, set: FrameSet, n: number, ext: string) =>
  `${import.meta.env.BASE_URL}frames/${role}/${set}/${String(n + 1).padStart(4, '0')}.${ext}`
/** Thumbnail for a 60 fps frame index (always from the light sd set). */
export const frameUrl = (role: Role, _set: FrameSet, frame60: number) => fileUrl(role, 'sd', Math.round(frame60 / 2), 'webp')

/**
 * Frame store (one role: the tour video).
 *  - Files stream in playback order; the loading screen waits only for the opening part
 *    (aerial → entrance), the rest keeps loading in the background (stats.loaded).
 *  - Each file is kept as a compressed Blob; a low-res ImageBitmap of every Nth file is the instant fallback.
 *  - Full-res ImageBitmaps are decoded off-thread in a sliding window around the playhead and evicted LRU
 *    against a memory budget (a 1080p bitmap is ~8 MB; ~900 of them would be 7 GB).
 *  All public methods take FILE indices; the engine converts with `stride`.
 */
export class FrameStore {
  readonly blobs: Blob[]
  readonly low: (ImageBitmap | undefined)[]
  readonly stride: number
  readonly files: number
  readonly ext: string
  private full = new Map<number, { bmp: ImageBitmap; used: number }>()
  private pending = new Set<number>()
  private inflight = 0
  private clock = 0
  private bytes = 0
  private readonly maxBytes: number
  private readonly bytesPerFrame: number
  stats = { decoded: 0, evicted: 0, misses: 0, draws: 0, loaded: 0 }

  constructor(
    manifest: Manifest,
    readonly set: FrameSet,
  ) {
    const s = manifest.sets[set]
    this.stride = s.stride
    this.files = s.frames
    this.ext = s.ext
    this.blobs = new Array<Blob>(this.files)
    this.low = new Array<ImageBitmap | undefined>(this.files)
    const c = manifest.clips.tour
    this.bytesPerFrame = s.width * Math.round((s.width * c.height) / c.width) * 4
    this.maxBytes = config.decodeBudgetMB[set] * 1024 * 1024
  }

  get maxFull() {
    return Math.floor(this.maxBytes / this.bytesPerFrame)
  }

  /**
   * Download in playback order. Resolves when files [0, critical) are in (progress 0..100 covers that part);
   * the remainder continues in the background.
   */
  load(critical: number, onProgress: (p: number) => void) {
    const crit = Math.min(this.files, critical)
    let next = 0
    let doneCrit = 0
    let resolve!: () => void
    const ready = new Promise<void>((r) => (resolve = r))
    const one = async (i: number) => {
      try {
        const blob = await (await fetch(fileUrl('tour', this.set, i, this.ext))).blob()
        this.blobs[i] = blob
        if (i % config.lowResEvery === 0 || i === this.files - 1) {
          this.low[i] = await createImageBitmap(blob, { resizeWidth: config.lowResWidth, resizeQuality: 'medium' })
        }
      } catch {
        /* a missing file falls back to a neighbour when drawn */
      }
      this.stats.loaded++
      if (i < crit) {
        onProgress((++doneCrit / crit) * 100)
        if (doneCrit === crit) resolve()
      }
    }
    const worker = async () => {
      while (next < this.files) await one(next++)
    }
    void Promise.all(Array.from({ length: 6 }, worker))
    if (crit === 0) resolve()
    return ready
  }

  /** Best bitmap for file i: exact → nearest decoded within 6 → nearest low-res. */
  best(i: number): ImageBitmap | undefined {
    this.stats.draws++
    const e = this.full.get(i)
    if (e) {
      e.used = ++this.clock
      return e.bmp
    }
    this.stats.misses++
    for (let d = 1; d <= 24; d++) {
      const n = this.full.get(i - d) ?? this.full.get(i + d)
      if (n) {
        n.used = ++this.clock
        return n.bmp
      }
    }
    for (let d = 0; d < 40; d++) {
      const a = this.low[i - d] ?? this.low[i + d]
      if (a) return a
    }
    return undefined
  }

  private decode(i: number) {
    const blob = this.blobs[i]
    if (!blob || this.full.has(i) || this.pending.has(i)) return
    this.pending.add(i)
    this.inflight++
    createImageBitmap(blob)
      .then((bmp) => {
        this.full.set(i, { bmp, used: ++this.clock })
        this.bytes += this.bytesPerFrame
        this.stats.decoded++
        this.evict()
      })
      .catch(() => {})
      .finally(() => {
        this.pending.delete(i)
        this.inflight--
      })
  }

  /** Keep files around `center` decoded, biased in the direction of travel. */
  prefetch(center: number, dir: number, speedFilesPerSec: number) {
    const ahead = Math.min(Math.floor(this.maxFull * 0.6), Math.round(8 + speedFilesPerSec * 0.25))
    const behind = 5
    const c = Math.round(center)
    const sg = dir >= 0 ? 1 : -1
    for (let off = 0; off <= ahead; off++) {
      for (const o of off === 0 ? [0] : [off * sg, off <= behind ? -off * sg : NaN]) {
        if (Number.isNaN(o)) continue
        const i = c + o
        if (i < 0 || i >= this.files) continue
        const e = this.full.get(i)
        if (e) {
          e.used = ++this.clock
          continue
        }
        if (this.inflight < 4) this.decode(i)
      }
    }
  }

  private evict() {
    while (this.bytes > this.maxBytes && this.full.size > 0) {
      let oldest = -1
      let t = Infinity
      for (const [k, v] of this.full) {
        if (v.used < t) {
          t = v.used
          oldest = k
        }
      }
      if (oldest < 0) break
      this.full.get(oldest)!.bmp.close()
      this.full.delete(oldest)
      this.bytes -= this.bytesPerFrame
      this.stats.evicted++
    }
  }

  /** Decode n files from `from` now and resolve when ready. */
  async warm(from: number, n = 12) {
    const ids = Array.from({ length: n }, (_, o) => Math.round(from) + o).filter((i) => i >= 0 && i < this.files && this.blobs[i] && !this.full.has(i))
    await Promise.all(
      ids.map(async (i) => {
        const bmp = await createImageBitmap(this.blobs[i])
        if (this.full.has(i)) return bmp.close()
        this.full.set(i, { bmp, used: ++this.clock })
        this.bytes += this.bytesPerFrame
        this.evict()
      }),
    )
  }
}
