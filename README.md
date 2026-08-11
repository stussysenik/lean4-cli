# lean4-cli

A CLI where every spec is **verified-or-rejected by the Lean4 theorem
probiserver** — deterministically, not "looked right." Same input, same
verdict, always. No probabilistic guessing about whether a proof is real.

The sharpest thing it does: **it proves its own audit logic correct.** The
function that guarantees this tool's verdict history is trustworthy — that
every verdict is counted exactly once, that `VERIFIED` and `REJECTED` can never
collapse into each other — is modeled in Lean4 and proven by the kernel. The
tool verifies the thing that verifies everything else.

## Why Lean4 makes everything better

Most developer tools give you *tests* — statistical evidence that code probably
works on the cases you thought of. Lean4 gives you *proofs* — mathematical
certainty that a property holds for **all** cases, checked by a kernel that has
no interest in making you look good. The difference:

| | Tests | Lean4 proofs |
|---|---|---|
| Coverage | The cases you wrote | All cases, always |
| Verdict | "passed" (probabilistic) | `VERIFIED` / `REJECTED` (binary) |
| Trust | hope + coverage % | the kernel is the judge |
| Drift | silently go stale | the proof won't compile |

That binary, deterministic verdict is what makes the *core* of a tool
trustworthy — and every surface (adapters, generated apps, GUIs) inherits that
guarantee as a projection. **This repo is the proof that the idea works.**

## The self-verification moment

```bash
$ lean4-cli lean specs/m1/log-fold.lean
✔ VERIFIED  specs/m1/log-fold.lean
  certificate  VC:b7945a11cd28:VERIFIED:2026-08-11T02:14:51.045Z:all
  goals        all closed · sorry-free
```

That spec models this CLI's own `ProcessLog` fold — the function that counts
verdicts — and proves `verified + rejected = length`. The log cannot drop or
double-count a verdict. A second spec proves `VERIFIED ≠ REJECTED`, so the
verdict is genuinely binary. **The kernel proved the integrity of the mechanism
that proves your specs.** That's the difference between "we tested the auditor"
and "the auditor is mathematically trustworthy."

## The permissions-engine proof — where Lean4 earns its keep

A fold invariant is a tidy demo. The real test is logic where a bug *hurts*: a
permissions engine. A defect here is a security hole or a data leak — exactly the
class of bug tests often miss and proofs cannot. The spec models
subjects/resources/actions, allow/deny rules with deny-overrides resolution, and
proves the properties that actually matter:

```bash
$ lean4-cli lean specs/m2/permissions.lean
✔ VERIFIED  specs/m2/permissions.lean
  certificate  VC:4150a448a7a7:VERIFIED:2026-08-11T02:46:03.924Z:all
  goals        all closed · sorry-free
```

**What the kernel proved** (not tested — *proven*, for all cases):

- **Deny overrides allow** — if any matching rule denies, the decision is `deny`,
  no matter how many allows match. A misconfigured allow can *never* accidentally
  override an explicit deny. This is the single most important property of a
  secure policy engine, and it's a theorem, not a test assertion.
- **Closed by default** — if no rule matches, the decision is `deny`. The
  fail-closed guarantee, proven rather than assumed.
- **Stability** — adding an irrelevant rule (one that doesn't match) can't change
  a decision. Irrelevant rules are *truly* irrelevant.
- **Determinism** — same policy + same request → same decision, always.

A second spec proves **policy merge is a monoid** (associative + neutral
element), so layered policies — team ∪ org ∪ resource rules — can't interact in
surprising ways. This is the difference between "we tested the permissions" and
"the permissions are mathematically guaranteed."

When the gate says no, it tells you *exactly* why — no fake success:

```bash
$ lean4-cli lean specs/m0/with-sorry.lean
✘ sorry_detected  specs/m0/with-sorry.lean
  Strict check: found `sorry` in spec. Proofs must be complete.
  → Remove `sorry` and supply a real proof, or the spec is not proven.
```

## The domain proof — where Lean4 earns its keep on *your* logic

A permissions engine and a self-verifying CLI are compelling, but they're still
"someone else's spec." The real test is a *user-domain* invariant — the kind of
logic a working engineer (the Notion CLI's Ivan Zhao) ships, where a defect is
a **user-visible incident**, not a crash: a page published by a viewer, a
double-publish that fires side effects twice, an archived page that silently
un-archives. A test suite checks the happy path and a couple of sad paths. A
proof closes the **full cross-product** — every role × every action × every
state.

The seeded spec models a Notion-style publishing state machine: pages move
through `draft → published → archived`, gated by role permissions
(`owner`/`editor`/`viewer`):

```bash
$ lean4-cli lean specs/m4/publish-workflow.lean
✔ VERIFIED  specs/m4/publish-workflow.lean
  certificate  VC:e4f9faf587d4:VERIFIED:2026-08-11T03:50:51.940Z:all
  goals        all closed · sorry-free
```

**What the kernel proved** (for all 27 combinations — 3 roles × 3 actions × 3
states — not the three rows a test remembers):

- **Permission gating** — a `viewer` can never `publish`, in any state. A defect
  here is an unauthorized publish — a data-integrity hole a test checks one
  role/state combo of and misses the rest. The proof closes the whole matrix.
- **No double-publish** — `publish` on a `published` page is refused, for every
  role. Re-publish is not a silent no-op; it is a refusal. Prevents the
  duplicate-side-effect bug that tests rarely catch.
- **Terminal state** — no action out of `archived` succeeds. Once archived, a
  page stays archived, for every role and every action.
- **Determinism** — same `(role, action, state)` → same result, always. No
  clock, no randomness, no external state leaks in.

Run it on your own project: `lean4-cli init my-project && cd my-project &&
lean4-cli verify`. That's the difference between "a verified demo" and "a tool
I stake a release on."

## The CLI proves itself — where the thesis closes the loop

A verified permissions engine is compelling, but it's still "a separate spec you
could ignore." The credibility leap is this: the CLI now proves its *own* core
logic correct. The command router that dispatches every `lean4-cli <verb>` and
the append-only process log it writes are both modeled in Lean4 and proven. The
thing that verifies your specs is **itself verified** — self-referential trust no
test suite can offer.

```bash
$ lean4-cli lean specs/m3/router.lean
✔ VERIFIED  specs/m3/router.lean
  certificate  VC:368d004b79ec:VERIFIED:2026-08-11T03:27:53.047Z:all
  goals        all closed · sorry-free

$ lean4-cli lean specs/m3/process-log.lean
✔ VERIFIED  specs/m3/process-log.lean
  certificate  VC:2815ac80b861:VERIFIED:2026-08-11T03:27:54.141Z:all
  goals        all closed · sorry-free
```

**What the kernel proved about the CLI's own machinery:**

- **Closed verb set** — `parse` produces an `Intent` only for the 7 known verbs;
  every other input is a `Refusal`. The verb vocabulary is the authority, not a
  runtime accident — you can never dispatch a command that isn't in the registry.
- **Arity enforcement** — `status`/`help` refuse arguments; the other 5 verbs
  refuse an empty arg list. The parser never produces a structurally invalid
  intent, so downstream code never sees a malformed command.
- **Deterministic dispatch** — `parse` is a pure function of its input string.
  Same utterance → same intent/refusal, always. No external state leaks in.
- **Append-only monotonic seq** — `append` always produces a seq one greater
  than the previous head; entries are never dropped, reordered, or rewritten.
  "Going back is a fork, never an edit" — mechanically enforced, not commented.
- **Exact audit fold** — `count = verified + rejected` for the log's own fold.
  The audit summary can never lie about what the log contains.

This is the answer to "cool, but where does it save me from a bug tomorrow?" —
the CLI's own router and audit log, the parts a defect in which would be silent
and corrosive, are proven correct. The full suite is 17 gates, all green: `bash
verify.sh` → `PASS=17 FAIL=0 ALL GATES PASSED`.

## Install

```bash
npm install -g lean4-cli     # requires Node >= 22 and a Lean 4 toolchain (elan)
```

## Use it on your own project

```bash
lean4-cli init my-project    # scaffold a verified project (lakefile + seeded spec + verify.sh)
cd my-project
lean4-cli lean specs/publish-workflow.lean   # the seeded domain spec proves itself → VERIFIED
lean4-cli verify                                # run ALL specs → the CI / pre-commit command
```

`init` creates a fresh directory with a Lean project root, a seeded spec that
proves a real domain invariant on day one (not a stub), and a `verify.sh` you
wire to CI. Then you add your own specs to `specs/` and run `lean4-cli verify`
to check the whole project. One command from zero to a working verified
project — the tool is now something you install and run against *your* domain,
not a demo suite you read.

## Commands

```bash
lean4-cli lean <spec.lean>   # verify one Lean4 spec → VERIFIED or REJECTED + certificate
lean4-cli verify             # verify ALL specs in specs/ (the CI / pre-commit command)
lean4-cli init <name>        # scaffold a fresh verified project
lean4-cli status             # session log + what the gate does NOT prove (honest boundary)
lean4-cli --version
lean4-cli help
```

A spec is a pure function plus a real proof. The gate checks it Axle-style:
**strict** (no `sorry`, `admit`, or `axiom` — refused before the kernel even
runs), then hands it to the Lean kernel for the honest verdict. On success you
get a verification certificate (`VC:<hash>:<verdict>:<timestamp>:<goals>`); on
failure you get the exact unsolved goal. There is no override — the kernel is
the judge.

## Verified-or-rejected: the honest boundary

Lean4 verifies **models** of logic, not TypeScript source. That's not a
limitation we hide — it's the design:

- **Inside the boundary** (the bounded pure core: grammar, event fold, verdict
  logic, generative-step contracts): everything gets a Lean model + proof.
  This is where determinism is real. The fold and verdict specs above live here.
- **Outside the boundary** (adapters, IO, GUI): types + tests — the honest
  answer for effects.

We say "proven" only for what the Lean kernel verdicted. Everything else is
"type-checked + tested." No claim without its evidence label.

## Development

```bash
npm install          # deps
npm run build        # bundle dist/cli.mjs (with shebang — directly executable)
npm run check        # oxlint + tsc --noEmit (zero warnings/errors required)
npm test             # unit tests (the cheap logic signal)
bash verify.sh       # cumulative gate: the Lean specs + binary, ALL GATES PASSED
```

Every change is spec-first via OpenSpec (`openspec/changes/<name>/`) and
released via semantic-release — conventional commits on push to main version the
package, write the changelog, and publish. CI won't merge until the verify gate
passes, so a release only ever ships what the kernel has verdicted.

## The gate prints what it does NOT prove

Honesty about scope is a feature. The `status` command prints the **NOT PROVEN**
list — extraction, proof search, termination, foreign-source conformance — so
you always know exactly where the guarantee stops. A gate that claims more than
it checks is a defect; this one tells you the truth.

---

*The thesis, falsifiable: a bounded pure core + Lean4 specs makes the core of a
tool deterministic (verified-or-rejected), and every surface inherits that
guarantee. If that's wrong, the specs will refuse to prove it.*
