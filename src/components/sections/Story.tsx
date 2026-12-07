import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { site } from '../../content/site'
import { reducedMotion } from '../../lib/scroll'
import { Heading, Sample, container, sectionPad, useReveal, useT } from '../ui'

function Counter({ n, suffix }: { n: number; suffix: string }) {
  const { lang } = useT()
  const ref = useRef<HTMLSpanElement>(null)
  const [v, setV] = useState(reducedMotion() ? n : 0)
  useEffect(() => {
    if (reducedMotion() || !ref.current) return
    const o = { v: 0 }
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        gsap.to(o, { v: n, duration: 2, ease: 'power2.out', onUpdate: () => setV(Math.round(o.v)) })
      },
      { threshold: 0.6 },
    )
    io.observe(ref.current)
    return () => io.disconnect()
  }, [n])
  const f = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US')
  return (
    <span ref={ref} dir="ltr">
      {f.format(v)}
      {suffix}
    </span>
  )
}

function Story() {
  const { t } = useT()
  const s = site.story
  return (
    <section id="story" className={sectionPad}>
      <div className={container}>
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-7">
            <Heading kicker={t(s.kicker)} bold={t(s.title)} accent={t(s.accent)} />
          </div>
          <div className="md:col-span-5 md:pt-20" data-reveal>
            <p className="text-base leading-relaxed text-white/65">{t(s.body)}</p>
          </div>
        </div>
        <dl className="mt-16 grid grid-cols-2 gap-y-10 border-t border-white/10 pt-12 md:grid-cols-4">
          {s.counters.map((c, i) => (
            <div key={c.t.en} data-reveal data-delay={i * 0.08}>
              <dd className="text-5xl font-black tracking-tight text-white md:text-7xl">
                <Counter n={c.n} suffix={c.suffix} />
              </dd>
              <dt className="mt-2 text-sm text-white/55">{t(c.t)}</dt>
            </div>
          ))}
        </dl>
        <div className="mt-8 flex items-center gap-3 text-xs text-white/45">
          <Sample /> {t(s.sampleNote)}
        </div>
      </div>
    </section>
  )
}

function Faq() {
  const { t } = useT()
  const f = site.faq
  const [open, setOpen] = useState<number | null>(0)
  return (
    <section id="faq" className={`${sectionPad} bg-[#0a0907]`}>
      <div className={`${container} grid gap-12 md:grid-cols-12`}>
        <div className="md:col-span-5">
          <Heading kicker={t(f.kicker)} bold={t(f.title)} accent={t(f.accent)} />
          <div className="mt-6" data-reveal>
            <Sample />
          </div>
        </div>
        <div className="md:col-span-7" data-reveal>
          <ul className="divide-y divide-white/10 border-y border-white/10">
            {f.items.map((it, i) => {
              const isOpen = open === i
              return (
                <li key={it.q.en}>
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`faq-${i}`}
                      id={`faq-btn-${i}`}
                      onClick={() => setOpen(isOpen ? null : i)}
                      className="flex w-full items-center justify-between gap-6 py-6 text-start text-lg font-semibold text-white transition hover:text-[var(--accent-soft)]"
                    >
                      {t(it.q)}
                      <span aria-hidden className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/25 text-lg transition-transform duration-300 ${isOpen ? 'rotate-45' : ''}`}>
                        +
                      </span>
                    </button>
                  </h3>
                  <div id={`faq-${i}`} role="region" aria-labelledby={`faq-btn-${i}`} className={`grid transition-all duration-500 ${isOpen ? 'grid-rows-[1fr] pb-6' : 'grid-rows-[0fr]'}`}>
                    <p className="overflow-hidden text-white/60">{t(it.a)}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}

export default function StoryGroup() {
  const ref = useReveal<HTMLDivElement>()
  return (
    <div ref={ref}>
      <Story />
      <Faq />
    </div>
  )
}
