import { site } from '../../content/site'
import { Heading, Sample, container, sectionPad, useReveal, useT } from '../ui'

export default function Intro() {
  const { t } = useT()
  const ref = useReveal<HTMLElement>()
  const i = site.intro
  return (
    <section id="intro" ref={ref} className={`${sectionPad} relative`}>
      <div className={container}>
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-8">
            <Heading kicker={t(i.kicker)} bold={t(i.boldA)} accent={t(i.accent)} tail={t(i.boldB)} />
          </div>
          <div className="md:col-span-4 md:pt-24" data-reveal>
            <p className="text-base leading-relaxed text-white/65">{t(i.body)}</p>
            <Sample className="mt-5" />
          </div>
        </div>
      </div>
    </section>
  )
}
