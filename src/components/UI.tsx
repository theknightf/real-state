import { useEffect, useRef, useState } from 'react'
import { config } from '../data/config'
import { backInside, backToCompound, goToBalcony, interiorFrames, interiorProgress, scrubTo } from '../lib/engine'
import { frameUrl } from '../lib/sequences'
import { useStore } from '../store'

const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` })

function Brand() {
  return (
    <div className="rise flex items-center gap-3" style={d(0)}>
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
        <circle cx="13" cy="13" r="12" fill="none" stroke="#f2c98a" strokeWidth="1.4" />
        <path d="M13 5c3 4 3 12 0 16M13 5c-3 4-3 12 0 16" fill="none" stroke="#f2c98a" strokeWidth="1.2" />
      </svg>
      <div className="leading-none">
        <div className="text-[13px] font-extrabold tracking-[0.28em] text-white">{config.brand}</div>
        <div className="mt-1 text-[10px] tracking-[0.3em] text-white/55">RESIDENCES</div>
      </div>
    </div>
  )
}

/** Fades in when `show` turns true and replays the reveal animations each time. */
function Layer({ show, children, z = 'z-20' }: { show: boolean; children: React.ReactNode; z?: string }) {
  const [epoch, setEpoch] = useState(0)
  const [mounted, setMounted] = useState(show)
  useEffect(() => {
    if (show) {
      setMounted(true)
      setEpoch((e) => e + 1)
      return
    }
    const t = setTimeout(() => setMounted(false), 700)
    return () => clearTimeout(t)
  }, [show])
  if (!mounted) return null
  return (
    <div key={epoch} className={`pointer-events-none fixed inset-0 ${z} transition-opacity duration-700 ${show ? 'opacity-100' : 'opacity-0'}`}>
      {children}
    </div>
  )
}

export function Loader() {
  const progress = useStore((s) => s.progress)
  const mode = useStore((s) => s.mode)
  const done = mode !== 'loading'
  const [gone, setGone] = useState(false)
  useEffect(() => {
    if (!done) return
    const t = setTimeout(() => setGone(true), 900)
    return () => clearTimeout(t)
  }, [done])
  if (gone) return null
  return (
    <div className={`fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#0d0b09] transition-opacity duration-700 ${done ? 'pointer-events-none opacity-0' : ''}`}>
      <div className="font-serif text-5xl italic text-amber-100/90 md:text-6xl">Olea</div>
      <div className="mt-8 h-px w-56 overflow-hidden bg-white/10">
        <div className="h-full bg-amber-200 transition-[width] duration-200" style={{ width: `${progress}%` }} />
      </div>
      <div className="mt-4 font-mono text-[11px] tracking-[0.3em] text-white/50">
        {String(Math.round(progress)).padStart(3, '0')} — LOADING FOOTAGE
      </div>
    </div>
  )
}

export function Landing() {
  const show = useStore((s) => s.mode === 'landing')
  return (
    <Layer show={show}>
      <div className="absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-black/60 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
      <div className="absolute left-5 top-5 md:left-10 md:top-8">
        <Brand />
      </div>
      <div className="absolute right-5 top-6 hidden text-[11px] tracking-[0.25em] text-white/60 md:right-10 md:top-9 md:block">
        <span className="rise inline-block" style={d(200)}>
          LAKESIDE PENTHOUSE · TOP FLOOR
        </span>
      </div>
      <div className="absolute bottom-24 left-5 right-5 md:bottom-16 md:left-10">
        <h1 className="text-[15vw] font-black leading-[0.86] tracking-[-0.04em] text-white md:text-[8.5rem]">
          <span className="rise block" style={d(150)}>
            Live above,
          </span>
          <span className="rise block font-serif font-normal italic tracking-[-0.02em] text-amber-100" style={d(320)}>
            in silence
          </span>
        </h1>
        <p className="rise mt-5 max-w-sm text-sm leading-relaxed text-white/70" style={d(500)}>
          A top-floor residence above the lake, the palms and the city skyline.
        </p>
      </div>
      <div className="absolute bottom-7 left-1/2 -translate-x-1/2 md:bottom-16 md:left-auto md:right-10 md:translate-x-0">
        <div className="rise flex items-center gap-2 text-[11px] font-semibold tracking-[0.3em] text-amber-100" style={d(700)}>
          <span className="inline-block h-px w-8 bg-amber-200/70" />
          TAP THE PENTHOUSE TO ENTER
        </div>
      </div>
    </Layer>
  )
}

function Strip() {
  const step = useStore((s) => s.step)
  const fill = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const lastFrame = interiorFrames() - 1
  useEffect(() => {
    let raf = 0
    const loop = () => {
      if (fill.current) fill.current.style.width = `${interiorProgress() * 100}%`
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  const fromPointer = (x: number) => {
    const r = track.current!.getBoundingClientRect()
    scrubTo((x - r.left) / r.width)
  }
  return (
    <div className="rise pointer-events-auto w-[min(94vw,720px)]" style={d(350)}>
      <div className="mb-3 flex items-end justify-between">
        <div className="font-mono text-xs tracking-[0.2em] text-white/60">
          <span className="text-lg font-semibold text-amber-100" data-testid="step-counter">
            {String(step + 1).padStart(2, '0')}
          </span>{' '}
          / {String(config.steps.length).padStart(2, '0')}
        </div>
        <div className="text-[11px] tracking-[0.25em] text-white/50">SCROLL · DRAG · ← →</div>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {config.steps.map((s, i) => (
          <button
            key={s.label}
            type="button"
            data-step={s.label}
            onClick={() => scrubTo(s.at)}
            className={`group relative overflow-hidden rounded-md border text-left transition-all duration-300 ${
              i === step ? 'border-amber-200/90' : 'border-white/15 opacity-70 hover:opacity-100'
            }`}
          >
            <img
              src={frameUrl('interior', 'sd', Math.round(s.at * lastFrame))}
              alt=""
              className="aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-105"
              draggable={false}
            />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 pb-1.5 pt-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-white md:text-[11px]">
              {s.label}
            </span>
          </button>
        ))}
      </div>
      <div
        ref={track}
        className="relative mt-3 h-5 cursor-pointer touch-none"
        onPointerDown={(e) => {
          dragging.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          fromPointer(e.clientX)
        }}
        onPointerMove={(e) => dragging.current && fromPointer(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
      >
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/20" />
        <div ref={fill} className="absolute left-0 top-1/2 h-[2px] -translate-y-1/2 bg-amber-200 shadow-[0_0_12px_rgba(255,210,140,0.8)]" />
      </div>
    </div>
  )
}

export function InteriorHUD() {
  const show = useStore((s) => s.mode === 'interior')
  const atEnd = useStore((s) => s.atEnd)
  return (
    <Layer show={show}>
      <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/55 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/75 to-transparent" />
      <div className="absolute left-5 top-5 flex items-center gap-5 md:left-10 md:top-8">
        <div className="hidden md:block">
          <Brand />
        </div>
        <button
          type="button"
          onClick={backToCompound}
          className="rise pointer-events-auto rounded-full border border-white/25 bg-black/30 px-4 py-2 text-xs font-medium text-white/90 backdrop-blur transition hover:border-amber-200 hover:text-amber-100"
          style={d(150)}
        >
          ← Compound
        </button>
      </div>
      <div className="absolute right-5 top-5 text-right md:right-10 md:top-8">
        <div className="rise text-3xl font-black tracking-tight text-white md:text-5xl" style={d(100)}>
          The <span className="font-serif font-normal italic text-amber-100">Penthouse</span>
        </div>
        <div className="rise mt-2 text-[11px] tracking-[0.2em] text-white/60" style={d(250)}>
          TOP FLOOR · DOUBLE-HEIGHT LIVING · LAKE VIEW
        </div>
      </div>
      <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 flex-col items-center gap-4 md:bottom-8">
        <button
          type="button"
          onClick={goToBalcony}
          className={`rise pointer-events-auto rounded-full px-6 py-3 text-sm font-semibold transition-all duration-500 ${
            atEnd ? 'bg-amber-100 text-stone-900 shadow-[0_0_40px_rgba(255,210,140,0.45)]' : 'border border-white/35 bg-black/35 text-white backdrop-blur hover:border-amber-200'
          }`}
          style={d(450)}
        >
          Go to the balcony →
        </button>
        <Strip />
      </div>
    </Layer>
  )
}

export function BalconyHUD() {
  const show = useStore((s) => s.mode === 'balcony')
  return (
    <Layer show={show}>
      <div className="absolute inset-x-0 bottom-0 h-[50%] bg-gradient-to-t from-black/75 to-transparent" />
      <div className="absolute left-5 top-5 md:left-10 md:top-8">
        <Brand />
      </div>
      <div className="absolute bottom-10 left-5 right-5 md:bottom-16 md:left-10" data-testid="balcony-caption">
        <div className="rise text-[11px] font-semibold tracking-[0.3em] text-amber-200/90" style={d(0)}>
          FROM THE PENTHOUSE TERRACE
        </div>
        <h2 className="mt-2 text-5xl font-black leading-[0.92] tracking-tight text-white md:text-7xl">
          <span className="rise block" style={d(120)}>
            View over
          </span>
          <span className="rise block font-serif font-normal italic text-amber-100" style={d(240)}>
            the compound
          </span>
        </h2>
        <div className="rise pointer-events-auto mt-6 flex flex-wrap gap-3" style={d(400)}>
          <button
            type="button"
            onClick={backInside}
            className="rounded-full border border-white/40 bg-black/30 px-5 py-2.5 text-sm font-medium text-white backdrop-blur transition hover:border-amber-200"
          >
            ← Back inside
          </button>
          <button type="button" onClick={backToCompound} className="rounded-full bg-amber-100 px-5 py-2.5 text-sm font-semibold text-stone-900 transition hover:bg-white">
            Back to compound
          </button>
        </div>
      </div>
    </Layer>
  )
}

/** Film grain + vignette over the footage. */
export function Finish() {
  return (
    <>
      <div className="vignette pointer-events-none fixed inset-0 z-10" />
      <div className="grain pointer-events-none fixed -inset-[50%] z-10" />
    </>
  )
}
