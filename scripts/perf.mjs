// Frame-pacing probe: enters the tour, scrubs (wheel), then auto-tours, prints engine perf stats.
// Usage (dev server running): node scripts/perf.mjs [URL] [--headed] [--mobile]
import { chromium } from 'playwright'
const base = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5173/'
const headed = process.argv.includes('--headed')
const mobile = process.argv.includes('--mobile')
const args = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization']
const b = await chromium.launch({ channel: 'msedge', headless: !headed, args }).catch(() => chromium.launch({ headless: !headed, args }))
const ctx = await b.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1440, height: 900 } })
const p = await ctx.newPage()
await p.goto(base + (base.includes('?') ? '&' : '?') + 'perf')
await p.waitForFunction(() => window.__olea?.useStore.getState().mode === 'landing', null, { timeout: 180000 })
const gpu = await p.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl')
  const ext = gl?.getExtension('WEBGL_debug_renderer_info')
  return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown'
})
await p.waitForTimeout(1500)
await p.evaluate(() => window.__olea.resetPerf())
await p.waitForTimeout(3000)
const landing = await p.evaluate(() => window.__olea.getPerf())
await p.getByTestId('hotspot').click({ force: true })
await p.waitForFunction(() => window.__olea.useStore.getState().mode === 'tour', null, { timeout: 30000 })
await p.waitForTimeout(800)
await p.evaluate(() => window.__olea.resetPerf())
const t0 = Date.now()
while (Date.now() - t0 < 5000) {
  if (mobile) await p.keyboard.press(Date.now() - t0 < 2500 ? 'ArrowRight' : 'ArrowLeft')
  else await p.mouse.wheel(0, (Date.now() - t0 < 2500 ? 1 : -1) * 90)
  await p.waitForTimeout(30)
}
await p.waitForTimeout(800)
const scrub = await p.evaluate(() => window.__olea.getPerf())
await p.evaluate(() => window.__olea.resetPerf())
await p.getByRole('button', { name: 'Auto-tour' }).first().click()
await p.waitForTimeout(6000)
const auto = await p.evaluate(() => window.__olea.getPerf())
const strip = (r) => ({ fps: r.fps, p50: r.frameMsP50, p95: r.frameMsP95, p99: r.frameMsP99, over20ms: r.over20ms, samples: r.samples, drawP95: r.drawMsP95, misses: r.store?.misses, draws: r.store?.draws })
console.log(JSON.stringify({ gpu, headed, mobile, landing: strip(landing), scrub: strip(scrub), autoTour: strip(auto) }, null, 1))
await b.close()
