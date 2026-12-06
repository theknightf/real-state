import gsap from 'gsap'
import { config, type Role } from '../data/config'
import { useStore } from '../store'
import type { Manifest } from './sequences'

/**
 * Canvas frame-sequence player + the cinematic state machine.
 * Two layers (a = current, b = incoming) let any clip crossfade into any other.
 * Fractional frames are drawn as a blend of the two neighbouring frames, which
 * keeps slow scrubbing smooth even though the footage is 24 fps.
 */
interface Layer {
  role: Role
  frame: number
  zoom: number
}

const st = {
  a: { role: 'aerial', frame: 0, zoom: 1 } as Layer,
  b: null as Layer | null,
  mix: 0,
  flash: 0, // warm white dip during cuts
  scrubTarget: 0,
  time: 0,
}

let canvas: HTMLCanvasElement | null = null
let ctx: CanvasRenderingContext2D | null = null
let seqs: Record<Role, HTMLImageElement[]> | null = null
let manifest: Manifest | null = null
let hotspotEl: HTMLElement | null = null
let raf = 0
let last = 0
let tl: gsap.core.Timeline | gsap.core.Tween | null = null

const frames = (r: Role) => manifest!.clips[r].frames
const lastFrame = (r: Role) => frames(r) - 1
const clipSeconds = (r: Role) => frames(r) / manifest!.fps
const setStore = useStore.getState().set
const mode = () => useStore.getState().mode

/** object-fit: cover transform for the source frame size, plus a zoom about the centre. */
function cover(zoom: number) {
  const { width: iw, height: ih } = manifest!.clips.aerial
  const cw = canvas!.width
  const ch = canvas!.height
  const s = Math.max(cw / iw, ch / ih) * zoom
  return { s, x: (cw - iw * s) / 2, y: (ch - ih * s) / 2, iw, ih }
}

function drawLayer(l: Layer, alpha: number) {
  if (!seqs || alpha <= 0) return
  const list = seqs[l.role]
  const f = Math.max(0, Math.min(list.length - 1, l.frame))
  const i0 = Math.floor(f)
  const i1 = Math.min(list.length - 1, i0 + 1)
  const frac = f - i0
  const c = cover(l.zoom)
  const draw = (img: HTMLImageElement, a: number) => {
    if (!img?.complete || !img.naturalWidth) return
    ctx!.globalAlpha = a
    ctx!.drawImage(img, c.x, c.y, c.iw * c.s, c.ih * c.s)
  }
  draw(list[i0], alpha)
  if (frac > 0.02 && i1 !== i0) draw(list[i1], alpha * frac)
  ctx!.globalAlpha = 1
}

function resize() {
  if (!canvas) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(window.innerWidth * dpr)
  canvas.height = Math.round(window.innerHeight * dpr)
}

function tick(now: number) {
  const dt = Math.min(0.05, (now - (last || now)) / 1000)
  last = now
  st.time += dt
  const m = mode()

  if (m === 'landing') {
    // slow "breathing" push-in on the aerial hold frame
    st.a.zoom = 1.02 + 0.025 * (0.5 - 0.5 * Math.cos((st.time * Math.PI * 2) / 22))
  }
  if (m === 'interior' && st.a.role === 'interior') {
    const k = 1 - Math.exp(-config.scrub.smoothing * dt)
    st.a.frame += (st.scrubTarget - st.a.frame) * k
    if (Math.abs(st.scrubTarget - st.a.frame) < 0.002) st.a.frame = st.scrubTarget
    const p = st.a.frame / lastFrame('interior')
    let step = 0
    config.steps.forEach((s, i) => {
      if (p >= s.at - 0.04) step = i
    })
    const atEnd = p > 0.95
    const s = useStore.getState()
    if (s.step !== step || s.atEnd !== atEnd) setStore({ step, atEnd })
  }

  if (ctx && canvas) {
    ctx.fillStyle = '#0d0b09'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    drawLayer(st.a, 1)
    if (st.b) drawLayer(st.b, st.mix)
    if (st.flash > 0) {
      ctx.fillStyle = `rgba(255,243,226,${st.flash})`
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
  }
  positionHotspot()
  raf = requestAnimationFrame(tick)
}

function positionHotspot() {
  if (!hotspotEl || !canvas || !manifest) return
  const c = cover(st.a.zoom)
  const dpr = canvas.width / window.innerWidth
  const pos = hotspot
  const x = (c.x + pos.x * c.iw * c.s) / dpr
  const y = (c.y + pos.y * c.ih * c.s) / dpr
  hotspotEl.style.transform = `translate3d(${x}px, ${y}px, 0)`
}

/* ---------------- public API ---------------- */

let hotspot = hotspotPosition()
export const setHotspot = (p: { x: number; y: number }) => {
  hotspot = p
}

export function hotspotPosition() {
  try {
    const saved = localStorage.getItem('olea.hotspot')
    if (saved && new URLSearchParams(location.search).has('debug')) return JSON.parse(saved) as { x: number; y: number }
  } catch {
    /* ignore */
  }
  return config.hotspot
}

/** Screen px → normalised video coordinates on the landing frame (debug placement). */
export function screenToVideo(px: number, py: number) {
  const c = cover(st.a.zoom)
  const dpr = canvas!.width / window.innerWidth
  return { x: (px * dpr - c.x) / (c.iw * c.s), y: (py * dpr - c.y) / (c.ih * c.s) }
}

export function mount(el: HTMLCanvasElement, m: Manifest, s: Record<Role, HTMLImageElement[]>) {
  canvas = el
  ctx = el.getContext('2d', { alpha: false })
  manifest = m
  seqs = s
  resize()
  window.addEventListener('resize', resize)
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(tick)
  return () => {
    cancelAnimationFrame(raf)
    window.removeEventListener('resize', resize)
  }
}

export const setHotspotElement = (el: HTMLElement | null) => {
  hotspotEl = el
}

/** Crossfade layer a → a new layer, then promote it. */
function crossfade(t: gsap.core.Timeline, to: Layer, position?: gsap.Position) {
  t.call(
    () => {
      st.b = to
      st.mix = 0
    },
    undefined,
    position,
  )
  t.to(st, { mix: 1, duration: config.crossfade, ease: 'power2.inOut' }, '<')
  t.to(st, { flash: 0.28, duration: config.crossfade / 2, ease: 'power1.in', yoyo: true, repeat: 1 }, '<')
  t.call(() => {
    st.a = st.b!
    st.b = null
    st.mix = 0
  })
}

export function enterPenthouse() {
  if (mode() !== 'landing') return
  tl?.kill()
  setStore({ mode: 'descending' })
  const t = gsap.timeline()
  t.to(st.a, { zoom: 1, duration: 0.8, ease: 'power2.out' })
  t.to(st.a, { frame: lastFrame('aerial'), duration: clipSeconds('aerial'), ease: 'power1.in' }, 0)
  // push in a little as we "go through the door" while the interior fades up
  t.to(st.a, { zoom: 1.08, duration: config.crossfade, ease: 'power1.in' }, `>-${config.crossfade * 0.6}`)
  crossfade(t, { role: 'interior', frame: 0, zoom: 1 }, '<')
  t.call(() => {
    st.scrubTarget = 0
    setStore({ mode: 'interior', step: 0, atEnd: false })
  })
  tl = t
}

export function scrubBy(frames: number) {
  if (mode() !== 'interior') return
  st.scrubTarget = Math.max(0, Math.min(lastFrame('interior'), st.scrubTarget + frames))
}
export function scrubTo(fraction: number) {
  if (mode() !== 'interior') return
  st.scrubTarget = Math.max(0, Math.min(1, fraction)) * lastFrame('interior')
}
export const interiorFrames = () => (manifest ? frames('interior') : 1)
export const interiorProgress = () => (manifest && st.a.role === 'interior' ? st.a.frame / lastFrame('interior') : 0)

export function goToBalcony() {
  if (mode() !== 'interior') return
  tl?.kill()
  setStore({ mode: 'toBalcony' })
  const t = gsap.timeline()
  const remaining = lastFrame('interior') - st.a.frame
  t.to(st.a, { frame: lastFrame('interior'), duration: Math.min(2.2, 0.3 + remaining / 40), ease: 'power2.inOut' })
  const balcony: Layer = { role: 'balcony', frame: 0, zoom: 1 }
  crossfade(t, balcony)
  // tween the incoming layer object itself (st.a still points at the interior here)
  t.to(balcony, { frame: lastFrame('balcony'), duration: clipSeconds('balcony'), ease: 'power1.out' }, `<-${config.crossfade * 0.2}`)
  t.call(() => setStore({ mode: 'balcony' }))
  tl = t
}

export function backInside() {
  if (mode() !== 'balcony') return
  tl?.kill()
  setStore({ mode: 'toBalcony' })
  const t = gsap.timeline()
  const end = lastFrame('interior')
  crossfade(t, { role: 'interior', frame: end, zoom: 1 })
  t.call(() => {
    st.scrubTarget = end
    setStore({ mode: 'interior', atEnd: true })
  })
  tl = t
}

export function backToCompound() {
  const m = mode()
  if (m !== 'balcony' && m !== 'interior') return
  tl?.kill()
  setStore({ mode: 'leaving' })
  const t = gsap.timeline()
  const aerial: Layer = { role: 'aerial', frame: lastFrame('aerial'), zoom: 1.04 }
  crossfade(t, aerial)
  // fly back out: the descent played in reverse
  t.to(aerial, { frame: 0, zoom: 1.02, duration: clipSeconds('aerial') * 0.75, ease: 'power2.inOut' })
  t.call(() => {
    st.time = 0
    setStore({ mode: 'landing', step: 0, atEnd: false })
  })
  tl = t
}

export function start() {
  st.a = { role: 'aerial', frame: 0, zoom: 1.02 }
  st.time = 0
  setStore({ mode: 'landing' })
}

/** Test/debug hook. */
export const debugState = st
