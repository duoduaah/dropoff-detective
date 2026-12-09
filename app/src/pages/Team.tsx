import { useState } from 'react'
import type { FormEvent } from 'react'
import { navigate } from '../router'

export function Team({ onInvite }: { onInvite: (email: string) => void }) {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    onInvite(email)
    setSent(true)
    setEmail('')
  }

  return (
    <main className="card narrow">
      <h1>Invite a teammate</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Teammate's email
          <input id="invite-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <button id="invite-submit" type="submit">Send invite</button>
      </form>
      {sent && <p id="invite-sent">Invite sent!</p>}
      <button className="link" onClick={() => navigate('/dashboard')}>← Back to dashboard</button>
    </main>
  )
}
