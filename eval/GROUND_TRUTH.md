# Ground truth (do NOT show this file to the agent)

## Planted drop-off #1
- **Where:** Flow 2, "Create your first project", step 2 ("Click Create to finish", tooltip on `#create-project-button`, page `/projects/new`). Users see step 2 but most never reach step 3 ("Project created").
- **Cause:** the Create button (`#create-project-button`) stays disabled until a *Workspace* is chosen, but the Workspace dropdown (`#project-workspace`) is hidden inside the collapsed **Advanced settings** section (`#advanced-toggle`). Nothing on screen tells the user this.
- **Code:** `app/src/pages/NewProject.tsx`.
- **Expected correct diagnosis:** users drop at the "name + click Create" step because a required field is hidden / the button is disabled with no explanation.
- **Good fixes:** add a flow step pointing at "Advanced settings" and the Workspace field; or (product fix) make Workspace visible and/or default it.

## Simulation run used for the demo
- Run `mxgeofag` (2026-12-09), 60 simulated users, `P.findAdvancedSettings = 0.2`.
- Flow 2 "Create your first project" Step funnel: **51 → 51 → 14**. Everyone who starts reaches step 2; only 27% reach step 3; **37 of 51 (73%) drop at step 2 "Click create to finish"**.
- Expected agent answer: worst drop-off = Flow 2, step 2 (~73% lost), cause = Workspace field hidden in collapsed Advanced settings, so Create is disabled with no explanation.
- History: two earlier runs were invalid (the script clicked a leftover "Next" button from Flow 1's iframe, so Flow 2 never advanced past step 1). A third issue was step 1's Next button not being linked to step 2 in the Builder. Those Flow 2 copies were archived.
