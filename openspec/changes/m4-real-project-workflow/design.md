# M4 — Design

## The adoption gap, precisely

The `lean <spec.lean>` verb already spawns the real Lean kernel on *any* `.lean`
file (`ts/harness/lean-gate.ts` → `runLeanGate`). The gate is not the gap. The
gap is everything around the gate:

- **`private: true`** in `package.json` — blocks `npm install -g` and publish. A
  working engineer cannot install the tool; he can only read the source. This is
  the single literal barrier.
- **No entry point to a real project** — there is no command that creates a
  verified project from scratch. An engineer must hand-author a lakefile, a
  specs dir, and a verify script before the first proof. That friction kills
  adoption.
- **No non-toy domain example** — every bundled spec proves the tool's *own*
  logic (router, log, permissions). None proves a *user-domain* invariant an
  engineer actually cares about. The thesis ("Lean4 catches the bugs tests miss")
  is never demonstrated on a domain the user owns.
- **No batch verb** — `lean <file>` checks one spec. There is no `verify` that
  checks a whole project, so the tool cannot be wired to CI or a pre-commit hook.

M4 closes each of these, in the smallest way that is still honest.

## 1. Installability — flip `private`

`package.json`:
- `"private": true` → `"private": false`.
- Keep `files: ["dist/", "specs/", "README.md"]` and `engines.node >= 22`
  (already present) so the published tarball is runnable.
- Bump nothing here — semantic-release versions from conventional commits.

The bundled binary (`dist/cli.mjs`, shebang banner from esbuild) is already
directly executable and already reports its version (Gate 9). Flipping `private`
is the only change needed to make `npm install -g lean4-cli` legal.

## 2. `init <name>` — scaffold a verified project

New verb `init`, arity one-or-more (needs a project name).

`dispatchInit(name)`:
1. Resolve the target dir (`resolve(name)`). If it exists and is non-empty →
   `refusal('dir_exists', ...)` (never clobber — honest, not silent).
2. Create `<name>/` and `<name>/specs/`.
3. Write a minimal `lakefile.lean` (Lean project root — marks the spec as a
   real Lean project; `lean` kernel reads it).
4. Write `specs/publish-workflow.lean` — a copy of the bundled M4 domain spec,
   so the scaffold proves something useful on day one, not a stub.
5. Write `verify.sh` — a thin wrapper that runs `lean4-cli verify` from the
   project root (the engineer's CI entry point).
6. Print a short next-steps summary (the control/response/latency the user sees).

The scaffold content is bundled as string constants in
`ts/harness/init.ts` (data-oriented: template text is data, not logic). The
bundled `specs/m4/publish-workflow.lean` is the single source of truth; `init`
copies it, so the scaffold and the repo's own copy never diverge.

## 3. The domain spec — a publishing state machine with role permissions

This is the centerpiece. A Notion-style page lifecycle:

- **States:** `draft | published | archived` (closed union — a page is exactly
  one).
- **Roles:** `owner | editor | viewer` (closed union — a user is exactly one).
- **Actions:** `publish | unpublish | archive` (closed union).
- **Transition function** `apply(role, action, state) -> Option State`: returns
  the next state if the transition is legal, `none` if refused.

Invariants the kernel proves (not tests — *proofs*, for all cases):

1. **Permission gating** — a `viewer` can never `publish`. A viewer invoking
   publish on a draft is refused (`none`), regardless of state. A defect here is
   a data-integrity hole (unauthorized publish) — exactly the class of bug tests
   check one role/state combo of and miss the rest.
2. **No double-publish** — `publish` on a `published` page is refused. The
   publish edge is `draft → published` only; re-publishing is not a no-op, it is
   a refusal. Prevents accidental re-publish / duplicate-side-effect bugs.
3. **Terminal state** — `archive` transitions to `archived`; no action out of
   `archived` succeeds (all return `none`). Once archived, a page stays archived.
4. **Determinism** — `apply` is a pure function of `(role, action, state)`. Same
   inputs → same output, always. No external state, no clock, no randomness.

Why this spec, specifically: it maps to the product surface Ivan Zhao builds
(Notion = documents, publishing, permissions, roles). The invariants are the
ones whose violation is a *user-visible incident*, not a crash — the kind that
eludes a test suite (you test the happy path and one sad path; the proof closes
the cross-product of 3 roles × 3 actions × 3 states = 27 combinations). That is
the unmistakable Lean4 value: certainty over the full matrix, not the three
rows you remembered to test.

Faithfulness: `apply` is a pure model of the transition logic a real publishing
service implements imperatively. The spec does not model IO, the network, or the
DB — honest boundary. It models the *decision*, which is where the bug lives.

## 4. `verify` — run all specs in a project

New verb `verify`, arity zero (no args — it checks the current project).

`dispatchVerify()`:
1. Glob `specs/**/*.lean` from `process.cwd()` (Node 22 `fs.glob` — no extra
   dependency).
2. For each file, run `runLeanGate(path)` (the same kernel path as `lean`).
3. Aggregate: print each file's verdict, count pass/reject.
4. If any REJECTED → exit 1 with a summary of failures. If all VERIFIED →
   exit 0 with the count.

This is the command an engineer wires to CI / a pre-commit hook. It reuses the
exact kernel path as `lean <file>`, so `verify` is not a weaker check — it is
the same gate, batched.

##honest boundary

- `init` scaffolds files; it does not *run* the user's lake build (out of
  scope). It does run the bundled spec through the gate as part of verify.sh.
- `verify` checks specs in `cwd`; it does not recurse into nested projects or
  resolve imports across packages (honest: one project, one gate run).
- The session log remains in-memory for the `verify` invocation (future delta:
  persist to disk). The gate verdicts are real; only the cross-run transcript is
  ephemeral.

## Files touched

- `package.json` — `private` flip.
- `ts/harness/intent.ts` — add `init`, `verify` to the closed verb set + arity.
- `ts/harness/init.ts` — new module: `dispatchInit` + bundled scaffold
  templates (lakefile, verify.sh, seeded spec path).
- `ts/harness/dispatch.ts` — route `init` → `dispatchInit`; `verify` →
  `dispatchVerify`.
- `ts/harness/verify-all.ts` — new module: `dispatchVerify` (glob + batch gate).
- `specs/m4/publish-workflow.lean` — the domain spec (single source of truth;
  `init` copies this).
- `verify.sh` — add M4 gates (init scaffold + exits, domain spec VERIFIED,
  verify batch green).
- `README.md` — document `init` + `verify` + the domain example (the
  "use it on your own project" story).
- `PLAN.md` — record M4 result + new open decisions.
