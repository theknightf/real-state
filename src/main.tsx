import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import './index.css'
import App from './App'
import { useStore } from './store'
import { debugState } from './lib/engine'

// Test/debug handle (dev only) used by scripts/e2e.mjs
if (import.meta.env.DEV) {
  ;(window as unknown as { __olea: unknown }).__olea = { useStore, state: debugState }
}

createRoot(document.getElementById('root')!).render(<App />)
