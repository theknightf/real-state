import { site } from '../../content/site'
import { goTo } from '../../lib/scroll'
import { Heading, Icon, Sample, btnPrimary, container, sectionPad, useReveal, useT } from '../ui'

function Amenities() {
  const { t } = useT()
  const a = site.amenities
  return (
    <section id="amenities" className={`${sectionPad} bg-[#0a0907]`}>
      <div className={container}>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Heading kicker={t(a.kicker)} bold={t(a.title)} accent={t(a.accent)} />
          <Sample />
        </div>
        <ul className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
          {a.items.map((it, i) => (
            <li key={it.icon} data-reveal data-delay={(i % 3) * 0.08} className="group bg-[#0d0b09] p-8 transition hover:bg-white/[0.04] md:p-10">
              <Icon name={it.icon as never} className="h-9 w-9 text-[var(--accent)] transition group-hover:scale-110" />
              <h3 className="mt-6 text-xl font-bold text-white">{t(it.t)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/55">{t(it.d)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function MapPlaceholder() {
  const { t } = useT()
  const l = site.location
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-[#12100d]" role="img" aria-label={t(l.mapNote)} dir="ltr">
      <svg viewBox="0 0 400 300" className="h-full w-full">
        <rect width="400" height="300" fill="#12100d" />
        <path d="M0 210c60-40 90 20 160-10s90-60 240-20v120H0z" fill="#1b2a2c" />
        <ellipse cx="270" cy="215" rx="70" ry="22" fill="#223638" />
        <g stroke="rgba(255,255,255,0.12)" strokeWidth="6" fill="none" strokeLinecap="round">
          <path d="M-10 90 120 110 260 70 410 100" />
          <path d="M140 -10 130 120 170 320" />
          <path d="M300 -10 280 100 330 320" />
        </g>
        <g stroke="rgba(255,255,255,0.06)" strokeWidth="2" fill="none">
          <path d="M0 40 400 30M0 160 400 150M60 0 70 300M220 0 230 300" />
        </g>
        <circle cx="205" cy="125" r="22" fill="var(--accent)" opacity="0.15" />
        <circle cx="205" cy="125" r="7" fill="var(--accent)" />
      </svg>
      <div className="absolute start-4 top-4 rounded-full bg-black/60 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur">{t(l.pin)}</div>
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 text-xs text-white/65" dir="auto">
        {t(l.mapNote)}
      </div>
    </div>
  )
}

function Location() {
  const { t } = useT()
  const l = site.location
  return (
    <section id="location" className={sectionPad}>
      <div className={container}>
        <Heading kicker={t(l.kicker)} bold={t(l.title)} accent={t(l.accent)} />
        <div className="mt-14 grid items-start gap-10 md:grid-cols-5">
          <div data-reveal className="md:col-span-3">
            <MapPlaceholder />
          </div>
          <div data-reveal data-delay="0.1" className="md:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-xl font-bold text-white">{t(l.distancesTitle)}</h3>
              <Sample />
            </div>
            <ul className="divide-y divide-white/10 border-y border-white/10">
              {l.distances.map((d) => (
                <li key={d.t.en} className="flex items-center justify-between gap-4 py-4">
                  <span className="text-white/75">{t(d.t)}</span>
                  <span className="rounded-full border border-[var(--accent)]/40 px-3 py-1 text-xs font-semibold text-[var(--accent-soft)]">{t(d.m)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-white/45">{t(site.contact.address)}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

function Payment() {
  const { t } = useT()
  const p = site.payment
  return (
    <section id="payment" className={`${sectionPad} bg-[#0a0907]`}>
      <div className={container}>
        <div className="grid items-end gap-10 md:grid-cols-12">
          <div className="md:col-span-7">
            <Heading kicker={t(p.kicker)} bold={t(p.title)} accent={t(p.accent)} />
          </div>
          <div data-reveal className="md:col-span-5">
            <div className="text-[11px] tracking-[0.25em] text-white/50">{t(p.from).toUpperCase()}</div>
            <div className="mt-2 text-4xl font-black tracking-tight text-white md:text-5xl" dir="ltr">
              {t(p.price)}
            </div>
            <div className="mt-2 flex items-center gap-3 text-xs text-white/45">
              {t(p.priceNote)} <Sample />
            </div>
          </div>
        </div>
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {p.plans.map((pl, i) => (
            <div key={pl.t.en} data-reveal data-delay={i * 0.1} className={`rounded-2xl border p-8 ${i === 1 ? 'border-[var(--accent)]/60 bg-[var(--accent)]/[0.06]' : 'border-white/10 bg-white/[0.03]'}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-white">{t(pl.t)}</h3>
                <Sample />
              </div>
              <div className="mt-8 flex items-end gap-8">
                <div>
                  <div className="text-5xl font-black tracking-tight text-[var(--accent-soft)]" dir="ltr">
                    {pl.down}
                  </div>
                  <div className="mt-1 text-xs uppercase tracking-[0.18em] text-white/45">{t(p.down)}</div>
                </div>
                <div>
                  <div className="text-5xl font-black tracking-tight text-white" dir="ltr">
                    {pl.years}
                  </div>
                  <div className="mt-1 text-xs uppercase tracking-[0.18em] text-white/45">{t(p.years)}</div>
                </div>
              </div>
              <button type="button" onClick={() => goTo('contact')} className={`${btnPrimary} mt-8 w-full`}>
                {t(site.cta)}
              </button>
            </div>
          ))}
        </div>
        <p data-reveal className="mt-8 text-xs text-white/40">
          {t(p.disclaimer)}
        </p>
      </div>
    </section>
  )
}

export default function AmenitiesGroup() {
  const ref = useReveal<HTMLDivElement>()
  return (
    <div ref={ref}>
      <Amenities />
      <Location />
      <Payment />
    </div>
  )
}
