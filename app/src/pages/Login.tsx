import { useState } from 'react'
import type { FormEvent } from 'react'
import { navigate } from '../router'
import { saveUser } from '../session'
import type { Role, User } from '../session'

export function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Role>('admin')

  function handleSubmit(e: FormEvent) {
    e.preventDefault() // stop the browser's default full-page form submit
    const user: User = {
      // Same email = same user id, so re-logging in doesn't create a new user.
      id: 'user_' + email.trim().toLowerCase(),
      name,
      email,
      role,
      signedUpAt: new Date().toISOString(),
    }
    saveUser(user)
    onLogin(user)
    navigate('/dashboard')
  }

  return (
    <main className="card narrow">
      <h1>TaskNest</h1>
      <p className="muted">Plan projects with your team.</p>
      <form onSubmit={handleSubmit}>
        <label>
          Name
          <input id="login-name" value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label>
          Email
          <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Role
          <select id="login-role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
            <option value="admin">Admin</option>
            <option value="member">Member</option>
          </select>
        </label>
        <button id="login-submit" type="submit">Sign in</button>
      </form>
    </main>
  )
}
