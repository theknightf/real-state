import { lazy, useEffect } from 'react'
import { Hero } from './components/Hero'
import { Navbar } from './components/Navbar'
import { LazyMount } from './components/ui'
import { site, tr } from './content/site'
import { initScroll } from './lib/scroll'
import { useStore } from './store'

const Intro = lazy(() => import('./components/sections/Intro'))
const Units = lazy(() => import('./components/sections/Units'))
const Penthouse = lazy(() => import('./components/sections/Penthouse'))
const Amenities = lazy(() => import('./components/sections/Amenities'))
const Story = lazy(() => import('./components/sections/Story'))
const Contact = lazy(() => import('./components/sections/Contact'))

export default function App() {
  const lang = useStore((s) => s.lang)
  useEffect(() => initScroll(), [])
  useEffect(() => {
    const h = document.documentElement
    h.lang = lang
    h.dir = lang === 'ar' ? 'rtl' : 'ltr'
    document.title = `${site.brand.name} Residences — ${tr(site.brand.tagline, lang)}`
  }, [lang])
  return (
    <>
      <a href="#intro" className="sr-only z-[100] rounded bg-white px-3 py-2 text-black focus:not-sr-only focus:fixed focus:start-3 focus:top-3">
        {tr(site.ui.skip, lang)}
      </a>
      <Navbar />
      <main>
        <Hero />
        <LazyMount id="intro" eager minHeight={500}>
          <Intro />
        </LazyMount>
        <LazyMount id="units" minHeight={900}>
          <Units />
        </LazyMount>
        <LazyMount id="penthouse" minHeight={1800}>
          <Penthouse />
        </LazyMount>
        <LazyMount id="amenities" minHeight={2400}>
          <Amenities />
        </LazyMount>
        <LazyMount id="story" minHeight={1400}>
          <Story />
        </LazyMount>
        <LazyMount id="contact" minHeight={1200}>
          <Contact />
        </LazyMount>
      </main>
    </>
  )
}
