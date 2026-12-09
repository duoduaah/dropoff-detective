import { chromium } from 'playwright'

// Manual check for Flow 2: signs in a new user, opens New project, then keeps
// the window open for 90s so YOU can click the tooltip's Next by hand.
// Every 5s it prints the text of each Userflow iframe, so we can see what changes.
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:5173'

const browser = await chromium.launch({ headless: false })
const page = await browser.newPage()
await page.goto(`${BASE_URL}/login`)
await page.fill('#login-name', 'Diag User')
await page.fill('#login-email', `diag-${Date.now()}@example.com`)
await page.click('#login-submit')
await page.waitForURL('**/dashboard')
console.log('Signed in. Close the welcome tour by hand, then the script opens New project in 15s...')
await page.waitForTimeout(15000)
await page.locator('#new-project-button').dispatchEvent('click')
console.log('On /projects/new. Now click "Next" on the tooltip yourself. Watching for 90s:')

for (let t = 0; t < 90; t += 5) {
  const texts: string[] = []
  for (const frame of page.frames()) {
    if (frame === page.mainFrame()) continue
    const text = (await frame.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
    if (text) texts.push(`"${text.slice(0, 80)}"`)
  }
  console.log(`${t}s: ${texts.join(' / ') || '(no Userflow text)'}`)
  await page.waitForTimeout(5000)
}
await browser.close()
