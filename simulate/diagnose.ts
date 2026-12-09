import { chromium } from 'playwright'

// One-off helper: signs in a new user, waits for the welcome tour,
// and reports where Userflow put it on the page (so the simulation can click it).
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:5173'

const browser = await chromium.launch({ headless: false })
const page = await browser.newPage()
await page.goto(`${BASE_URL}/login`)
await page.fill('#login-name', 'Diag User')
await page.fill('#login-email', `diag-${Date.now()}@example.com`)
await page.click('#login-submit')
await page.waitForURL('**/dashboard')
console.log('Signed in. Waiting 15s for Userflow...')
await page.waitForTimeout(15000)

await page.screenshot({ path: 'diagnose.png', fullPage: true })
console.log('Frames:', page.frames().map((f) => f.url()))
for (const frame of page.frames()) {
  const n = await frame.getByText('Welcome to TaskNest', { exact: false }).count()
  const buttons = await frame.getByRole('button').allInnerTexts()
  console.log(`- ${frame.url() || '(main)'}: welcome text found ${n}x; buttons: ${JSON.stringify(buttons)}`)
}
const info = await page.evaluate(() => {
  const all = Array.from(document.querySelectorAll('*'))
  return {
    openShadowHosts: all.filter((el) => el.shadowRoot).map((el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '')),
    iframes: all.filter((el) => el.tagName === 'IFRAME').length,
    userflowLoaded: typeof (window as any).userflow !== 'undefined',
    bodyChildren: Array.from(document.body.children).map((el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className ? '.' + String(el.className).split(' ').join('.') : '')),
  }
})
console.log(JSON.stringify(info, null, 2))
await browser.close()
