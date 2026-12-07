import gsap from 'gsap'
import { config } from '../data/config'
import { site } from '../content/site'
import { useStore } from '../store'
import type { FrameStore, Manifest } from './sequences'

/**
 * Canvas player for the single tour video (aerial → descent → rooms → balcony).
 *  - The playhead (float frame, 60 fps units) follows a target through a critically-damped spring;
 *    wheel / drag / keys push the target, drag release keeps its velocity (momentum easing out).
 *  - Fractional frames are drawn as frame N + frame N+1 at fractional alpha: no stepping on slow scrubs.
 *  - Chapter clicks and the Penthouse entry are eased GSAP glides of the playhead (not jumps).
 *  - Auto-tour advances the target at a gentle speed; it slows at the balcony and stops at the end.
 *  - Look-around: frames drawn `overscan` larger, shifted by mouse / touch / device tilt.
 */
const st = {
  frame: 0,
  target: 0,
  vel: 0,
  coast: 0,
  dragging: false,
  zoom: 1,
  time: 0,
  autoSpeed: 0, // current auto speed, frames/s (eased)
  focus: 0.5, // horizontal focus point of the frame (0..1); follows the hotspot on the landing on narrow screens
  look: { x: 0, y: 0, tx: 0, ty: 0, touchX: 0, touchY: 0 },
}

let canvas: HTMLCanvasElement | null = null
let ctx: CanvasRenderingContext2D | null = null
let store: FrameStore | null = null
let manifest: Manifest | null = null
let hotspotEl: HTMLElement | null = null
let raf = 0
let last = 0
let visible = true
let glide: gsap.core.Tween | gsap.core.Timeline | null = null
let hotspot = hotspotPosition()
export const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

const setStore = useStore.getState().set
const S = () => useStore.getState()
const count = () => manifest!.clips.tour.frames
const lastFrame = () => count() - 1
/** source seconds → frame index (60 fps sequence) */
export const fAt = (sec: number) => (manifest ? Math.min(lastFrame(), Math.round(sec * manifest.fps)) : 0)
const chapters = site.tour.chapters
const balconyFrame = () => Math.min(fAt(site.tour.balconyPanelAt), lastFrame() - 6)

/* ---------------- perf probe ---------------- */
const perf = { dts: [] as number[], draw: [] as number[], longFrames: 0 }
export function getPerf() {
  const d = [...perf.dts].sort((a, b) => a - b)
  const w = [...perf.draw].sort((a, b) => a - b)
  const q = (arr: number[], p: number) => (arr.length ? arr[Math.min(arr.length - 1, Math.floor(arr.length * p))] : 0)
  const avg = d.reduce((s, v) => s + v, 0) / (d.length || 1)
  return {
    samples: d.length,
    fps: +(1000 / avg).toFixed(1),
    frameMsP50: +q(d, 0.5).toFixed(2),
    frameMsP95: +q(d, 0.95).toFixed(2),
    frameMsP99: +q(d, 0.99).toFixed(2),
    frameMsMax: +(d[d.length - 1] ?? 0).toFixed(2),
    over20ms: perf.longFrames,
    drawMsP50: +q(w, 0.5).toFixed(2),
    drawMsP95: +q(w, 0.95).toFixed(2),
    store: store ? { ...store.stats, maxFull: store.maxFull } : null,
  }
}
export function resetPerf() {
  perf.dts.length = 0
  perf.draw.length = 0
  perf.longFrames = 0
  if (store) store.stats = { ...store.stats, decoded: 0, evicted: 0, misses: 0, draws: 0 }
}

/* ---------------- geometry ---------------- */
function cover() {
  const { width: iw, height: ih } = manifest!.clips.tour
  const cw = canvas!.width
  const ch = canvas!.height
  const z = (reduced ? 1 : config.look.overscan) * st.zoom
  const s = Math.max(cw / iw, ch / ih) * z
  const sx = -st.look.x * config.look.maxShift * cw
  const sy = -st.look.y * config.look.maxShift * ch
  // horizontal focus: keep `focus` (fraction of the frame) at the screen centre, without uncovering edges
  // (the look-around shift is inside the clamp, so it can never uncover an edge)
  const w = iw * s
  const h = ih * s
  const x = Math.max(cw - w, Math.min(0, cw / 2 - st.focus * w + sx))
  const y = Math.max(ch - h, Math.min(0, (ch - h) / 2 + sy))
  return { s, x, y, iw, ih }
}

function draw() {
  // playhead is in 60 fps frames; the store may hold every 2nd frame (stride 2): blend in file space
  const k = store!.stride
  const nFiles = store!.files
  const f = Math.max(0, Math.min(nFiles - 1, Math.min(lastFrame(), st.frame) / k))
  const i0 = Math.floor(f)
  const i1 = Math.min(nFiles - 1, i0 + 1)
  const frac = f - i0
  const c = cover()
  const put = (i: number, a: number) => {
    const bmp = store!.best(i)
    if (!bmp) return
    ctx!.globalAlpha = a
    ctx!.drawImage(bmp, c.x, c.y, c.iw * c.s, c.ih * c.s)
  }
  put(i0, 1)
  if (frac > 0.015 && i1 !== i0) put(i1, frac)
  ctx!.globalAlpha = 1
}

function resize() {
  if (!canvas) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const cw = canvas.clientWidth || window.innerWidth
  const ch = canvas.clientHeight || window.innerHeight
  const k = Math.min(1, 2400 / (cw * dpr)) // 1080p footage gains nothing from a 4K backing store
  canvas.width = Math.round(cw * dpr * k)
  canvas.height = Math.round(ch * dpr * k)
}

/** Critically-damped spring (SmoothDamp). Returns [position, velocity]. */
function smoothDamp(cur: number, target: number, v: number, smoothTime: number, maxSpeed: number, dt: number): [number, number] {
  const omega = 2 / Math.max(0.0001, smoothTime)
  const x = omega * dt
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
  const maxChange = maxSpeed * smoothTime
  const change = Math.max(-maxChange, Math.min(maxChange, cur - target))
  const t = cur - change
  const temp = (v + omega * change) * dt
  let nv = (v - omega * temp) * exp
  let out = t + (change + temp) * exp
  if (target - cur > 0 === out > target) {
    out = target
    nv = 0
  }
  return [out, nv]
}

function chapterAt(frame: number) {
  let idx = 0
  chapters.forEach((c, i) => {
    if (frame >= fAt(c.at) - 2) idx = i
  })
  return idx
}

function tick(now: number) {
  raf = requestAnimationFrame(tick)
  const rawDt = (now - (last || now)) / 1000
  last = now
  const dt = Math.min(0.05, Math.max(0.001, rawDt))
  if (rawDt > 0 && rawDt < 0.5 && visible) {
    perf.dts.push(rawDt * 1000)
    if (perf.dts.length > 900) perf.dts.shift()
    if (rawDt > 0.02) perf.longFrames++
  }
  st.time += dt
  const s = S()
  const t0 = performance.now()

  // look-around smoothing
  const k = 1 - Math.exp(-dt / config.look.follow)
  st.look.x += (Math.max(-1, Math.min(1, st.look.tx + st.look.touchX)) - st.look.x) * k
  st.look.y += (Math.max(-1, Math.min(1, st.look.ty + st.look.touchY)) - st.look.y) * k
  if (!st.dragging) {
    const dcy = Math.exp(-0.5 * dt)
    st.look.touchX *= dcy
    st.look.touchY *= dcy
  }

  // on narrow (portrait) screens the landing frames the penthouse tower; the tour itself is centred
  const wantFocus = s.mode === 'landing' ? hotspot.x - 0.03 : 0.5
  st.focus += (wantFocus - st.focus) * (1 - Math.exp(-(s.mode === 'entering' ? 1.2 : 4) * dt))
  if (s.mode === 'landing') st.zoom = reduced ? 1 : 1 + 0.02 * (0.5 - 0.5 * Math.cos((st.time * Math.PI * 2) / 22))

  if (manifest && s.mode === 'tour' && !glide) {
    const max = lastFrame()
    const inBalcony = st.target >= balconyFrame()
    // auto-tour: ease toward the wanted speed (slower at the balcony), stop at the end
    const want = s.auto ? config.scrub.autoSpeed * manifest.fps * (inBalcony ? 0.4 : 1) : 0
    st.autoSpeed += (want - st.autoSpeed) * (1 - Math.exp(-2.5 * dt))
    if (Math.abs(st.autoSpeed) > 0.05) st.target = Math.min(max, st.target + st.autoSpeed * dt)
    if (s.auto && st.target >= max) setStore({ auto: false })
    // drag momentum
    if (!st.dragging && Math.abs(st.coast) > 0.5) {
      st.target = Math.max(0, Math.min(max, st.target + st.coast * dt))
      st.coast *= Math.exp(-config.scrub.coastFriction * (inBalcony ? 2 : 1) * dt)
      if (st.target <= 0 || st.target >= max) st.coast = 0
    }
    const [p, v] = smoothDamp(st.frame, st.target, st.vel, config.scrub.smoothTime * (inBalcony ? 1.8 : 1), config.scrub.maxSpeed, dt)
    st.frame = Math.max(0, Math.min(max, p))
    st.vel = v
    st.zoom += (1 - st.zoom) * (1 - Math.exp(-3 * dt))
  }

  if (manifest && (s.mode === 'tour' || s.mode === 'entering' || s.mode === 'leaving')) {
    const chapter = chapterAt(st.frame)
    const balcony = s.mode === 'tour' && st.frame >= balconyFrame() - 1
    if (chapter !== s.chapter || balcony !== s.balcony) setStore({ chapter, balcony })
  }

  if (store) {
    const dir = Math.sign(st.target - st.frame || st.coast || 1)
    store.prefetch(st.frame / store.stride, dir, (Math.abs(st.vel) + Math.abs(st.autoSpeed)) / store.stride)
  }

  if (ctx && canvas && visible && manifest) {
    ctx.fillStyle = '#0d0b09'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    draw()
    perf.draw.push(performance.now() - t0)
    if (perf.draw.length > 900) perf.draw.shift()
  }
  positionHotspot()
}

function positionHotspot() {
  if (!hotspotEl || !canvas || !manifest) return
  const c = cover()
  const dpr = canvas.width / (canvas.clientWidth || window.innerWidth)
  hotspotEl.style.transform = `translate3d(${(c.x + hotspot.x * c.iw * c.s) / dpr}px, ${(c.y + hotspot.y * c.ih * c.s) / dpr}px, 0)`
}

/* ---------------- look-around input ---------------- */
function onPointerLook(e: PointerEvent) {
  if (e.pointerType !== 'mouse' || reduced || !canvas) return
  const r = canvas.getBoundingClientRect()
  if (e.clientY < r.top || e.clientY > r.bottom) return
  st.look.tx = ((e.clientX - r.left) / r.width - 0.5) * 2
  st.look.ty = ((e.clientY - r.top) / r.height - 0.5) * 2
}
let tiltBase: number | null = null
function onTilt(e: DeviceOrientationEvent) {
  if (reduced || e.gamma == null || e.beta == null) return
  if (tiltBase == null) tiltBase = e.beta
  const lim = config.look.tiltDegrees
  st.look.tx = Math.max(-1, Math.min(1, e.gamma / lim))
  st.look.ty = Math.max(-1, Math.min(1, (e.beta - tiltBase) / lim))
}
/** iOS asks permission for tilt on a user gesture; elsewhere a no-op. */
export async function enableTilt() {
  const D = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined
  try {
    if (D?.requestPermission && (await D.requestPermission()) !== 'granted') return
    window.addEventListener('deviceorientation', onTilt)
  } catch {
    /* optional */
  }
}

/* ---------------- public API ---------------- */
export function hotspotPosition() {
  try {
    const saved = localStorage.getItem('olea.hotspot2')
    if (saved && new URLSearchParams(location.search).has('debug')) return JSON.parse(saved) as { x: number; y: number }
  } catch {
    /* ignore */
  }
  return config.hotspot
}
export const setHotspot = (p: { x: number; y: number }) => {
  hotspot = p
}
export function screenToVideo(px: number, py: number) {
  const c = cover()
  const r = canvas!.getBoundingClientRect()
  const dpr = canvas!.width / r.width
  return { x: ((px - r.left) * dpr - c.x) / (c.iw * c.s), y: ((py - r.top) * dpr - c.y) / (c.ih * c.s) }
}
export const setHotspotElement = (el: HTMLElement | null) => {
  hotspotEl = el
}

export function mount(el: HTMLCanvasElement, m: Manifest, s: FrameStore) {
  canvas = el
  ctx = el.getContext('2d', { alpha: false })
  if (ctx) ctx.imageSmoothingQuality = 'high'
  manifest = m
  store = s
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(el)
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
  io.observe(el)
  window.addEventListener('pointermove', onPointerLook, { passive: true })
  window.addEventListener('deviceorientation', onTilt)
  cancelAnimationFrame(raf)
  last = 0
  raf = requestAnimationFrame(tick)
  return () => {
    cancelAnimationFrame(raf)
    ro.disconnect()
    io.disconnect()
    window.removeEventListener('pointermove', onPointerLook)
    window.removeEventListener('deviceorientation', onTilt)
  }
}

function stopGlide() {
  glide?.kill()
  glide = null
}

/** Eased glide of the playhead to a frame. Duration scales with the distance (in footage seconds). */
function glideTo(frame: number, opts: { ease?: string; min?: number; onDone?: () => void } = {}) {
  stopGlide()
  const dist = Math.abs(frame - st.frame) / manifest!.fps
  const duration = reduced ? 0.01 : Math.max(opts.min ?? 0.6, Math.min(4.5, dist * config.scrub.glideSecondsPerSourceSecond + 0.4))
  if (store) void store.warm((frame - (frame > st.frame ? 0 : 12 * store.stride)) / store.stride, 12)
  glide = gsap.to(st, {
    frame,
    duration,
    ease: opts.ease ?? 'power2.inOut',
    onUpdate: () => {
      st.target = st.frame
      st.vel = 0
    },
    onComplete: () => {
      glide = null
      st.target = frame
      opts.onDone?.()
    },
  })
}

export function enterPenthouse() {
  if (S().mode !== 'landing' || !manifest) return
  setStore({ mode: 'entering' })
  stopGlide()
  const t = gsap.timeline({
    onComplete: () => {
      glide = null
      st.target = st.frame
      st.vel = 0
      st.coast = 0
      setStore({ mode: 'tour' })
    },
  })
  const end = fAt(site.tour.enterAt)
  // the footage already flies from the aerial down to the terrace and through the doors:
  // play it as one cinematic move, slow-in / slow-out, with a gentle push-in at the doors
  t.to(st, { zoom: 1, duration: 0.6, ease: 'power2.out' }, 0)
  t.to(st, { frame: end, duration: reduced ? 0.01 : 4.2, ease: 'power1.inOut', onUpdate: () => (st.target = st.frame) }, 0)
  t.to(st, { zoom: 1.04, duration: 1.2, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 2.0)
  glide = t
}

export function backToCompound() {
  const m = S().mode
  if (m !== 'tour') return
  setStore({ mode: 'leaving', auto: false, balcony: false })
  glideTo(0, {
    ease: 'power2.inOut',
    min: 2.2,
    onDone: () => {
      st.time = 0
      setStore({ mode: 'landing', chapter: 0 })
    },
  })
}

export function goToChapter(i: number) {
  const s = S()
  if (s.mode === 'landing') {
    if (i === 0) return
    enterPenthouse()
    return
  }
  if (s.mode !== 'tour') return
  setStore({ auto: false })
  const c = chapters[i]
  // for the balcony chapter, glide straight to the held wide view
  glideTo(c.id === 'balcony' ? lastFrame() - 2 : fAt(c.at))
}
export const backInside = () => goToChapter(chapters.findIndex((c) => c.id === 'dining'))

export function toggleAuto() {
  const s = S()
  if (s.mode === 'landing') {
    enterPenthouse()
    setStore({ auto: true })
    return
  }
  if (s.mode !== 'tour' && s.mode !== 'entering') return
  const on = !s.auto
  if (on && st.frame >= lastFrame() - 2) {
    // at the end: restart the walkthrough from the entrance
    glideTo(fAt(site.tour.enterAt), { onDone: () => setStore({ auto: true }) })
    return
  }
  setStore({ auto: on })
}

/* ---- user input (all of it stops the auto-tour and any glide) ---- */
function userTook() {
  stopGlide()
  if (S().auto) setStore({ auto: false })
  st.autoSpeed = 0
}
const damp = () => (st.target >= balconyFrame() ? config.scrub.balconyDamping : 1)
export function scrubBy(delta: number) {
  if (S().mode !== 'tour') return
  userTook()
  st.target = Math.max(0, Math.min(lastFrame(), st.target + delta * damp()))
  st.coast = 0
}
export function scrubTo(fraction: number) {
  if (S().mode !== 'tour') return
  userTook()
  st.target = Math.max(0, Math.min(1, fraction)) * lastFrame()
  st.coast = 0
}
export function dragStart() {
  if (S().mode !== 'tour') return
  userTook()
  st.dragging = true
  st.coast = 0
}
let dragV = 0
export function dragBy(frameDelta: number, dtSec: number) {
  if (S().mode !== 'tour') return
  const d = frameDelta * damp()
  st.target = Math.max(0, Math.min(lastFrame(), st.target + d))
  if (dtSec > 0) dragV += (d / dtSec - dragV) * 0.35
}
export function dragEnd() {
  st.dragging = false
  st.coast = Math.max(-config.scrub.maxSpeed, Math.min(config.scrub.maxSpeed, dragV))
  dragV = 0
}
export function lookBy(dx: number, dy: number) {
  if (reduced) return
  st.look.touchX = Math.max(-1, Math.min(1, st.look.touchX + dx))
  st.look.touchY = Math.max(-1, Math.min(1, st.look.touchY + dy))
}

export const tourFrames = () => (manifest ? count() : 1)
export const tourProgress = () => (manifest ? st.frame / lastFrame() : 0)

export function start() {
  st.frame = st.target = 0
  st.zoom = 1
  st.time = 0
  setStore({ mode: 'landing', chapter: 0 })
}

/** Test/debug hook. */
export const debugState = st
