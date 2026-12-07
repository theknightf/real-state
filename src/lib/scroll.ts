import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useStore, type Mode } from '../store'

gsap.registerPlugin(ScrollTrigger)

/**
 * Smooth scrolling (Lenis) + the hero "tour lock".
 * While the visitor is inside the footage (after pressing Penthouse) and the page is at the top,
 * the wheel / touch drive the camera instead of scrolling the page. "Penthouse details" and the
 * nav links release the lock and scroll on.
 */
let lenis: Lenis | null = null
let releasing = false
const TOUR: Mode[] = ['entering', 'tour', 'leaving']
export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export const scrollY = () => (lenis ? lenis.scroll : window.scrollY)

/** True while the camera owns wheel / touch input. */
export function isLocked() {
  return !releasing && TOUR.includes(useStore.getState().mode) && scrollY() < 8
}

function sync() {
  if (!lenis) return
  if (isLocked()) lenis.stop()
  else lenis.start()
}

export function initScroll() {
  if (!reducedMotion()) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, anchors: false })
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add((t) => lenis!.raf(t * 1000))
    gsap.ticker.lagSmoothing(0)
    lenis.on('scroll', () => {
      if (releasing && lenis!.scroll > window.innerHeight * 0.6) releasing = false
      sync()
    })
  }
  const un = useStore.subscribe((s, p) => s.mode !== p.mode && sync())
  return () => {
    un()
    lenis?.destroy()
    lenis = null
  }
}

/** Scroll to a section (releases the tour lock first). */
export function goTo(id: string) {
  // lazily-mounted sections: mount everything first, then measure on the next frames
  if (!document.getElementById(id) || id !== 'hero') {
    if (!document.getElementById(id)) {
      window.dispatchEvent(new Event('olea:mount-all'))
      let tries = 0
      const wait = () => (document.getElementById(id) || ++tries > 300 ? scrollToId(id) : requestAnimationFrame(wait))
      requestAnimationFrame(wait)
      return
    }
  }
  scrollToId(id)
}

function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  releasing = true
  const top = id === 'hero' ? 0 : el.getBoundingClientRect().top + scrollY() - 64
  if (lenis) {
    lenis.start()
    lenis.scrollTo(top, { duration: 1.3, lock: false, force: true })
    // if the page is already there (top of hero) make sure the lock can re-engage
    if (id === 'hero') setTimeout(() => ((releasing = false), sync()), 1500)
  } else {
    window.scrollTo({ top, behavior: 'smooth' })
    if (id === 'hero') releasing = false
  }
}
