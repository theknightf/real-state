import { create } from 'zustand'

export type Mode = 'loading' | 'landing' | 'descending' | 'interior' | 'toBalcony' | 'balcony' | 'leaving'

interface State {
  mode: Mode
  progress: number // 0..100 preload
  step: number // current interior step
  atEnd: boolean // interior scrubbed to the end
  set: (p: Partial<State>) => void
}

export const useStore = create<State>((set) => ({
  mode: 'loading',
  progress: 0,
  step: 0,
  atEnd: false,
  set: (p) => set(p),
}))
