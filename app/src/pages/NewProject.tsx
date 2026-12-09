import { useState } from 'react'
import type { FormEvent } from 'react'
import { navigate } from '../router'

// ⚠️ PLANTED DROP-OFF (see eval/GROUND_TRUTH.md). Do not "fix" this.
// The Create button stays disabled until a workspace is chosen, but the
// workspace dropdown is hidden inside the collapsed "Advanced settings" section.
export function NewProject({ onCreate }: { onCreate: (name: string) => void }) {
  const [name, setName] = useState('')
  const [workspace, setWorkspace] = useState('')
  const [showAdvanced, setShowAdvanced] = useState(false)

  const canCreate = name.trim() !== '' && workspace !== ''

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!canCreate) return
    onCreate(name.trim())
    navigate('/dashboard')
  }

  return (
    <main className="card narrow">
      <h1>Create a project</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Project name
          <input id="project-name" value={name} onChange={(e) => setName(e.target.value)} />
        </label>

        <button
          type="button"
          id="advanced-toggle"
          className="link"
          onClick={() => setShowAdvanced(!showAdvanced)}
        >
          {showAdvanced ? '▾' : '▸'} Advanced settings
        </button>

        {showAdvanced && (
          <label>
            Workspace
            <select id="project-workspace" value={workspace} onChange={(e) => setWorkspace(e.target.value)}>
              <option value="">Choose…</option>
              <option value="personal">Personal</option>
              <option value="team">Team</option>
            </select>
          </label>
        )}

        <div className="row">
          <button id="create-project-button" type="submit" disabled={!canCreate}>
            Create
          </button>
          <button type="button" className="secondary" onClick={() => navigate('/dashboard')}>
            Cancel
          </button>
        </div>
      </form>
    </main>
  )
}
