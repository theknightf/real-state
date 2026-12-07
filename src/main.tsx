import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import '@fontsource/ibm-plex-sans-arabic/400.css'
import '@fontsource/ibm-plex-sans-arabic/700.css'
import '@fontsource/amiri/400.css'
import './index.css'
import App from './App'
import { useStore } from './store'
import { debugState, getPerf, resetPerf } from './lib/engine'

// Test/debug handle (dev only) used by scripts/e2e.mjs
if (import.meta.env.DEV || location.search.includes('perf')) {
  ;(window as unknown as { __olea: unknown }).__olea = { useStore, state: debugState, getPerf, resetPerf }
}

createRoot(document.getElementById('root')!).render(<App />)
