import { useEffect, useState } from 'react'
import { navigate, usePath } from './router'
import { getUser, logout } from './session'
import type { User } from './session'
import { Login } from './pages/Login'
import { Dashboard } from './pages/Dashboard'
import { NewProject } from './pages/NewProject'
import { Team } from './pages/Team'
import './App.css'

export default function App() {
  const path = usePath()
  const [user, setUser] = useState<User | null>(getUser())
  const [projects, setProjects] = useState<string[]>([])

  // Logged out? Always go to /login. Logged in and on /login or "/"? Go to the dashboard.
  useEffect(() => {
    if (!user && path !== '/login') navigate('/login')
    if (user && (path === '/login' || path === '/')) navigate('/dashboard')
  }, [user, path])

  // Later (next step): Userflow.js identify() and track() calls go in here.

  function handleLogout() {
    logout()
    setUser(null)
    setProjects([])
  }

  if (!user) return <Login onLogin={setUser} />

  return (
    <>
      <header>
        <strong>TaskNest</strong>
        <span className="muted">
          {user.email} ({user.role})
        </span>
        <button id="logout-button" className="link" onClick={handleLogout}>
          Log out
        </button>
      </header>
      {path === '/projects/new' ? (
        <NewProject onCreate={(name) => setProjects([...projects, name])} />
      ) : path === '/team' ? (
        <Team onInvite={() => {}} />
      ) : (
        <Dashboard user={user} projects={projects} />
      )}
    </>
  )
}
