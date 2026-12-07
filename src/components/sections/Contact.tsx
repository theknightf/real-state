import { useState } from 'react'
import { site, tr, type L } from '../../content/site'
import { submitLead } from '../../lib/leads'
import { goTo } from '../../lib/scroll'
import { Logo } from '../Navbar'
import { Heading, Sample, btnPrimary, container, sectionPad, useReveal, useT } from '../ui'

type Values = { name: string; phone: string; email: string; unit: string; date: string; message: string; consent: boolean; website: string }
type Errors = Partial<Record<keyof Values, L>>

const empty: Values = { name: '', phone: '', email: '', unit: site.form.units[0].en, date: '', message: '', consent: false, website: '' }

function validate(v: Values): Errors {
  const e = site.form.errors
  const out: Errors = {}
  if (v.name.trim().length < 2) out.name = e.required
  if (!v.phone.trim()) out.phone = e.required
  else if (!/^\+?[\d\s()-]{8,18}$/.test(v.phone.trim())) out.phone = e.phone
  if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) out.email = e.email
  if (!v.consent) out.consent = e.consent
  return out
}

const input =
  'w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3.5 text-sm text-white placeholder:text-white/30 transition focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30 aria-[invalid=true]:border-red-400/70'

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-xs font-medium tracking-wide text-white/60">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-1.5 text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  )
}

function ContactForm() {
  const { t, lang } = useT()
  const f = site.form
  const [v, setV] = useState<Values>(empty)
  const [errors, setErrors] = useState<Errors>({})
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'fail'>('idle')
  const set = <K extends keyof Values>(k: K, val: Values[K]) => {
    setV((p) => ({ ...p, [k]: val }))
    if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined }))
  }
  const err = (k: keyof Values) => (errors[k] ? tr(errors[k]!, lang) : undefined)
  const aria = (k: keyof Values) => ({ 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `${String(k)}-err` : undefined })

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const errs = validate(v)
    setErrors(errs)
    if (Object.keys(errs).length) {
      document.getElementById(`f-${Object.keys(errs)[0]}`)?.focus()
      return
    }
    setState('sending')
    try {
      await submitLead({ ...v, lang, source: 'landing-book-a-visit' })
      setState('ok')
      setV(empty)
    } catch {
      setState('fail')
    }
  }

  const wa = `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(t(site.contact.whatsappMessage))}`
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5 rounded-2xl border border-white/10 bg-white/[0.03] p-6 md:p-9" aria-busy={state === 'sending'}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="f-name" label={t(f.fields.name)} error={err('name')}>
          <input id="f-name" name="name" autoComplete="name" className={input} value={v.name} onChange={(e) => set('name', e.target.value)} {...aria('name')} />
        </Field>
        <Field id="f-phone" label={t(f.fields.phone)} error={err('phone')}>
          <input id="f-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" className={`${input} text-start`} value={v.phone} onChange={(e) => set('phone', e.target.value)} {...aria('phone')} />
        </Field>
        <Field id="f-email" label={t(f.fields.email)} error={err('email')}>
          <input id="f-email" name="email" type="email" autoComplete="email" dir="ltr" className={`${input} text-start`} value={v.email} onChange={(e) => set('email', e.target.value)} {...aria('email')} />
        </Field>
        <Field id="f-unit" label={t(f.fields.unit)}>
          <select id="f-unit" name="unit" className={input} value={v.unit} onChange={(e) => set('unit', e.target.value)}>
            {f.units.map((u) => (
              <option key={u.en} value={u.en} className="bg-[#14110d]">
                {t(u)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field id="f-date" label={t(f.fields.date)}>
        <input id="f-date" name="date" type="date" className={input} value={v.date} onChange={(e) => set('date', e.target.value)} />
      </Field>
      <Field id="f-message" label={t(f.fields.message)}>
        <textarea id="f-message" name="message" rows={3} className={input} value={v.message} onChange={(e) => set('message', e.target.value)} />
      </Field>
      {/* honeypot */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => set('website', e.target.value)} />
        </label>
      </div>
      <div>
        <label className="flex cursor-pointer items-start gap-3 text-sm text-white/65">
          <input id="f-consent" type="checkbox" checked={v.consent} onChange={(e) => set('consent', e.target.checked)} className="mt-0.5 h-4 w-4 accent-[var(--accent)]" {...aria('consent')} />
          {t(f.fields.consent)}
        </label>
        {err('consent') && (
          <p id="consent-err" role="alert" className="mt-1.5 text-xs text-red-300">
            {err('consent')}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={state === 'sending'} className={`${btnPrimary} disabled:opacity-60`}>
          {state === 'sending' ? t(f.sending) : t(f.submit)}
        </button>
        <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#25d366] px-6 py-3 text-sm font-semibold text-[#06260f] transition hover:brightness-110">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Zm0 2a8 8 0 1 1-4.2 14.800l-.3-.2-2.600.7.7-2.500-.2-.3A8 8 0 0 1 12 4Z" />
          </svg>
          {t(f.whatsapp)}
        </a>
      </div>
      <div aria-live="polite" className="min-h-5 text-sm">
        {state === 'ok' && <p className="text-[var(--accent-soft)]">{t(f.ok)}</p>}
        {state === 'fail' && <p className="text-red-300">Something went wrong. Please try WhatsApp.</p>}
      </div>
    </form>
  )
}

function Contact() {
  const { t } = useT()
  const f = site.form
  const c = site.contact
  return (
    <section id="contact" className={`${sectionPad} relative`}>
      <div className={`${container} grid gap-14 md:grid-cols-12`}>
        <div className="md:col-span-5">
          <Heading kicker={t(f.kicker)} bold={t(f.title)} accent={t(f.accent)} />
          <p data-reveal className="mt-6 max-w-md text-white/60">
            {t(f.body)}
          </p>
          <ul data-reveal className="mt-8 space-y-3 text-sm text-white/70">
            <li dir="ltr" className="text-start">
              {c.phone}
            </li>
            <li dir="ltr" className="text-start">
              {c.email}
            </li>
            <li>{t(c.address)}</li>
            <li>{t(c.hours)}</li>
          </ul>
          <div data-reveal className="mt-6">
            <Sample />
          </div>
        </div>
        <div data-reveal data-delay="0.1" className="md:col-span-7">
          <ContactForm />
        </div>
      </div>
    </section>
  )
}

function Footer() {
  const { t } = useT()
  const ft = site.footer
  return (
    <footer className="border-t border-white/10 bg-[#080706] py-14">
      <div className={`${container} flex flex-col gap-10 md:flex-row md:items-start md:justify-between`}>
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-xs leading-relaxed text-white/40">{t(site.brand.company)}</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/60">
          {site.nav.map((n) => (
            <a key={n.id} href={`#${n.id}`} onClick={(e) => (e.preventDefault(), goTo(n.id))} className="transition hover:text-[var(--accent-soft)]">
              {t(n.label)}
            </a>
          ))}
          <a href="#" className="transition hover:text-[var(--accent-soft)]">
            {t(ft.privacy)}
          </a>
          <a href="#" className="transition hover:text-[var(--accent-soft)]">
            {t(ft.terms)}
          </a>
        </nav>
      </div>
      <div className={`${container} mt-10 border-t border-white/10 pt-6 text-xs leading-relaxed text-white/35`}>
        <p>{t(ft.rights)}</p>
        <p className="mt-1">{t(ft.legal)}</p>
      </div>
    </footer>
  )
}

export default function ContactGroup() {
  const ref = useReveal<HTMLDivElement>()
  return (
    <div ref={ref}>
      <Contact />
      <Footer />
    </div>
  )
}
