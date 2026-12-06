// End-to-end test of the footage flow, with a screenshot of every stage.
// Usage: npm run dev, then: npm run e2e [URL] [--mobile]
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const URL = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5173'
const mobile = process.argv.includes('--mobile')
const out = 'screenshots'
mkdirSync(out, { recursive: true })

const args = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
const browser = await chromium.launch({ channel: 'msedge', args }).catch(() => chromium.launch({ args }))
const ctx = await browser.newContext(
  mobile
    ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
    : { viewport: { width: 1440, height: 900 } },
)
const page = await ctx.newPage()
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(String(e)))
page.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`))

const tag = mobile ? 'mobile' : 'desktop'
let n = 0
const shot = (name) => page.screenshot({ path: `${out}/${tag}-${String(++n).padStart(2, '0')}-${name}.png` })
const mode = () => page.evaluate(() => window.__olea.useStore.getState().mode)
const waitMode = (m, timeout = 30000) => page.waitForFunction((m) => window.__olea.useStore.getState().mode === m, m, { timeout })
const frame = () => page.evaluate(() => Math.round(window.__olea.state.a.frame * 10) / 10)

await page.goto(URL)
await shot('loading')
await waitMode('landing', 90000)
await page.waitForTimeout(2200)
await shot('landing')

await page.getByTestId('hotspot').hover({ force: true })
await page.waitForTimeout(500)
await shot('hotspot-hover')
await page.getByTestId('hotspot').click({ force: true })
await page.waitForTimeout(1800)
await shot('descending')
await waitMode('interior')
await page.waitForTimeout(1200)
await shot('interior-start')

// scroll to walk
const vp = page.viewportSize()
if (!mobile) {
  await page.mouse.move(vp.width / 2, vp.height / 3)
  for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 120)
} else {
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight')
}
await page.waitForTimeout(1500)
console.log('frame after scroll:', await frame())
await shot('interior-scrolled')

// drag to walk further
await page.mouse.move(vp.width / 2, vp.height / 2)
await page.mouse.down()
await page.mouse.move(vp.width / 2, vp.height / 2 - 80, { steps: 8 })
await page.mouse.up()
await page.waitForTimeout(1500)
console.log('frame after drag:', await frame())
await shot('interior-dragged')

// arrow keys back
await page.keyboard.press('ArrowLeft')
await page.keyboard.press('ArrowLeft')
await page.waitForTimeout(1200)
console.log('frame after ← ←:', await frame())

// thumbnail strip
for (const label of ['Kitchen', 'Dining']) {
  await page.locator(`button[data-step="${label}"]`).click()
  await page.waitForTimeout(1800)
  console.log(`${label}: frame ${await frame()}, counter ${await page.getByTestId('step-counter').textContent()}`)
  await shot(`step-${label.toLowerCase()}`)
}

await page.getByRole('button', { name: 'Go to the balcony →' }).click()
await page.waitForTimeout(1500)
await shot('to-balcony')
await waitMode('balcony')
await page.waitForTimeout(1400)
await shot('balcony')

await page.getByRole('button', { name: '← Back inside' }).click()
await waitMode('interior')
await page.waitForTimeout(1200)
await shot('back-inside')

await page.getByRole('button', { name: 'Go to the balcony →' }).click()
await waitMode('balcony')
await page.waitForTimeout(1400)
await page.getByRole('button', { name: 'Back to compound' }).click()
await page.waitForTimeout(1500)
await shot('leaving')
await waitMode('landing')
await page.waitForTimeout(1500)
await shot('landing-again')

console.log(errors.length ? `ERRORS (${errors.length}):\n` + errors.join('\n') : 'No console errors')
await browser.close()
process.exit(errors.length ? 1 : 0)
