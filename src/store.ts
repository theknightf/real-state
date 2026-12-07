import { create } from 'zustand'
import type { Lang } from './content/site'

/** loading → landing (aerial hold) → entering (cinematic glide in) → tour (free / auto) → leaving (glide back) → landing */
export type Mode = 'loading' | 'landing' | 'entering' | 'tour' | 'leaving'

const initialLang = (): Lang => {
  try {
    const s = localStorage.getItem('olea.lang')
    if (s === 'ar' || s === 'en') return s
  } catch {
    /* ignore */
  }
  return 'en'
}

interface State {
  mode: Mode
  progress: number // 0..100 preload
  chapter: number // index into site.tour.chapters
  auto: boolean // auto-tour playing
  balcony: boolean // balcony detail panel visible
  lang: Lang
  set: (p: Partial<State>) => void
}

export const useStore = create<State>((set) => ({
  mode: 'loading',
  progress: 0,
  chapter: 0,
  auto: false,
  balcony: false,
  lang: initialLang(),
  set: (p) => set(p),
}))
