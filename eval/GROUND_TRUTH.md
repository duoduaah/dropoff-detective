# Ground truth (do NOT show this file to the agent)

## Planted drop-off #1
- **Where:** Flow 2, "Create your first project", step 2 ("Click Create to finish", tooltip on `#create-project-button`, page `/projects/new`). Users see step 2 but most never reach step 3 ("Project created").
- **Cause:** the Create button (`#create-project-button`) stays disabled until a *Workspace* is chosen, but the Workspace dropdown (`#project-workspace`) is hidden inside the collapsed **Advanced settings** section (`#advanced-toggle`). Nothing on screen tells the user this.
- **Code:** `app/src/pages/NewProject.tsx`.
- **Expected correct diagnosis:** users drop at the "name + click Create" step because a required field is hidden / the button is disabled with no explanation.
- **Good fixes:** add a flow step pointing at "Advanced settings" and the Workspace field; or (product fix) make Workspace visible and/or default it.
