import { useEffect, useRef, useState } from 'react'
import { config } from '../data/config'
import { site, tr } from '../content/site'
import {
  dragBy, dragEnd, dragStart, enableTilt, enterPenthouse, hotspotPosition, tourFrames, lookBy, mount, scrubBy, screenToVideo,
  setHotspot, setHotspotElement, start,
} from '../lib/engine'
import { FrameStore, pickSet, type Manifest } from '../lib/sequences'
import { isLocked } from '../lib/scroll'
import { useStore } from '../store'

const debug = new URLSearchParams(location.search).has('debug')

/** Canvas that plays the footage (inside the hero section) + wheel / drag / key / touch input. */
export function Stage() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const set = useStore((s) => s.set)
  const mode = useStore((s) => s.mode)

  useEffect(() => {
    let unmount: (() => void) | undefined
    let cancelled = false
    ;(async () => {
      const manifest: Manifest = await fetch(`${import.meta.env.BASE_URL}frames/manifest.json`).then((r) => r.json())
      const store = new FrameStore(manifest, manifest.sets.hd ? await pickSet() : 'sd')
      ;(window as unknown as { __store?: FrameStore }).__store = store
      // the loading screen covers the opening (aerial → descent → entrance); the rest streams in behind it
      const critical = Math.ceil(((site.tour.enterAt + 1.2) * manifest.fps) / store.stride)
      await store.load(critical, (p) => set({ progress: p }))
      await store.warm(0, 12)
      if (cancelled || !canvas.current) return
      unmount = mount(canvas.current, manifest, store)
      start()
    })()
    return () => {
      cancelled = true
      unmount?.()
    }
  }, [set])

  useEffect(() => {
    const el = canvas.current!
    const s = config.scrub
    let lastY: number | null = null
    let lastX = 0
    let lastT = 0
    let moved = 0
    const wheel = (e: WheelEvent) => {
      if (!isLocked()) return
      e.preventDefault()
      const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY
      scrubBy(d * s.wheelFramesPerPixel)
    }
    const down = (e: PointerEvent) => {
      if (!isLocked()) return
      lastY = e.clientY
      lastX = e.clientX
      lastT = performance.now()
      moved = 0
      dragStart()
      el.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (lastY === null) return
      const now = performance.now()
      const dy = lastY - e.clientY // drag up = walk forward
      const dx = lastX - e.clientX // drag sideways = look around
      moved += Math.abs(dy) + Math.abs(dx)
      dragBy(dy * s.dragFramesPerPixel, (now - lastT) / 1000)
      lookBy(dx / (el.clientWidth * 0.5), 0)
      lastY = e.clientY
      lastX = e.clientX
      lastT = now
    }
    const up = () => {
      if (lastY === null) return
      lastY = null
      dragEnd()
    }
    const key = (e: KeyboardEvent) => {
      if (!isLocked()) return
      const step = tourFrames() * s.arrowStep
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') scrubBy(step)
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') scrubBy(-step)
      else return
      e.preventDefault()
    }
    window.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('wheel', wheel)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      window.removeEventListener('keydown', key)
    }
  }, [])

  const tour = mode === 'tour' || mode === 'entering' || mode === 'leaving'
  return (
    <>
      <canvas
        ref={canvas}
        className="absolute inset-0 h-full w-full select-none"
        style={{ touchAction: tour ? 'none' : 'pan-y' }}
        role="img"
        aria-label="Interactive video tour: aerial view of the compound, the penthouse interior and the balcony"
      />
      <Hotspot />
    </>
  )
}

/** "Penthouse" button pinned to the penthouse on the aerial frame, plus Villa / Apartment "Coming soon". */
function Hotspot() {
  const mode = useStore((s) => s.mode)
  const lang = useStore((s) => s.lang)
  const visible = mode === 'landing'
  const [pos, setPos] = useState(hotspotPosition)
  const dragging = useRef(false)
  const offset = useRef({ x: 0, y: 0 })
  return (
    <div ref={setHotspotElement} className="pointer-events-none absolute left-0 top-0 z-20" style={{ willChange: 'transform' }}>
      <div className="-translate-x-1/2 -translate-y-full">
        <button
          type="button"
          data-testid="hotspot"
          aria-label={`${tr(site.tour.penthouse, lang)} — ${tr(site.hero.enter, lang)}`}
          onClick={() => {
            if (debug) return
            void enableTilt()
            enterPenthouse()
          }}
          onPointerDown={(e) => {
            if (!debug) return
            dragging.current = true
            const r = e.currentTarget.getBoundingClientRect()
            offset.current = { x: r.left + r.width / 2 - e.clientX, y: r.bottom - 4 - e.clientY }
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            if (!dragging.current) return
            const p = screenToVideo(e.clientX + offset.current.x, e.clientY + offset.current.y)
            const r = { x: +p.x.toFixed(4), y: +p.y.toFixed(4) }
            localStorage.setItem('olea.hotspot2', JSON.stringify(r))
            setHotspot(r)
            setPos(r)
          }}
          onPointerUp={() => (dragging.current = false)}
          tabIndex={visible ? 0 : -1}
          className={`group flex flex-col items-center transition-all duration-700 ease-out ${
            visible ? 'pointer-events-auto translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
          } ${debug ? 'cursor-move' : 'cursor-pointer'}`}
        >
          <span className="flex items-center gap-2 rounded-full border border-white/35 bg-black/40 px-5 py-2.5 text-sm font-semibold tracking-wide text-white shadow-xl backdrop-blur-md transition-all duration-300 group-hover:scale-110 group-hover:border-[var(--accent)] group-hover:bg-[var(--accent-soft)] group-hover:text-stone-900 group-focus-visible:scale-110">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]" />
            {tr(site.tour.penthouse, lang)}
            <span className="font-serif text-base font-normal italic opacity-70">{tr(site.hero.enter, lang)}</span>
          </span>
          <span className="mt-1 h-10 w-px bg-gradient-to-b from-white/80 to-white/0" />
          <span className="h-2 w-2 rounded-full border border-white/80" />
        </button>
        {debug && (
          <div className="pointer-events-auto mt-2 whitespace-nowrap rounded bg-black/80 px-2 py-1 font-mono text-[11px] text-amber-200">
            hotspot: {'{'} x: {pos.x}, y: {pos.y} {'}'} — paste into src/data/config.ts
          </div>
        )}
      </div>
    </div>
  )
}
