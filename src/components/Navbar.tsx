import { useEffect, useState } from 'react'
import { site } from '../content/site'
import { goTo } from '../lib/scroll'
import { useStore } from '../store'
import { btnPrimary, useT } from './ui'

export function Logo() {
  return (
    <span className="flex items-center gap-3" dir="ltr">
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
        <circle cx="13" cy="13" r="12" fill="none" stroke="var(--accent)" strokeWidth="1.4" />
        <path d="M13 5c3 4 3 12 0 16M13 5c-3 4-3 12 0 16" fill="none" stroke="var(--accent)" strokeWidth="1.2" />
      </svg>
      <span className="text-start leading-none">
        <span className="font-wide block text-[14px] tracking-[0.12em] text-white">{site.brand.name}</span>
        <span className="mt-1 block text-[9px] tracking-[0.3em] text-white/55">{site.brand.wordmarkSub}</span>
      </span>
    </span>
  )
}

export function Navbar() {
  const { t, lang } = useT()
  const set = useStore((s) => s.set)
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [])
  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    setOpen(false)
    goTo(id)
  }
  const toggleLang = () => {
    const next = lang === 'en' ? 'ar' : 'en'
    try {
      localStorage.setItem('olea.lang', next)
    } catch {
      /* ignore */
    }
    set({ lang: next })
  }
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${solid || open ? 'bg-[#0d0b09]/80 shadow-[0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl' : ''}`}>
      <nav aria-label="Primary" className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-5 md:h-[72px] md:px-10">
        <a href="#hero" onClick={go('hero')} aria-label={`${site.brand.name} — home`}>
          <Logo />
        </a>
        <ul className="hidden items-center gap-8 lg:flex">
          {site.nav.map((n) => (
            <li key={n.id}>
              <a href={`#${n.id}`} onClick={go(n.id)} className="text-[13px] font-medium tracking-wide text-white/75 transition hover:text-[var(--accent-soft)]">
                {t(n.label)}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2 md:gap-3">
          <button
            type="button"
            onClick={toggleLang}
            lang={lang === 'en' ? 'ar' : 'en'}
            className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-medium text-white/80 transition hover:border-[var(--accent)] hover:text-[var(--accent-soft)]"
          >
            {t(site.ui.langSwitch)}
          </button>
          <a href="#contact" onClick={go('contact')} className={`${btnPrimary} !px-5 !py-2.5 max-sm:!hidden`}>
            {t(site.cta)}
          </a>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={t(open ? site.ui.close : site.ui.menu)}
            onClick={() => setOpen((o) => !o)}
            className="grid h-10 w-10 place-items-center rounded-full border border-white/20 text-white lg:hidden"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              {open ? <path d="m3 3 12 12M15 3 3 15" /> : <path d="M2 5h14M2 13h14" />}
            </svg>
          </button>
        </div>
      </nav>
      {open && (
        <div id="mobile-menu" className="border-t border-white/10 px-5 pb-6 pt-2 lg:hidden">
          <ul className="flex flex-col">
            {site.nav.map((n) => (
              <li key={n.id}>
                <a href={`#${n.id}`} onClick={go(n.id)} className="block border-b border-white/10 py-4 text-lg font-semibold text-white">
                  {t(n.label)}
                </a>
              </li>
            ))}
          </ul>
          <a href="#contact" onClick={go('contact')} className={`${btnPrimary} mt-5 w-full`}>
            {t(site.cta)}
          </a>
        </div>
      )}
    </header>
  )
}
