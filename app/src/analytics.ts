import userflow from 'userflow.js'
import type { User } from './session'

// All Userflow.js calls live in this one file, so the rest of the app
// never talks to Userflow directly. Easy to find, easy to change.

// Vite only exposes env variables that start with VITE_ to browser code.
const token = import.meta.env.VITE_USERFLOW_TOKEN as string | undefined

let started = false

export function initAnalytics() {
  if (started) return
  if (!token) {
    console.warn('VITE_USERFLOW_TOKEN is not set: Userflow is disabled. See app/.env.example')
    return
  }
  userflow.init(token)
  started = true
}

// Userflow's docs: call identify on every page load where a user is signed in.
export function identifyUser(user: User) {
  if (!started) return
  userflow.identify(user.id, {
    name: user.name,
    email: user.email,
    signed_up_at: user.signedUpAt,
    role: user.role,
    plan: 'trial',
  })
}

// Record something the user did, e.g. trackEvent('project_created').
export function trackEvent(name: string, attributes?: Record<string, string | number | boolean>) {
  if (!started) return
  userflow.track(name, attributes)
}

// Call on sign-out: Userflow forgets the current user and hides its content.
export function resetAnalytics() {
  if (!started) return
  userflow.reset()
}
