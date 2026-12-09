import { useEffect, useState } from 'react'
import { navigate, usePath } from './router'
import { getUser, logout } from './session'
import type { User } from './session'
import { Login } from './pages/Login'
import { Dashboard } from './pages/Dashboard'
import { NewProject } from './pages/NewProject'
import { Team } from './pages/Team'
import { identifyUser, initAnalytics, resetAnalytics, trackEvent } from './analytics'
import './App.css'

initAnalytics() // runs once, when the app first loads

export default function App() {
  const path = usePath()
  const [user, setUser] = useState<User | null>(getUser())
  const [projects, setProjects] = useState<string[]>([])

  // Logged out? Always go to /login. Logged in but on /login or an unknown URL? Go to the dashboard.
  useEffect(() => {
    if (!user && path !== '/login') navigate('/login')
    // Any URL we don't know (like /projects) also goes to the dashboard,
    // so the address bar always matches the page you see.
    const known = ['/dashboard', '/projects/new', '/team']
    if (user && !known.includes(path)) navigate('/dashboard')
  }, [user, path])

  // Tell Userflow who is signed in (on page load and right after login).
  useEffect(() => {
    if (user) identifyUser(user)
  }, [user])

  function handleLogout() {
    resetAnalytics()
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
        <NewProject
          onCreate={(name) => {
            setProjects([...projects, name])
            trackEvent('project_created', { project_count: projects.length + 1 })
          }}
        />
      ) : path === '/team' ? (
        <Team onInvite={() => trackEvent('teammate_invited')} />
      ) : (
        <Dashboard user={user} projects={projects} />
      )}
    </>
  )
}
