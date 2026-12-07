import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SAMPLE_TAG, tr, type L } from '../content/site'
import { reducedMotion } from '../lib/scroll'
import { useStore } from '../store'

gsap.registerPlugin(ScrollTrigger)

export const useT = () => {
  const lang = useStore((s) => s.lang)
  return { t: (v: L) => tr(v, lang), lang }
}

/** Scroll-reveal for every [data-reveal] inside the returned ref (GSAP ScrollTrigger). */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useLayoutEffect(() => {
    if (reducedMotion() || !ref.current) return
    const ctx = gsap.context(() => {
      ref.current!.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
        const from = el.dataset.reveal === 'fade' ? { autoAlpha: 0 } : el.dataset.reveal === 'left' ? { autoAlpha: 0, x: -40 } : { autoAlpha: 0, y: 36 }
        gsap.fromTo(el, from, {
          autoAlpha: 1,
          x: 0,
          y: 0,
          duration: 1,
          ease: 'power3.out',
          delay: Number(el.dataset.delay ?? 0),
          scrollTrigger: { trigger: el, start: 'top 90%', once: true },
        })
      })
    }, ref)
    const id = setTimeout(() => ScrollTrigger.refresh(), 100)
    return () => {
      clearTimeout(id)
      ctx.revert()
    }
  }, [])
  return ref
}

/** Renders `children` only when near the viewport (or when something asks to jump to it). */
export function LazyMount({ id, minHeight = 600, eager = false, children }: { id: string; minHeight?: number; eager?: boolean; children: ReactNode }) {
  const [on, setOn] = useState(eager)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (on) return
    const show = () => setOn(true)
    window.addEventListener('olea:mount-all', show)
    const io = new IntersectionObserver(([e]) => e.isIntersecting && show(), { rootMargin: '900px 0px' })
    if (ref.current) io.observe(ref.current)
    return () => {
      io.disconnect()
      window.removeEventListener('olea:mount-all', show)
    }
  }, [on])
  return (
    <div ref={ref} data-lazy={id} style={on ? undefined : { minHeight }}>
      {on ? <Suspense fallback={<div style={{ minHeight }} />}>{children}</Suspense> : null}
    </div>
  )
}

export function lazySection<T extends ComponentType<object>>(loader: () => Promise<{ default: T }>) {
  return lazy(loader)
}

/** Big bold sans heading with an italic serif accent word. */
export function Heading({ kicker, bold, accent, tail, className = '' }: { kicker?: string; bold: string; accent: string; tail?: string; className?: string }) {
  return (
    <div className={className}>
      {kicker && (
        <div data-reveal className="mb-5 flex items-center gap-3 text-[11px] font-semibold tracking-[0.3em] text-[var(--accent)]">
          <span className="inline-block h-px w-8 bg-[var(--accent)]/60" />
          {kicker}
        </div>
      )}
      <h2 data-reveal className="text-balance text-5xl font-black leading-[0.98] tracking-[-0.035em] text-white md:text-7xl rtl:tracking-normal">
        {bold} <em className="font-serif font-normal italic tracking-[-0.02em] text-[var(--accent-soft)] rtl:font-[Amiri] rtl:not-italic rtl:tracking-normal">{accent}</em>
        {tail ? ` ${tail}` : ''}
      </h2>
    </div>
  )
}

export function Sample({ className = '' }: { className?: string }) {
  const { t } = useT()
  return (
    <span className={`inline-flex items-center rounded-full border border-dashed border-[var(--accent)]/50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)] ${className}`}>
      {t(SAMPLE_TAG)}
    </span>
  )
}

export const container = 'mx-auto w-full max-w-[1280px] px-5 md:px-10'
export const sectionPad = 'py-24 md:py-36'

type IconName = 'lake' | 'garden' | 'club' | 'gym' | 'kids' | 'security'
export function Icon({ name, className = 'h-8 w-8' }: { name: IconName; className?: string }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden {...p}>
      {name === 'lake' && (
        <>
          <path d="M3 20c3-3 5 3 8 0s5 3 8 0 5 3 8 0" />
          <path d="M3 26c3-3 5 3 8 0s5 3 8 0 5 3 8 0" />
          <circle cx="22" cy="9" r="3.5" />
          <path d="M3 15h5M12 15h8" />
        </>
      )}
      {name === 'garden' && (
        <>
          <path d="M16 28V14" />
          <path d="M16 14c-6 0-9-4-9-9 6 0 9 3 9 9ZM16 18c5 0 8-3 8-8-5 0-8 3-8 8Z" />
          <path d="M8 28h16" />
        </>
      )}
      {name === 'club' && (
        <>
          <path d="M4 14 16 5l12 9" />
          <path d="M7 13v14h18V13" />
          <path d="M13 27v-7h6v7" />
        </>
      )}
      {name === 'gym' && (
        <>
          <path d="M3 16h26M7 10v12M11 12v8M21 12v8M25 10v12" />
        </>
      )}
      {name === 'kids' && (
        <>
          <circle cx="16" cy="9" r="3.5" />
          <path d="M10 28v-8l-3-4M22 28v-8l3-4M10 20h12M13 14h6v6h-6z" />
        </>
      )}
      {name === 'security' && (
        <>
          <path d="M16 3 6 7v8c0 6 4 11 10 14 6-3 10-8 10-14V7L16 3Z" />
          <path d="m11.5 16 3 3 6-6" />
        </>
      )}
    </svg>
  )
}

export const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent-soft)] px-6 py-3 text-sm font-semibold text-stone-900 transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]'
export const btnGhost =
  'inline-flex items-center justify-center gap-2 rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white transition hover:border-[var(--accent)] hover:text-[var(--accent-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]'
