import { chromium } from 'playwright'
import type { Browser, Page } from 'playwright'

// Sends fake users through TaskNest so Userflow's analytics have data.
// Each fake user gets a brand-new browser context (fresh localStorage),
// so to Userflow they look like separate first-time users.
//
// Usage (from the simulate/ folder, with the app running on :5173):
//   npm run simulate                 -> 60 users, headless
//   USERS=5 HEADED=1 npm run simulate -> 5 users, watch it in a real window

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:5173'
const USERS = Number(process.env.USERS ?? 60)
const HEADED = process.env.HEADED === '1'
const RUN_ID = Date.now().toString(36) // makes emails unique per run

// Behaviour knobs: the probability that a user does each thing.
const P = {
  finishWelcomeTour: 0.85, // clicks through Flow 1
  startProject: 0.8, // clicks "New project"
  findAdvancedSettings: 0.2, // the planted trap: few users find the hidden Workspace field
  inviteTeammate: 0.3,
}

const chance = (p: number) => Math.random() < p
const pause = (page: Page, ms: number) => page.waitForTimeout(ms)

// Click a button inside a Userflow flow step, if that step shows up in time.
// Userflow draws each popup/tooltip inside its own <iframe> (we found this
// with diagnose.ts). Old iframes can linger after a step closes, still holding
// a button with the same label (e.g. Flow 1's "Next"). So we only click a
// button in the iframe that is showing the step we expect, identified by a
// piece of that step's text. Checks every 250ms until timeoutMs.
async function clickFlowButton(
  page: Page,
  stepText: string,
  buttonName: string,
  timeoutMs = 10000,
): Promise<boolean> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    for (const frame of page.frames()) {
      if (frame === page.mainFrame()) continue // our app's own buttons live here
      try {
        const showsStep = await frame.getByText(stepText, { exact: false }).first().isVisible()
        if (!showsStep) continue
        const button = frame.getByRole('button', { name: buttonName, exact: true }).first()
        if (await button.isVisible()) {
          await page.waitForTimeout(800) // let tooltips finish sliding into place
          await button.click({ timeout: 2000 })
          return true
        }
      } catch {
        // the iframe went away mid-check (e.g. the step changed); keep looking
      }
    }
    await page.waitForTimeout(250)
  }
  return false
}

// Wait until a Userflow step with this text is showing (in any iframe).
async function waitForFlowStep(page: Page, stepText: string, timeoutMs = 8000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    for (const frame of page.frames()) {
      if (frame === page.mainFrame()) continue
      try {
        if (await frame.getByText(stepText, { exact: false }).first().isVisible()) return true
      } catch {
        // iframe changed mid-check; keep looking
      }
    }
    await page.waitForTimeout(250)
  }
  return false
}

async function simulateUser(browser: Browser, i: number) {
  const context = await browser.newContext()
  const page = await context.newPage()
  const role = chance(0.3) ? 'admin' : 'member'
  const log: string[] = [`user ${i + 1} (${role})`]

  try {
    // 1. Sign in
    await page.goto(`${BASE_URL}/login`)
    await page.fill('#login-name', `Sim User ${i + 1}`)
    await page.fill('#login-email', `sim-${RUN_ID}-${i + 1}@example.com`)
    await page.selectOption('#login-role', role)
    await page.click('#login-submit')
    await page.waitForURL('**/dashboard')

    // 2. Flow 1: welcome tour
    if (chance(P.finishWelcomeTour)) {
      const next = await clickFlowButton(page, 'Welcome to TaskNest', 'Next')
      const gotIt = next && (await clickFlowButton(page, 'Start here', 'Got it'))
      log.push(gotIt ? 'finished welcome' : 'welcome tour not found')
    } else {
      log.push('ignored welcome')
    }

    // 3. Flow 2: create a project (this is where the trap is)
    if (chance(P.startProject)) {
      // Click "New project" like a real user. This keeps the page (and Userflow)
      // loaded; a full page load would make Userflow start up again from scratch.
      await page.locator('#new-project-button').dispatchEvent('click')
      await page.waitForURL('**/projects/new')
      // Step 1 tooltip: "Give your project a name". Allow extra time for it to appear.
      const sawStep1 = await clickFlowButton(page, 'Give your project', 'Next', 15000)
      // Check the flow really moved on to step 2, so a silent failure can't hide.
      const sawStep2 = sawStep1 && (await waitForFlowStep(page, 'Click Create'))
      log.push(sawStep2 ? 'flow2 step2 shown' : sawStep1 ? 'flow2 step2 NOT SHOWN' : 'flow2 step1 NOT FOUND')
      await page.fill('#project-name', `Project ${i + 1}`)
      await pause(page, 1000 + Math.random() * 2000) // "reading" step 2

      if (chance(P.findAdvancedSettings)) {
        // A Userflow tooltip can sit on top of these controls, and a normal
        // click would wait forever for it to move. dispatchEvent sends the
        // click straight to the element, and Enter in the name field submits
        // the form, the same as clicking Create.
        await page.locator('#advanced-toggle').dispatchEvent('click')
        await page.selectOption('#project-workspace', 'team', { force: true })
        await page.press('#project-name', 'Enter')
        await page.waitForSelector('#project-list', { timeout: 10000 })
        const done = await clickFlowButton(page, 'Project created', 'Done') // step 3
        log.push(done ? 'created project, saw step 3' : 'created project, step 3 NOT SHOWN')
      } else {
        // Stuck on the grey Create button: give up and leave.
        await pause(page, 2000)
        log.push('STUCK at Create, left')
        await context.close()
        return log.join(' | ')
      }
    } else {
      log.push('never started a project')
    }

    // 4. Some users invite a teammate
    if (chance(P.inviteTeammate)) {
      await page.goto(`${BASE_URL}/team`)
      await page.fill('#invite-email', `teammate-${RUN_ID}-${i + 1}@example.com`)
      await page.click('#invite-submit')
      log.push('invited teammate')
    }

    await pause(page, 1500) // give Userflow.js a moment to send its last events
  } catch (err) {
    log.push(`ERROR: ${(err as Error).message.split('\n')[0]}`)
  }
  await context.close()
  return log.join(' | ')
}

async function main() {
  console.log(`Simulating ${USERS} users against ${BASE_URL} (run ${RUN_ID})`)
  const browser = await chromium.launch({ headless: !HEADED })
  for (let i = 0; i < USERS; i++) {
    console.log(await simulateUser(browser, i)) // one at a time: simple, and gentle on Userflow
  }
  await browser.close()
  console.log('Done.')
}

main()
