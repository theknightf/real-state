import { site, stillUrl } from '../../content/site'
import { goTo } from '../../lib/scroll'
import { Heading, Sample, btnGhost, btnPrimary, container, sectionPad, useReveal, useT } from '../ui'

export default function Units() {
  const { t } = useT()
  const ref = useReveal<HTMLElement>()
  const u = site.units
  const stats = (it: (typeof u.items)[number]) => [
    { k: u.labels.area, v: it.area },
    { k: u.labels.beds, v: String(it.beds) },
    { k: u.labels.baths, v: String(it.baths) },
  ]
  return (
    <section id="units" ref={ref} className={`${sectionPad} bg-[#0a0907]`}>
      <div className={container}>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Heading kicker={t(u.kicker)} bold={t(u.title)} accent={t(u.accent)} />
          <Sample />
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {u.items.map((it, idx) => (
            <article
              key={it.id}
              data-reveal
              data-delay={idx * 0.1}
              className={`group flex flex-col overflow-hidden rounded-2xl border bg-white/[0.03] ${it.live ? 'border-[var(--accent)]/40' : 'border-white/10'}`}
            >
              <div className="relative aspect-[4/3] overflow-hidden">
                <img
                  src={stillUrl(it.image, 'sm')}
                  alt=""
                  width={800}
                  height={450}
                  loading="lazy"
                  decoding="async"
                  className={`h-full w-full object-cover transition duration-700 group-hover:scale-105 ${it.live ? '' : 'saturate-50'}`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                <span
                  className={`absolute end-4 top-4 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] ${
                    it.live ? 'bg-[var(--accent-soft)] text-stone-900' : 'bg-black/60 text-white/80 backdrop-blur'
                  }`}
                >
                  {it.live ? t(u.live) : t(u.soon)}
                </span>
                <h3 className="absolute bottom-4 start-5 text-3xl font-black tracking-tight text-white">{t(it.name)}</h3>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <dl className="grid grid-cols-3 gap-3 border-b border-white/10 pb-5 text-center">
                  {stats(it).map((s) => (
                    <div key={s.k.en}>
                      <dd className="text-xl font-bold text-white">{s.v}</dd>
                      <dt className="mt-1 text-[10px] uppercase tracking-[0.18em] text-white/45">{t(s.k)}</dt>
                    </div>
                  ))}
                </dl>
                <ul className="mt-5 flex-1 space-y-2 text-sm text-white/65">
                  {it.features.map((f) => (
                    <li key={f.en} className="flex gap-3">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
                      {t(f)}
                    </li>
                  ))}
                </ul>
                {it.live ? (
                  <button type="button" onClick={() => goTo('hero')} className={`${btnPrimary} mt-6 w-full`}>
                    {t(u.explore)}
                  </button>
                ) : (
                  <button type="button" disabled className={`${btnGhost} mt-6 w-full cursor-not-allowed opacity-50 hover:!border-white/30 hover:!text-white`}>
                    {t(u.soon)}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
