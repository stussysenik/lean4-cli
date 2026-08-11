# M0 — Verified Pulse

## Why
The thesis of this repo is that a bounded pure core + Lean4 specs makes the
*core* of code generation deterministic. Before building code-gen, changes, or
GUI, we must prove the Lean4 gate itself works end-to-end on a real machine
with a real spec. M0 is that proof.

## What
`v lean <spec.lean>` — a CLI verb that:
1. Takes a Lean4 spec of a pure function.
2. Spawns `lean --server`, typechecks, proves (strict: no `sorry`/axioms).
3. On success → prints a **verification certificate** (hash of spec+verdict+goals).
4. On failure → prints the **exact goal/diagnostic that failed**. No fake success.
5. Appends the result to the append-only process log; gate prints `NOT PROVEN`.

## Non-goals (this slice does NOT do)
- Code extraction to C/OCaml (phase 2+).
- Proof search / Pantograph (only if needed).
- GUI (phase 4+).
- Gating generative code steps (phase 3+). M0 proves the *gate*; later phases *use* it.
- Verifying TS/Haxe source directly (honest boundary — Lean verifies models).

## Falsifiable gate
M0 is proven when, on this machine:
- A correct spec (`List.length` by recursion, proved) → `VERIFIED` + certificate.
- A spec with `sorry` → `REJECTED` + the `sorry` diagnostic. (Proves strictness.)
- A spec with a false theorem → `REJECTED` + the unsolved goal. (Proves honesty.)
- The process log grows by exactly one entry; a second run with the same input is idempotent in verdict (determinism).
