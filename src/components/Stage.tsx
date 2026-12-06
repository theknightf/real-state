import { useEffect, useRef, useState } from 'react'
import { config } from '../data/config'
import { enterPenthouse, hotspotPosition, mount, scrubBy, screenToVideo, setHotspot, setHotspotElement, start, interiorFrames } from '../lib/engine'
import { loadSequences, pickSet, type Manifest } from '../lib/sequences'
import { useStore } from '../store'

const debug = new URLSearchParams(location.search).has('debug')

/** Full-screen canvas that plays the footage, plus scroll / drag / key scrubbing. */
export function Stage() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const set = useStore((s) => s.set)

  useEffect(() => {
    let unmount: (() => void) | undefined
    let cancelled = false
    ;(async () => {
      const manifest: Manifest = await fetch(`${import.meta.env.BASE_URL}frames/manifest.json`).then((r) => r.json())
      const seqs = await loadSequences(manifest, pickSet(), (p) => set({ progress: p }))
      if (cancelled || !canvas.current) return
      unmount = mount(canvas.current, manifest, seqs)
      start()
    })()
    return () => {
      cancelled = true
      unmount?.()
    }
  }, [set])

  // scrubbing input (only acts while in the interior)
  useEffect(() => {
    const el = canvas.current!
    const s = config.scrub
    let lastY: number | null = null
    let lastX = 0
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      scrubBy(e.deltaY * s.wheelFramesPerPixel)
    }
    const down = (e: PointerEvent) => {
      lastY = e.clientY
      lastX = e.clientX
      el.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (lastY === null) return
      // drag up or left = walk forward
      const d = lastY - e.clientY + (lastX - e.clientX)
      scrubBy(d * s.dragFramesPerPixel)
      lastY = e.clientY
      lastX = e.clientX
    }
    const up = () => (lastY = null)
    const key = (e: KeyboardEvent) => {
      const step = interiorFrames() * s.arrowStep
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') scrubBy(step)
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') scrubBy(-step)
      else return
      e.preventDefault()
    }
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    window.addEventListener('keydown', key)
    return () => {
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      window.removeEventListener('keydown', key)
    }
  }, [])

  return (
    <>
      <canvas
        ref={canvas}
        className="fixed inset-0 h-full w-full touch-none select-none"
        style={{ filter: config.grade }}
        aria-label="Penthouse footage"
      />
      <Hotspot />
    </>
  )
}

/** "Penthouse" button pinned to the penthouse on the aerial frame. Drag it with ?debug. */
function Hotspot() {
  const mode = useStore((s) => s.mode)
  const visible = mode === 'landing'
  const [pos, setPos] = useState(hotspotPosition)
  const dragging = useRef(false)
  const offset = useRef({ x: 0, y: 0 }) // pointer → anchor (bottom dot) offset while dragging
  return (
    <div ref={setHotspotElement} className="pointer-events-none fixed left-0 top-0 z-20" style={{ willChange: 'transform' }}>
      <div className="-translate-x-1/2 -translate-y-full">
        <button
          type="button"
          data-testid="hotspot"
          onClick={() => !debug && enterPenthouse()}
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
            localStorage.setItem('olea.hotspot', JSON.stringify(r))
            setHotspot(r)
            setPos(r)
          }}
          onPointerUp={() => (dragging.current = false)}
          className={`group flex flex-col items-center transition-all duration-700 ease-out ${
            visible ? 'pointer-events-auto translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
          } ${debug ? 'cursor-move' : 'cursor-pointer'}`}
        >
          <span className="flex items-center gap-2 rounded-full border border-white/35 bg-black/40 px-5 py-2.5 text-sm font-semibold tracking-wide text-white shadow-xl backdrop-blur-md transition-all duration-300 group-hover:scale-110 group-hover:border-amber-200 group-hover:bg-amber-100 group-hover:text-stone-900">
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-300" />
            {config.unitName}
            <span className="font-serif text-base font-normal italic opacity-70">enter</span>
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
