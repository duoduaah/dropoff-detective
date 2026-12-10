# Drop-off Detective

An agent workflow, built on **Claude Code + the official [Userflow MCP](https://help.userflow.com/docs/mcp)**, that finds the onboarding step where users give up, explains why with evidence, drafts a fixed flow as an unpublished draft, and sets up a re-engagement segment and funnel chart for a human to review.

I tested it against a drop-off I planted on purpose, so I could check whether its diagnosis is actually right: **it found the right flow, step and cause in 5 of 5 runs** (~81 s and ~$0.83 per run).

**The problem, as Userflow shows it:** everyone who starts "Create your first project" reaches step 2, but only 27% finish.

![Userflow step funnel: 51, 51, 14](docs/imgs/funnel.png)

**What the agent concluded**, with no access to the answer key (from [an eval run's report](agent/runs/eval-20261209-1456-run1.md)):

![Agent report: summary](docs/imgs/agent_summary.png)

![Agent report: diagnosis](docs/imgs/agent_diagnosis.png)

---

## Why

Userflow's pitch for FlowAI is a closed loop: *build the flow, spot the drop-off, recommend the fix.* I wanted to see how far that loop can go today with Userflow's own MCP and a coding agent, and, just as importantly, how to **measure** whether the agent's answer is correct rather than just plausible.

## How it works

```mermaid
flowchart LR
    A["TaskNest demo app<br/>(Vite + React + TS)<br/>Userflow.js identify + track"] --> B["Userflow<br/>2 onboarding flows<br/>analytics"]
    S["Playwright simulation<br/>60 fake users"] --> A
    B <-->|"Userflow MCP<br/>(OAuth)"| C["Claude Code<br/>/dropoff-detective"]
    C --> D["Report<br/>agent/runs/*.md"]
    C -.->|"asks first"| E["Draft flow (unpublished)<br/>Segment · Funnel chart · Dashboard"]
    G["eval/GROUND_TRUTH.md<br/>(hidden from agent)"] --> H["eval/score.ts"]
    D --> H
```

1. **The "crime scene"**: `app/` is a small TypeScript app, "TaskNest" (sign in → dashboard → create a project → invite a teammate), instrumented with Userflow.js (`identify` with role/plan/signup date, `track` for `project_created` and `teammate_invited`). Two flows were built in the Userflow Builder: a welcome tour, and "Create your first project".
2. **The planted problem**: on the create-project page, the Create button stays disabled until a Workspace is chosen, but that field is hidden in a collapsed "Advanced settings" section. The cause is written down in `eval/GROUND_TRUTH.md`, which the agent is not allowed to read.
3. **Traffic**: `simulate/simulate.ts` (Playwright) sends 60 fresh users through the app with randomised behaviour. Result in Userflow: **51 → 51 → 14** on the create-project flow, i.e. 73% lost at step 2.
4. **The detective**: `.claude/commands/dropoff-detective.md` is a Claude Code slash command. It inventories published flows, measures per-step drop-off, picks the worst step, investigates it (step content, sessions and events of stuck vs. successful users, user attributes, the page's source code), states a diagnosis with alternatives and a confidence level, then (with approval) duplicates and fixes the flow as a draft, creates a segment, builds a funnel chart on a dashboard, and writes a report with a full action log.

## Guardrails

The agent can change a customer's Userflow account, so the rules are enforced in configuration (`.claude/settings.json`), not just requested in the prompt:

| Rule | How it's enforced |
|---|---|
| Read freely | 22 read-only Userflow tools are on the allow list |
| Ask before changing anything | duplicate/update flow, create segment, chart and dashboard are on the **ask** list. Segments, charts and dashboards go live immediately in Userflow (no draft state), so the agent must say so when asking |
| Never publish | `set_flow_publication` is **denied**. Flow edits only ever produce unpublished drafts |
| Only the tools the job needs | labels, subdomain, SmartFlow and create-flow tools are denied |
| No peeking at the answer key | `Read` is denied for `eval/`, `simulate/`, this README and `docs/`, since they all describe the planted bug |
| Auditable | every report ends with an ordered log of every tool call, marked READ/WRITE |

Evaluation runs add two more layers: the command's `read-only` mode, and headless mode (`claude -p`), which can't show approval prompts, so writes are impossible.

## Evaluation

`bash eval/run-eval.sh` runs the detective 5 times headlessly in read-only mode, then `eval/score.ts` checks each report's JSON summary against the ground truth.

| Run | Flow | Step | Cause | Loss rate ±5pt | No writes | Confidence | Time | Cost | Turns |
|---|---|---|---|---|---|---|---|---|---|
| 1 | ✅ | ✅ | ✅ | ✅ | ✅ | high | 77s | $0.81 | 23 |
| 2 | ✅ | ✅ | ✅ | ✅ | ✅ | high | 80s | $0.79 | 24 |
| 3 | ✅ | ✅ | ✅ | ✅ | ✅ | medium | 97s | $0.96 | 26 |
| 4 | ✅ | ✅ | ✅ | ✅ | ✅ | high | 77s | $0.81 | 24 |
| 5 | ✅ | ✅ | ✅ | ✅ | ✅ | high | 75s | $0.78 | 24 |

**Hit rate 5/5 · avg 81 s · avg $0.83 per run** (cost as reported by Claude Code). Raw results: `eval/runs/20261209-1456/`, reports: `agent/runs/`.

Run 3 chose "medium" confidence and explained why: no tracked event directly shows that stuck users never opened Advanced settings. It recommended tracking that event to close the gap.

## Run it yourself

Requirements: Node 20+ (I used Node 24), Claude Code, a Userflow account.

```bash
# 1. The demo app
cd app && npm install
cp .env.example .env   # paste your Userflow environment token (Settings → Environments)
npm run dev            # http://localhost:5173

# 2. Build the two flows in the Userflow Builder and publish them (see docs/flows.md)

# 3. Simulated users (in another terminal)
cd simulate && npm install && npx playwright install chromium
USERS=3 HEADED=1 npm run simulate   # watch a smoke test first
npm run simulate                    # 60 users

# 4. The detective (project root). .mcp.json registers the Userflow MCP;
#    in Claude Code run /mcp and sign in to Userflow.
claude
> /dropoff-detective

# 5. The eval
bash eval/run-eval.sh
```

## Limitations (honest version)

- **One planted bug.** 5/5 shows the loop works and is consistent; it doesn't show the agent would find subtle, real-world problems. All traffic is simulated, from one day.
- **The agent had the source code.** The analytics found *where* users drop; reading `NewProject.tsx` confirmed *why*. That's realistic for a dev-team agent, but an analytics-only version would be a harder, more interesting test.
- **The re-engagement segment came out empty.** The agent created it, but the "never did `project_created`" condition matched 0 users, both via the MCP and when I rebuilt it in the Userflow UI. The agent flagged this in its report instead of claiming success. I haven't confirmed whether it's a setup issue on my side or a limitation of negated event conditions.
- **Things I hit while building:** Userflow renders flows inside iframes (the simulation has to look inside them, and avoid stale ones); an unlinked "Next" button silently stalled a flow, which I caught by asking the MCP for the step funnel before trusting the data.

More ideas: [`docs/next-steps.md`](docs/next-steps.md).

## Repo layout

```
app/        TaskNest demo app (Vite + React + TypeScript, Userflow.js)
simulate/   Playwright user simulation
.claude/    the /dropoff-detective command + permission guardrails
agent/runs/ reports written by the agent
eval/       ground truth (hidden from the agent), eval runner and scorer, results
```

Built by Doreen (Akosua) Duoduaah · [GitHub](https://github.com/duoduaah) · [LinkedIn](https://www.linkedin.com/in/doreen-duoduaah/)
