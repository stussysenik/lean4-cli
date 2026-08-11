# M4 — Real-Project Spec Verification Workflow

## Why
M0–M3 proved the gate works and that the CLI can verify its *own* logic — a
compelling demonstration. But every spec so far is self-referential (proving the
tool's router, log, permissions). An engineer like Ivan Zhao does not stake a
release on a demo suite; he installs a tool and runs it against *his own*
domain specs, day-to-day. Right now this is a repo you clone and read, not a
tool you `npm install -g` and point at a real project. The gap is **adoption**:
installability, an `init` scaffold, a non-toy domain example, and a `verify`
verb that runs all specs in a project. M4 closes that gap — the thing that turns
"neat verifier" into "verifier I reach for on a real codebase."

## What
A real-project workflow for the CLI, so a working engineer can install it once
and verify their own domain logic:

1. **Installability** — flip `package.json` `private: true` → `false` (the
   literal barrier to `npm install -g` / publish) and confirm the bundled binary
   installs and runs globally. The tool becomes a real installable artifact, not
   a source checkout.
2. **`init <name>` verb** — `lean4-cli init my-project` scaffolds a fresh
   verified project: a `lakefile.lean`, a `specs/` dir seeded with a real
   domain example, and a `verify.sh` that runs the gate on every spec. One
   command from zero to a working verified project.
3. **A non-toy domain spec** — a Notion-style *publishing state machine* with
   role-based permissions (draft/published/archived × owner/editor/viewer),
   proving the invariants a defect in which causes real data loss: viewers can
   never publish, no double-publish, archived-is-terminal, deterministic
   transitions. This maps to the product surface Ivan Zhao actually builds, and
   proves the class of bug a test suite checks three cases of but a proof closes
   for *all* cases.
4. **`verify` verb** — `lean4-cli verify` globs `specs/**/*.lean` and runs the
   gate on each, failing the run if any spec is REJECTED. The day-to-day CI
   command an engineer wires to a pre-commit hook or a pipeline.

## Non-goals
- Modeling the Lean kernel call itself (M0 proves the gate end-to-end; this is
  the project-workflow layer above it).
- A `lake` build integration or `leanpkg` replacement (out of scope — the gate
  spawns the `lean` kernel directly on each file, which is the honest boundary).
- Persisting the session log to disk across invocations (still in-session; a
  real factory persists it. Future delta).
- npm registry publish (requires registry auth the environment does not have;
  installability from the tarball/git is what matters for the thesis).

## Falsifiable gate
M4 is real when:
- `package.json` is not `private` and the bundled binary installs + runs
  (`npm install -g .` → `lean4-cli --version` prints the version).
- `lean4-cli init demo-project` creates a working scaffold (lakefile + seeded
  spec + verify.sh) and exits 0.
- `lean4-cli lean specs/m4/publish-workflow.lean` → VERIFIED (the domain spec's
  invariants — permission gating, no double-publish, terminal state,
  determinism — all proven by the kernel).
- `lean4-cli verify` runs every spec in `specs/` and exits 0 (all green) or
  non-zero (any REJECTED).
- `bash verify.sh` → ALL GATES PASSED (M0 + M1 + M2 + M3 + M4).
