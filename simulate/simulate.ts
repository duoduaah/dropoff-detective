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

// Click a button inside a Userflow flow, if it shows up in time.
// Userflow draws each popup/tooltip inside its own <iframe> (we found this
// with diagnose.ts), so we look for the button in every iframe on the page,
// checking again every 250ms until it appears or we run out of time.
// Returns false instead of crashing if it never appears.
async function clickFlowButton(page: Page, name: string, timeoutMs = 8000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    for (const frame of page.frames()) {
      if (frame === page.mainFrame()) continue // our app's own buttons live here
      const button = frame.getByRole('button', { name, exact: true }).first()
      try {
        if (await button.isVisible()) {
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
      const next = await clickFlowButton(page, 'Next')
      const gotIt = next && (await clickFlowButton(page, 'Got it'))
      log.push(gotIt ? 'finished welcome' : 'welcome tour not found')
    } else {
      log.push('ignored welcome')
    }

    // 3. Flow 2: create a project (this is where the trap is)
    if (chance(P.startProject)) {
      // goto instead of clicking, in case a flow overlay is covering the button
      await page.goto(`${BASE_URL}/projects/new`)
      await clickFlowButton(page, 'Next') // step 1 tooltip: "Give your project a name"
      await page.fill('#project-name', `Project ${i + 1}`)
      await pause(page, 1000 + Math.random() * 2000) // "reading" step 2

      if (chance(P.findAdvancedSettings)) {
        await page.click('#advanced-toggle')
        await page.selectOption('#project-workspace', 'team')
        await page.click('#create-project-button')
        await page.waitForSelector('#project-list')
        await clickFlowButton(page, 'Done') // step 3: "Project created!"
        log.push('created project')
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
