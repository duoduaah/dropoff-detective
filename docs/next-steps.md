# What I'd build next at Userflow

This demo answers one question: *can an agent with the Userflow MCP find a known drop-off and explain it correctly?* On one planted bug, yes (5/5). What follows is what I'd want to learn next, roughly in order.

## 1. A harder, wider eval set
One planted bug proves the loop works, not that the diagnosis generalises. Next I'd plant several kinds of problems, each with its own ground truth:
- a tooltip pointing at an element that was renamed or moved
- confusing copy (the step asks for something the page doesn't offer)
- a flow that's simply too long, so people quit from fatigue rather than a bug
- a step that never shows for some users (wrong page rule, wrong segment)
- **no problem at all**, to check the agent can say "nothing's wrong here" instead of inventing a cause

Scoring would stay automatic (flow, step, cause, loss rate), plus a check for false alarms.

## 2. An analytics-only version
Here the agent could read the app's source code, and that's how it confirmed *why* users got stuck. Most Userflow customers won't hand an agent their codebase. I'd run the same eval with code access denied and see how far flow analytics, events and user attributes go alone. I expect it to find *where* reliably and *why* less often. Measuring that gap tells you what extra signals the product would need.

## 3. Suggest the missing tracking
In one eval run the agent dropped to "medium" confidence. It noticed there was no event showing whether stuck users ever opened Advanced settings, and it recommended tracking one. That's a useful output in its own right: when the data can't prove the cause, propose the exact `userflow.track(...)` call to add, and re-check once data arrives.

## 4. Measure whether the fix worked
Today the loop stops at "here's a draft fix for a human to review". Next I'd close it: after a person publishes the fix, the agent compares the step funnel before and after over a fixed window, and reports whether the drop-off actually improved. I'd keep the agent itself unable to publish.

## 5. Run it on a schedule, with the same guardrails
The command already runs headless (`claude -p`) in read-only mode for the eval. Run on a weekly schedule, it could check every published flow and post a short digest: worst step, change since last week, suggested fix. Any change to the account still needs a person.

## 6. Get to the bottom of the empty segment
The re-engagement segment ("signed up but never created a project") came back with 0 members, both when the agent built it through the MCP and when I rebuilt it in the UI. I didn't have time to work out whether that was my setup or how negated event conditions behave. I'd want to understand it before relying on agent-built segments.

---

Things I learned building this that I'd bring to the team: flows render in iframes, so test automation has to look inside them; a "Next" button that isn't linked fails silently; and the most useful habit was checking the step funnel through the MCP after every simulation run, before trusting any data.
