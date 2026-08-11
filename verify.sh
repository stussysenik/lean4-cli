#!/usr/bin/env bash
# Cumulative gate for M0. Exits 0 only if ALL gates pass.
# Honesty rules: a gate that only passes because a sentence exists is defective.
set -euo pipefail

cd "$(dirname "$0")"

PASS=0
FAIL=0

gate() {
  local name="$1"; shift
  if "$@"; then
    PASS=$((PASS+1))
    echo "PASS  $name"
  else
    FAIL=$((FAIL+1))
    echo "FAIL  $name"
  fi
}

echo "=== M0 Verified Pulse — cumulative gate ==="

# Build the CLI bundle first.
npm run build 2>&1 | tail -1

# Gate 1: happy path → VERIFIED + certificate
gate "lean list-length → VERIFIED" \
  bash -c 'out=$(node dist/cli.mjs lean specs/m0/list-length.lean 2>&1); echo "$out"; echo "$out" | grep -qE "VERIFIED|VC:"'

# Gate 2: sorry probe → REJECTED (strictness, precheck)
gate "lean with-sorry → REJECTED (sorry_detected)" \
  bash -c 'out=$(node dist/cli.mjs lean specs/m0/with-sorry.lean 2>&1); echo "$out"; echo "$out" | grep -q "sorry_detected"'

# Gate 3: false theorem → REJECTED (honesty — kernel refuses)
gate "lean false-thm → REJECTED (lean_rejected)" \
  bash -c 'out=$(node dist/cli.mjs lean specs/m0/false-thm.lean 2>&1); echo "$out"; echo "$out" | grep -q "lean_rejected"'

# Gate 4: determinism — same spec → same verdict + spec hash on repeat.
# The certificate embeds a run timestamp (intentionally unique per run), so we
# compare the stable parts: verdict (VERIFIED) and spec hash (VC:<hash>:).
# That is the real determinism guarantee — the kernel verdict is reproducible.
gate "determinism — stable verdict + hash on repeat" \
  bash -c 'strip(){ sed "s/:VERIFIED:.*/:VERIFIED/"; }; a=$(node dist/cli.mjs lean specs/m0/list-length.lean 2>&1 | strip); b=$(node dist/cli.mjs lean specs/m0/list-length.lean 2>&1 | strip); [ "$a" = "$b" ]'

# Gate 5: status verb prints NOT PROVEN
gate "status prints NOT PROVEN" \
  bash -c 'node dist/cli.mjs status 2>&1 | grep -q "NOT PROVEN"'

# Gate 6: unknown verb → refusal
gate "unknown verb → intents_unknown" \
  bash -c 'out=$(node dist/cli.mjs fly away 2>&1); echo "$out"; echo "$out" | grep -q "intents_unknown"'

echo ""
echo "PASS=$PASS FAIL=$FAIL"
if [ "$FAIL" -eq 0 ]; then
  echo "ALL GATES PASSED"
  exit 0
else
  echo "SOME GATES FAILED"
  exit 1
fi
