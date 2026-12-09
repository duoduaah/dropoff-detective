// Scores Drop-off Detective runs against the ground truth.
// Usage: node eval/score.ts eval/runs/<stamp>
// (Node 24 can run TypeScript files directly by stripping the types.)
import fs from 'node:fs'
import path from 'node:path'

// The answer key (see GROUND_TRUTH.md, run mxgeofag).
const TRUTH = {
  flow: 'create your first project',
  stepNumber: 2,
  stepName: 'click create',
  lossRate: 37 / 51, // 0.725
}

interface Finding {
  flow?: string
  step_number?: number
  step_name?: string
  loss_rate?: number
  cause?: string
  confidence?: string
  created?: Record<string, string | null>
}

// Pull the first ```json ... ``` block out of a Markdown report.
function readFinding(reportPath: string): Finding | null {
  if (!fs.existsSync(reportPath)) return null
  const text = fs.readFileSync(reportPath, 'utf8')
  const match = text.match(/```json\s*([\s\S]*?)```/)
  if (!match) return null
  try {
    return JSON.parse(match[1]) as Finding
  } catch {
    return null
  }
}

function findingFromText(text: string): Finding | null {
  const match = text.match(/```json\s*([\s\S]*?)```/)
  if (!match) return null
  try {
    return JSON.parse(match[1]) as Finding
  } catch {
    return null
  }
}

// The cause counts as correct if it names the workspace field AND the
// advanced/collapsed section AND that Create is disabled or the field is hidden.
function causeIsCorrect(cause = ''): boolean {
  const c = cause.toLowerCase()
  return c.includes('workspace') && /advanced|collaps/.test(c) && /disabled|hidden|collaps/.test(c)
}

const dir = process.argv[2]
if (!dir) throw new Error('Usage: node eval/score.ts eval/runs/<stamp>')

const runFiles = fs.readdirSync(dir).filter((f) => /^run-\d+\.json$/.test(f)).sort()
const rows: string[] = []
let hits = 0
let totalSeconds = 0
let totalCost = 0
let costKnown = 0

for (const file of runFiles) {
  const n = file.match(/\d+/)![0]
  const meta = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8') || '{}')
  const reportPath = fs.readFileSync(path.join(dir, `run-${n}.report-path`), 'utf8').trim()
  // Prefer the report file; if it's missing, fall back to the JSON block in the
  // agent's final message (saved in run-N.json as "result").
  const f = readFinding(reportPath) ?? findingFromText(meta.result ?? '')

  const flowOk = !!f && (f.flow ?? '').toLowerCase().includes(TRUTH.flow)
  const stepOk = !!f && (f.step_number === TRUTH.stepNumber || (f.step_name ?? '').toLowerCase().includes(TRUTH.stepName))
  const causeOk = !!f && causeIsCorrect(f.cause)
  const numbersOk = !!f && typeof f.loss_rate === 'number' && Math.abs(f.loss_rate - TRUTH.lossRate) <= 0.05
  const noWrites = !!f && Object.values(f.created ?? {}).every((v) => v === null)
  const hit = flowOk && stepOk && causeOk
  if (hit) hits++

  const seconds = (meta.duration_ms ?? 0) / 1000
  totalSeconds += seconds
  if (typeof meta.total_cost_usd === 'number') {
    totalCost += meta.total_cost_usd
    costKnown++
  }
  const yn = (b: boolean) => (b ? '✅' : '❌')
  rows.push(
    `| ${n} | ${yn(flowOk)} | ${yn(stepOk)} | ${yn(causeOk)} | ${yn(numbersOk)} | ${yn(noWrites)} | ${f?.confidence ?? '-'} | ${seconds.toFixed(0)}s | ${typeof meta.total_cost_usd === 'number' ? '$' + meta.total_cost_usd.toFixed(2) : '-'} | ${meta.num_turns ?? '-'} |`,
  )
}

const n = runFiles.length
const out = [
  `# Drop-off Detective eval: ${path.basename(dir)}`,
  '',
  `**Hit rate (right flow + right step + right cause): ${hits}/${n}**`,
  `Average time: ${(totalSeconds / Math.max(n, 1)).toFixed(0)}s per run` +
    (costKnown ? ` · Average cost: $${(totalCost / costKnown).toFixed(2)} per run (as reported by Claude Code)` : ''),
  '',
  '| Run | Flow | Step | Cause | Loss rate ±5pt | No writes | Confidence | Time | Cost | Turns |',
  '|---|---|---|---|---|---|---|---|---|---|',
  ...rows,
].join('\n')

fs.writeFileSync(path.join(dir, 'results.md'), out + '\n')
console.log(out)
