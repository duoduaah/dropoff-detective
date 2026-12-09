#!/usr/bin/env bash
# Runs the Drop-off Detective several times without a human (read-only mode),
# saves each run's timing/cost and report, then scores them against the answer key.
# Usage (from the project root):  bash eval/run-eval.sh        (5 runs)
#                                 RUNS=1 bash eval/run-eval.sh (quick test)
set -uo pipefail
cd "$(dirname "$0")/.."

RUNS=${RUNS:-5}
STAMP=$(date +%Y%m%d-%H%M)
OUT="eval/runs/$STAMP"
mkdir -p "$OUT"

for i in $(seq 1 "$RUNS"); do
  REPORT="agent/runs/eval-$STAMP-run$i.md"
  echo "Run $i/$RUNS -> $REPORT"
  # -p = headless (no chat), json = machine-readable result with duration and cost.
  # Bash is switched off for eval runs; writes are impossible anyway because
  # headless mode can't show the approval prompts that settings.json requires.
  claude -p "/dropoff-detective read-only report=$REPORT" \
    --output-format json \
    --disallowedTools "Bash" \
    > "$OUT/run-$i.json" || echo "  (run $i exited with an error)"
  echo "$REPORT" > "$OUT/run-$i.report-path"
done

node eval/score.ts "$OUT"
