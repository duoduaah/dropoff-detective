# The two Userflow flows

Built by hand in the Userflow Builder. The simulation (`simulate/simulate.ts`) finds each step by the start of its text, so keep these openings if you rebuild them.

## Flow 1: "Welcome to TaskNest"
- **Starts:** automatically when Current page (URL) matches `/dashboard`.
- **Step 1** (modal): text starts with "Welcome to TaskNest", button **Next** linked to step 2.
- **Step 2** (tooltip on `#new-project-button`): text starts with "Start here", button **Got it** with the Dismiss action.

## Flow 2: "Create your first project"
- **Starts:** automatically when Current page (URL) matches `/projects/new`.
- **Step 1:** text starts with "Give your project", button **Next** linked to step 2. (Check the link in the Builder. An unlinked Next stalls the flow without any error.)
- **Step 2** (tooltip on `#create-project-button`, picked with a manual CSS selector): text starts with "Click Create". Trigger: Element is present `#project-list` → go to step 3.
- **Step 3:** text starts with "Project created", button **Done**.

Publish both flows before running the simulation.
