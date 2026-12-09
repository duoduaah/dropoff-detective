import { navigate } from '../router'
import type { User } from '../session'

export function Dashboard({ user, projects }: { user: User; projects: string[] }) {
  return (
    <main className="card">
      <h1>Welcome, {user.name}</h1>
      {projects.length === 0 ? (
        <p className="muted" id="empty-state">You don't have any projects yet.</p>
      ) : (
        <ul id="project-list">
          {projects.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      <div className="row">
        <button id="new-project-button" onClick={() => navigate('/projects/new')}>
          New project
        </button>
        <button id="team-button" className="secondary" onClick={() => navigate('/team')}>
          Invite teammates
        </button>
      </div>
    </main>
  )
}
