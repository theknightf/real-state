import { useEffect, useRef, useState } from 'react'
import { site, tr, type L } from '../content/site'
import { backInside, backToCompound, fAt, goToChapter, scrubTo, toggleAuto, tourProgress } from '../lib/engine'
import { frameUrl } from '../lib/sequences'
import { goTo } from '../lib/scroll'
import { useStore } from '../store'
import { Sample } from './ui'
import { Stage } from './Stage'

const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` })
const useT = () => {
  const lang = useStore((s) => s.lang)
  return (v: L) => tr(v, lang)
}
const chapters = site.tour.chapters

/** Fades in when `show` turns true; children remount (and replay their reveals) each time. */
function Layer({ show, children, className = '' }: { show: boolean; children: React.ReactNode; className?: string }) {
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
    <div key={epoch} className={`pointer-events-none absolute inset-0 z-20 transition-opacity duration-700 ${show ? 'opacity-100' : 'opacity-0'} ${className}`}>
      {children}
    </div>
  )
}

/** Mask reveal: text slides up from behind its own line. */
const Mask = ({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) => (
  <span className={`mask ${className}`}>
    <span style={d(delay)}>{children}</span>
  </span>
)

function Loader() {
  const progress = useStore((s) => s.progress)
  const mode = useStore((s) => s.mode)
  const done = mode !== 'loading'
  const [gone, setGone] = useState(false)
  useEffect(() => {
    if (!done) return
    const id = setTimeout(() => setGone(true), 900)
    return () => clearTimeout(id)
  }, [done])
  if (gone) return null
  return (
    <div
      role="progressbar"
      aria-label="Loading footage"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
      className={`absolute inset-0 z-[40] flex flex-col items-center justify-center bg-[#0d0b09] transition-opacity duration-700 ${done ? 'pointer-events-none opacity-0' : ''}`}
    >
      <div className="font-wide text-3xl text-white md:text-4xl" dir="ltr">
        {site.brand.name}
      </div>
      <div className="mt-2 font-serif text-xl italic text-[var(--accent-soft)]">{site.brand.wordmarkSub.toLowerCase()}</div>
      <div className="mt-8 h-px w-56 overflow-hidden bg-white/10" dir="ltr">
        <div className="h-full bg-[var(--accent)] transition-[width] duration-200" style={{ width: `${progress}%` }} />
      </div>
      <div className="mt-4 font-mono text-[11px] tracking-[0.3em] text-white/50" dir="ltr">
        {String(Math.round(progress)).padStart(3, '0')} — {site.tour.loading.en}
      </div>
    </div>
  )
}

const pill =
  'pointer-events-auto rounded-full border border-white/30 bg-black/45 px-4 py-2 text-xs font-medium text-white/90 transition hover:border-[var(--accent)] hover:text-[var(--accent-soft)]'

/** Big headline: BOLD WIDE + italic serif accent, with mask reveal. */
function Headline({ c, big = false }: { c: (typeof chapters)[number]; big?: boolean }) {
  const t = useT()
  return (
    <h2 className={`font-wide leading-[0.92] text-white ${big ? 'text-[13vw] md:text-[7.5rem]' : 'text-[10vw] md:text-[5.2rem]'}`}>
      <Mask delay={80}>{t(c.bold)}</Mask>
      <Mask delay={220} className="font-serif text-[0.86em] font-normal normal-case italic tracking-[-0.01em] text-[var(--accent-soft)] [font-stretch:100%] rtl:not-italic">
        {t(c.accent)}
      </Mask>
    </h2>
  )
}

function Landing() {
  const t = useT()
  const show = useStore((s) => s.mode === 'landing')
  return (
    <Layer show={show}>
      <div className="absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-black/60 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
      <div className="absolute end-5 top-24 hidden text-[11px] tracking-[0.25em] text-white/60 md:end-10 md:block">
        <span className="rise inline-block" style={d(200)}>
          {t(site.hero.kicker)}
        </span>
      </div>
      <div className="absolute bottom-32 start-5 end-5 md:bottom-28 md:start-10">
        <div className="mb-4 flex items-baseline gap-3 font-mono text-[11px] tracking-[0.25em] text-white/60" dir="ltr">
          <span className="font-wide text-2xl text-[var(--accent-soft)]">01</span>/ {String(chapters.length).padStart(2, '0')}
        </div>
        <Headline c={chapters[0]} big />
        <p className="rise mt-5 max-w-sm text-sm leading-relaxed text-white/75" style={d(500)}>
          {t(site.hero.sub)}
        </p>
      </div>
      <div className="absolute inset-x-5 bottom-6 flex flex-wrap items-center justify-between gap-3 md:inset-x-10">
        <div className="rise flex flex-wrap items-center gap-2" style={d(650)}>
          <button type="button" onClick={toggleAuto} className={`${pill} flex items-center gap-2`}>
            <PlayIcon playing={false} /> {t(site.tour.auto)}
          </button>
          {site.hero.otherUnits.map((u) => (
            <span key={u.id} className="flex items-center gap-2 rounded-full border border-white/20 bg-black/45 px-3 py-1.5 text-[11px] text-white/60" aria-disabled="true">
              {t(u.label)}
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.15em] text-white/70">{t(site.hero.soon)}</span>
            </span>
          ))}
        </div>
        <div className="rise flex items-center gap-2 text-[11px] font-semibold tracking-[0.25em] text-[var(--accent-soft)]" style={d(700)}>
          <span className="hidden h-px w-8 bg-[var(--accent)]/70 md:inline-block" />
          {t(site.hero.hint)}
        </div>
      </div>
    </Layer>
  )
}

function PlayIcon({ playing }: { playing: boolean }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden fill="currentColor">
      {playing ? (
        <path d="M2.5 1.5h2.5v9H2.5zM7 1.5h2.5v9H7z" />
      ) : (
        <path d="M3 1.3 10.5 6 3 10.7z" />
      )}
    </svg>
  )
}

/** Round play/pause with a progress ring around it. */
function PlayButton() {
  const t = useT()
  const auto = useStore((s) => s.auto)
  const ring = useRef<SVGCircleElement>(null)
  useEffect(() => {
    let raf = 0
    const C = 2 * Math.PI * 22
    const loop = () => {
      if (ring.current) ring.current.style.strokeDashoffset = String(C * (1 - tourProgress()))
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <button
      type="button"
      onClick={toggleAuto}
      aria-pressed={auto}
      aria-label={auto ? t(site.tour.pause) : t(site.tour.auto)}
      title={auto ? t(site.tour.pause) : t(site.tour.auto)}
      className="pointer-events-auto relative grid h-14 w-14 shrink-0 place-items-center rounded-full bg-black/50 text-white transition hover:text-[var(--accent-soft)]"
    >
      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 48 48" aria-hidden>
        <circle cx="24" cy="24" r="22" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" />
        <circle ref={ring} cx="24" cy="24" r="22" fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray={2 * Math.PI * 22} strokeLinecap="round" />
      </svg>
      <PlayIcon playing={auto} />
    </button>
  )
}

function Strip({ compact }: { compact: boolean }) {
  const t = useT()
  const chapter = useStore((s) => s.chapter)
  const fill = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  useEffect(() => {
    let raf = 0
    const loop = () => {
      if (fill.current) fill.current.style.transform = `scaleX(${tourProgress()})`
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  const fromPointer = (x: number) => {
    const r = track.current!.getBoundingClientRect()
    const f = (x - r.left) / r.width
    scrubTo(document.documentElement.dir === 'rtl' ? 1 - f : f)
  }
  return (
    <div className="rise pointer-events-auto flex w-full items-end gap-4" style={d(350)}>
      <PlayButton />
      <div className="min-w-0 flex-1">
        {!compact && (
          <div className="no-scrollbar -mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Chapters">
            {chapters.map((c, i) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={i === chapter}
                data-chapter={c.id}
                onClick={() => goToChapter(i)}
                className={`group relative w-[108px] shrink-0 snap-start overflow-hidden rounded-md border text-start transition-all duration-500 md:w-[132px] ${
                  i === chapter ? 'border-[var(--accent)] opacity-100' : 'border-white/15 opacity-60 hover:opacity-100'
                }`}
              >
                <img src={frameUrl('tour', 'sd', fAt(c.thumb))} alt="" width={960} height={540} className="aspect-video w-full object-cover transition-transform duration-700 group-hover:scale-105" draggable={false} />
                <span className="absolute inset-x-0 bottom-0 flex items-baseline gap-1.5 bg-gradient-to-t from-black/85 to-transparent px-2 pb-1.5 pt-5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                  <span className="font-mono text-[var(--accent-soft)]" dir="ltr">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="truncate">{t(c.title)}</span>
                </span>
                {i === chapter && <span className="absolute inset-x-0 top-0 h-[2px] bg-[var(--accent)]" />}
              </button>
            ))}
          </div>
        )}
        <div
          ref={track}
          className="relative mt-2 h-5 cursor-pointer touch-none"
          onPointerDown={(e) => {
            dragging.current = true
            e.currentTarget.setPointerCapture(e.pointerId)
            fromPointer(e.clientX)
          }}
          onPointerMove={(e) => dragging.current && fromPointer(e.clientX)}
          onPointerUp={() => (dragging.current = false)}
          role="slider"
          tabIndex={-1}
          aria-label="Tour position"
          aria-valuemin={1}
          aria-valuemax={chapters.length}
          aria-valuenow={chapter + 1}
        >
          <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/20" />
          {chapters.map((c) => (
            <span key={c.id} className="absolute top-1/2 h-2 w-px -translate-y-1/2 bg-white/40" style={{ insetInlineStart: `${(c.at / 15.04) * 100}%` }} />
          ))}
          <div ref={fill} className="absolute inset-x-0 top-1/2 h-[2px] origin-left -translate-y-1/2 bg-[var(--accent)] shadow-[0_0_12px_rgba(224,170,98,0.8)] rtl:origin-right" />
        </div>
      </div>
    </div>
  )
}

/** Big chapter counter + title + one-line description, in the corner. Re-keys on chapter change. */
function ChapterCorner() {
  const t = useT()
  const chapter = useStore((s) => s.chapter)
  const c = chapters[chapter]
  return (
    <div key={c.id} className="max-w-[min(92vw,760px)]">
      <div className="flex items-baseline gap-3" dir="ltr">
        <Mask className="font-wide text-5xl text-[var(--accent-soft)] md:text-7xl">{String(chapter + 1).padStart(2, '0')}</Mask>
        <Mask delay={60} className="font-mono text-xs tracking-[0.2em] text-white/50">
          / {String(chapters.length).padStart(2, '0')}
        </Mask>
      </div>
      <div className="mt-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--accent)]">
        <Mask delay={120}>{t(c.title)}</Mask>
      </div>
      <div className="mt-3">
        <Headline c={c} />
      </div>
      <p className="mt-3 text-sm text-white/70">
        <Mask delay={320}>{t(c.desc)}</Mask>
      </p>
    </div>
  )
}

function BalconyPanel() {
  const t = useT()
  const p = site.tour.panel
  return (
    <aside
      aria-label={t(p.name)}
      className="panel-in pointer-events-auto absolute inset-x-3 bottom-3 max-h-[62svh] overflow-y-auto rounded-2xl border border-white/15 bg-[#0d0b09]/55 p-5 shadow-2xl backdrop-blur-xl md:inset-x-auto md:bottom-auto md:end-10 md:top-28 md:max-h-[calc(100svh-9rem)] md:w-[380px] md:p-7"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[var(--accent)]">{t(p.kicker)}</span>
        <Sample />
      </div>
      <h3 className="font-wide mt-3 text-xl text-white md:text-2xl">{t(p.name)}</h3>
      <dl className="mt-4 divide-y divide-white/10 text-sm">
        {p.rows.map((r) => (
          <div key={r.k.en} className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-white/55">{t(r.k)}</dt>
            <dd className="text-end font-semibold text-white">{t(r.v)}</dd>
          </div>
        ))}
      </dl>
      <ul className="mt-4 grid grid-cols-2 gap-2 text-xs text-white/75">
        {p.features.map((f) => (
          <li key={f.en} className="flex items-start gap-2">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
            {t(f)}
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={backInside} className="rounded-full border border-white/35 px-4 py-2 text-xs font-medium text-white transition hover:border-[var(--accent)]">
          {t(p.backInside)}
        </button>
        <button type="button" onClick={backToCompound} className="rounded-full border border-white/35 px-4 py-2 text-xs font-medium text-white transition hover:border-[var(--accent)]">
          {t(p.backCompound)}
        </button>
        <button type="button" onClick={() => goTo('contact')} className="rounded-full bg-[var(--accent-soft)] px-4 py-2 text-xs font-semibold text-stone-900 transition hover:bg-white">
          {t(p.book)}
        </button>
      </div>
    </aside>
  )
}

function TourHUD() {
  const t = useT()
  const mode = useStore((s) => s.mode)
  const balcony = useStore((s) => s.balcony)
  const show = mode === 'tour' || mode === 'entering'
  return (
    <Layer show={show}>
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/55 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
      <div className="absolute start-5 top-20 flex flex-wrap items-center gap-2 md:start-10 md:top-24">
        <button type="button" onClick={backToCompound} className={`rise ${pill}`} style={d(150)}>
          {t(site.tour.compound)}
        </button>
        <button type="button" onClick={() => goTo('penthouse')} className={`rise ${pill}`} style={d(250)}>
          {t(site.tour.details)}
        </button>
      </div>
      <div className={`absolute start-5 end-5 md:start-10 md:end-auto ${balcony ? 'bottom-[calc(62svh+1rem)] hidden md:block md:bottom-32' : 'bottom-44 md:bottom-48'}`}>
        <ChapterCorner />
      </div>
      <div className="absolute inset-x-5 bottom-4 md:inset-x-10 md:bottom-7">
        <div className={balcony ? 'hidden md:block md:max-w-[calc(100%-420px)]' : ''}>
          <Strip compact={false} />
        </div>
      </div>
      {balcony && <BalconyPanel />}
    </Layer>
  )
}

/** The interactive hero: canvas + overlays. Height = one screen. */
export function Hero() {
  return (
    <section id="hero" aria-label="Interactive tour" className="relative h-[100svh] min-h-[560px] w-full overflow-hidden bg-[#0d0b09]">
      <Stage />
      <div className="vignette pointer-events-none absolute inset-0 z-10" />
      <Landing />
      <TourHUD />
      <Loader />
    </section>
  )
}
