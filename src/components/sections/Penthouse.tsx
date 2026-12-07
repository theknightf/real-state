import { useEffect, useRef, useState } from 'react'
import { site, stillUrl } from '../../content/site'
import { goTo } from '../../lib/scroll'
import { Heading, Sample, btnGhost, btnPrimary, container, sectionPad, useReveal, useT } from '../ui'

function FloorPlan() {
  const { t } = useT()
  const r = site.penthouse.rooms.map((x) => t(x))
  const rooms = [
    { x: 10, y: 10, w: 150, h: 100, n: r[0] },
    { x: 160, y: 10, w: 90, h: 60, n: r[1] },
    { x: 160, y: 70, w: 90, h: 40, n: r[2] },
    { x: 10, y: 110, w: 240, h: 40, n: r[3] },
    { x: 250, y: 10, w: 80, h: 70, n: r[4] },
    { x: 250, y: 80, w: 80, h: 35, n: r[5] },
    { x: 250, y: 115, w: 80, h: 35, n: r[6] },
  ]
  return (
    <svg viewBox="0 0 340 160" role="img" aria-label={t(site.penthouse.planTitle)} className="w-full">
      {rooms.map((a) => (
        <g key={a.x + '-' + a.y}>
          <rect x={a.x} y={a.y} width={a.w} height={a.h} fill="none" stroke="var(--accent)" strokeOpacity="0.7" strokeWidth="1.2" strokeDasharray="4 3" />
          <text x={a.x + a.w / 2} y={a.y + a.h / 2 + 3} textAnchor="middle" fontSize="9" fill="rgba(255,255,255,0.75)">
            {a.n}
          </text>
        </g>
      ))}
    </svg>
  )
}

function Lightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      className="m-auto max-h-[92vh] max-w-[94vw] border-0 bg-transparent p-0 backdrop:bg-black/85"
      aria-label={alt}
    >
      <img src={src} alt={alt} className="max-h-[88vh] max-w-[94vw] rounded-lg object-contain" />
      <button type="button" onClick={() => ref.current?.close()} className="absolute end-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-black/60 text-white" aria-label="Close">
        ✕
      </button>
    </dialog>
  )
}

export default function Penthouse() {
  const { t } = useT()
  const ref = useReveal<HTMLElement>()
  const p = site.penthouse
  const [open, setOpen] = useState<number | null>(null)
  return (
    <section id="penthouse" ref={ref} className={sectionPad}>
      <div className={container}>
        <div className="grid items-end gap-10 md:grid-cols-12">
          <div className="md:col-span-7">
            <Heading kicker={t(p.kicker)} bold={t(p.title)} accent={t(p.accent)} />
          </div>
          <div className="md:col-span-5" data-reveal>
            <p className="text-base leading-relaxed text-white/65">{t(p.body)}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={() => goTo('contact')} className={btnPrimary}>
                {t(p.cta)}
              </button>
              <button type="button" onClick={() => goTo('hero')} className={btnGhost}>
                {t(p.replay)}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-20 grid gap-10 md:grid-cols-2">
          <div data-reveal className="rounded-2xl border border-white/10 bg-white/[0.03] p-7">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold text-white">{t(p.specsTitle)}</h3>
              <Sample />
            </div>
            <dl className="divide-y divide-white/10">
              {p.specs.map((s) => (
                <div key={s.k.en} className="flex items-baseline justify-between gap-4 py-3.5 text-sm">
                  <dt className="text-white/55">{t(s.k)}</dt>
                  <dd className="font-semibold text-white">{typeof s.v === 'string' ? s.v : t(s.v)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div data-reveal data-delay="0.1" className="rounded-2xl border border-white/10 bg-white/[0.03] p-7">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold text-white">{t(p.planTitle)}</h3>
              <Sample />
            </div>
            <div className="rounded-lg border border-dashed border-white/15 bg-black/30 p-4">
              <FloorPlan />
            </div>
            <p className="mt-3 text-xs text-white/45">{t(p.planNote)}</p>
          </div>
        </div>

        <div className="mt-20">
          <h3 data-reveal className="mb-8 text-2xl font-bold text-white">
            {t(p.featuresTitle)}
          </h3>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {p.features.map((f, i) => (
              <div key={f.t.en} data-reveal data-delay={i * 0.08} className="border-t border-[var(--accent)]/50 pt-5">
                <div className="font-mono text-xs text-[var(--accent)]" dir="ltr">
                  {String(i + 1).padStart(2, '0')}
                </div>
                <h4 className="mt-3 text-lg font-bold text-white">{t(f.t)}</h4>
                <p className="mt-2 text-sm leading-relaxed text-white/55">{t(f.d)}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-20">
          <div data-reveal className="mb-8 flex flex-wrap items-end justify-between gap-3">
            <h3 className="text-2xl font-bold text-white">{t(p.galleryTitle)}</h3>
            <p className="text-xs text-white/45">{t(p.galleryNote)}</p>
          </div>
          <ul className="grid auto-rows-[180px] grid-cols-2 gap-3 md:auto-rows-[240px] md:grid-cols-4">
            {p.gallery.map((g, i) => (
              <li key={g.src} data-reveal data-delay={(i % 4) * 0.06} className={i === 0 || i === 3 ? 'col-span-2' : ''}>
                <button type="button" onClick={() => setOpen(i)} className="group relative block h-full w-full overflow-hidden rounded-xl" aria-label={t(g.alt)}>
                  <img src={stillUrl(g.src, 'sm')} alt={t(g.alt)} width={800} height={450} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
                  <span className="absolute bottom-3 start-4 text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100">{t(g.alt)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {open !== null && <Lightbox src={stillUrl(p.gallery[open].src, 'lg')} alt={t(p.gallery[open].alt)} onClose={() => setOpen(null)} />}
    </section>
  )
}
