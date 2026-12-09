// The fake "logged-in user". We keep it in localStorage so a page refresh
// doesn't log you out. There's no backend and no password: this is a demo.

export type Role = 'admin' | 'member'

export interface User {
  id: string // stable id; Userflow will use it to tell users apart
  name: string
  email: string
  role: Role
  signedUpAt: string // ISO date string, e.g. "2026-12-09T13:30:00.000Z"
}

const KEY = 'tasknest_user'

export function getUser(): User | null {
  const raw = localStorage.getItem(KEY)
  return raw ? (JSON.parse(raw) as User) : null
}

export function saveUser(user: User) {
  localStorage.setItem(KEY, JSON.stringify(user))
}

export function logout() {
  localStorage.removeItem(KEY)
}
