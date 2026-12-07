// End-to-end test + profiler. Screenshots every stage and every section, checks the console,
// measures frame pacing while scrubbing, exercises EN/AR and the form.
// Usage: npm run dev, then: npm run e2e [URL] [--mobile] [--headless-sw]
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'

const base = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5173'
const URL = base + (base.includes('?') ? '&' : '?') + 'perf'
const mobile = process.argv.includes('--mobile')
const out = 'screenshots'
mkdirSync(out, { recursive: true })

const args = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
const browser = await chromium.launch({ channel: 'msedge', args }).catch(() => chromium.launch({ args }))
const ctx = await browser.newContext(
  mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1440, height: 900 } },
)
const page = await ctx.newPage()
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(String(e)))
page.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`))

const tag = mobile ? 'mobile' : 'desktop'
const report = { tag, perf: {} }
let n = 0
const shot = (name, opts = {}) => page.screenshot({ path: `${out}/${tag}-${String(++n).padStart(2, '0')}-${name}.png`, ...opts })
const waitMode = (m, timeout = 60000) => page.waitForFunction((m) => window.__olea.useStore.getState().mode === m, m, { timeout })
const frame = () => page.evaluate(() => Math.round(window.__olea.state.frame * 10) / 10)
const perf = () => page.evaluate(() => window.__olea.getPerf())
const vp = page.viewportSize()

await page.goto(URL)
await shot('loading')
const tLoad = Date.now()
await waitMode('landing', 180000)
report.loadMs = Date.now() - tLoad
await page.waitForTimeout(1800)
await shot('landing')

// idle landing (breathing + look-around)
await page.evaluate(() => window.__olea.resetPerf())
if (!mobile) {
  for (let i = 0; i < 40; i++) {
    await page.mouse.move(200 + i * 25, 300 + Math.sin(i / 4) * 150)
    await page.waitForTimeout(50)
  }
}
await page.waitForTimeout(1500)
report.perf.landing = await perf()

await page.getByTestId('hotspot').hover({ force: true })
await page.waitForTimeout(400)
await shot('hotspot-hover')
await page.evaluate(() => window.__olea.resetPerf())
await page.getByTestId('hotspot').click({ force: true })
await page.waitForTimeout(1500)
await shot('entering')
await waitMode('tour')
report.perf.enter = await perf()
await page.waitForTimeout(900)
await shot('tour-entrance')

// --- scrub profile: continuous wheel at varying speed, forward then back ---
await page.mouse.move(vp.width / 2, vp.height / 3)
await page.evaluate(() => window.__olea.resetPerf())
if (!mobile) {
  const t0 = Date.now()
  while (Date.now() - t0 < 6000) {
    const k = (Date.now() - t0) / 6000
    const speed = 20 + 220 * Math.abs(Math.sin(k * Math.PI * 3))
    await page.mouse.wheel(0, (Math.floor(k * 3) % 2 === 1 ? -1 : 1) * speed)
    await page.waitForTimeout(16)
  }
} else {
  for (let i = 0; i < 24; i++) {
    await page.keyboard.press(i < 14 ? 'ArrowRight' : 'ArrowLeft')
    await page.waitForTimeout(120)
  }
}
await page.waitForTimeout(1200)
report.perf.scrubWheel = await perf()
console.log('frame after wheel profile:', await frame())
await shot('tour-scrubbed')

// --- drag profile with momentum ---
await page.evaluate(() => window.__olea.resetPerf())
for (let r = 0; r < 3; r++) {
  await page.mouse.move(vp.width / 2, vp.height * 0.6)
  await page.mouse.down()
  await page.mouse.move(vp.width / 2 + 40, vp.height * 0.6 - 200, { steps: 10 })
  await page.mouse.up()
  await page.waitForTimeout(900)
  await page.mouse.move(vp.width / 2, vp.height * 0.3)
  await page.mouse.down()
  await page.mouse.move(vp.width / 2 - 40, vp.height * 0.3 + 200, { steps: 10 })
  await page.mouse.up()
  await page.waitForTimeout(900)
}
report.perf.scrubDrag = await perf()
console.log('frame after drag:', await frame())

// --- chapter glides ---
await page.evaluate(() => window.__olea.resetPerf())
for (const id of ['living', 'kitchen', 'dining', 'entrance', 'arrival']) {
  await page.locator(`button[data-chapter="${id}"]`).click()
  await page.waitForTimeout(2600)
  console.log(`chapter ${id}: frame ${await frame()}, active ${await page.evaluate(() => window.__olea.useStore.getState().chapter)}`)
  await shot(`chapter-${id}`)
}
report.perf.chapterGlides = await perf()

// --- auto-tour from the arrival to the balcony ---
await page.evaluate(() => window.__olea.resetPerf())
await page.getByRole('button', { name: 'Auto-tour' }).click()
await page.waitForTimeout(3000)
await shot('auto-tour')
await page.waitForFunction(() => window.__olea.useStore.getState().balcony, null, { timeout: 40000 })
report.perf.autoTour = await perf()
await page.waitForTimeout(2500)
await shot('balcony-panel')
await page.getByRole('button', { name: '← Back inside' }).click()
await page.waitForTimeout(2800)
await shot('back-inside')
await page.locator('button[data-chapter="balcony"]').click()
await page.waitForFunction(() => window.__olea.useStore.getState().balcony, null, { timeout: 20000 })
await page.waitForTimeout(1500)
await page.getByRole('button', { name: 'Back to compound' }).click()
await page.waitForTimeout(1500)
await shot('leaving')
await waitMode('landing')
await page.waitForTimeout(1200)
await shot('landing-again')

// --- lock / release: enter again, press "Details", page must scroll ---
await page.getByTestId('hotspot').click({ force: true })
await waitMode('tour')
if (!mobile) await page.mouse.wheel(0, 200)
await page.waitForTimeout(500)
console.log('scrollY while locked (expect 0):', await page.evaluate(() => window.scrollY))
await page.getByRole('button', { name: 'Details ↓' }).first().click()
await page.waitForTimeout(2200)
console.log('scrollY after details (expect >0):', await page.evaluate(() => window.scrollY))

// --- every section ---
const sections = ['penthouse', 'amenities', 'location', 'payment', 'story', 'faq', 'contact']
await page.evaluate(() => document.getElementById('intro')?.scrollIntoView({ behavior: 'instant' }))
await page.waitForTimeout(1200)
await shot('section-intro')
await page.evaluate(() => document.getElementById('units')?.scrollIntoView({ behavior: 'instant' }))
await page.waitForTimeout(1400)
await shot('section-units')
for (const id of sections) {
  await page.evaluate(() => window.dispatchEvent(new Event('olea:mount-all')))
  await page.waitForTimeout(500)
  await page.evaluate((id) => document.getElementById(id)?.scrollIntoView({ behavior: 'instant' }), id)
  await page.waitForTimeout(1500)
  await shot(`section-${id}`)
}
// full-page shot after everything revealed
await page.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 500) {
    window.scrollTo(0, y)
    await new Promise((r) => setTimeout(r, 120))
  }
})
await page.waitForTimeout(800)
await shot('fullpage', { fullPage: true })

// --- form validation ---
await page.evaluate(() => document.getElementById('contact')?.scrollIntoView({ behavior: 'instant' }))
await page.waitForTimeout(800)
await page.getByRole('button', { name: 'Send request' }).click()
await page.waitForTimeout(300)
const errCount = await page.locator('[role=alert]').count()
console.log('validation errors shown (expect 3):', errCount)
await shot('form-errors')
await page.fill('#f-name', 'Test User')
await page.fill('#f-phone', '+20 100 123 4567')
await page.check('#f-consent')
await page.getByRole('button', { name: 'Send request' }).click()
await page.waitForTimeout(1200)
console.log('form success text:', await page.locator('[aria-live=polite]').last().textContent())
await shot('form-ok')

// --- Arabic / RTL ---
await page.evaluate(() => window.scrollTo(0, 0))
await page.waitForTimeout(800)
await page.getByRole('button', { name: 'العربية' }).first().click()
await page.waitForTimeout(800)
console.log('dir after toggle:', await page.evaluate(() => document.documentElement.dir))
await shot('ar-hero')
for (const id of ['units', 'penthouse', 'location', 'contact']) {
  await page.evaluate((id) => document.getElementById(id)?.scrollIntoView({ behavior: 'instant' }), id)
  await page.waitForTimeout(1300)
  await shot(`ar-${id}`)
}
// horizontal overflow check
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
console.log('horizontal overflow px (expect 0):', overflow)
report.overflow = overflow

report.errors = errors
writeFileSync(`${out}/report-${tag}.json`, JSON.stringify(report, null, 2))
console.log(JSON.stringify(report.perf, null, 1))
console.log(errors.length ? `ERRORS (${errors.length}):\n` + errors.join('\n') : 'No console errors')
await browser.close()
process.exit(errors.length ? 1 : 0)
