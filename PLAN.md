# LEAN4-CLI — Architecture & Execution Plan

> A Lean4-gated CLI harness for AI-assisted coding. Extends the Valoric
> visual-compiler platform (`~/Desktop/valoric` + `~/Desktop/valoric-typescript`)
> with a formal-verification layer so every generative step — spec, code,
> change, mockup — is mathematically proven within a bounded pure core, not
> just probabilistically "looked right."
>
> **Thesis (falsifiable):** a bounded pure IR + Lean4 specs can make the
> *core* of code generation deterministic (verified-or-rejected), and every
> surface (GUI, adapters, generated apps) is a projection that inherits that
> guarantee for free.

---

## 0. Substrate — what exists, what we extend

We are **not** building from scratch. Valoric is a shipping visual compiler:

| Layer | Where | Language | Role |
|---|---|---|---|
| Canonical GUI + design system | `~/Desktop/valoric` (kernel/ui/ds) | **Haxe** | The workbench, canvas, devtools |
| Document kernel, grammar, event log | `~/Desktop/valoric/core` (Rust→WASM) | Rust | `fold/merge/validate/coalesce` — the real state |
| Adapter/registry seam + CLI harness | `~/Desktop/valoric-typescript` (`ts/harness`, `ts/adapters`) | **TS (strict)** | `parseUtterance→Intent→dispatch→ProcessLog`; projects to 8 targets |
| Desktop shell | `valoric-typescript/src-tauri` | Tauri | Native wrapper |

**Valoric's load-bearing patterns we inherit intact:**
- Single router `v` + **closed verb set** (board|next|log|web|app|test|lint|pin|gate).
- **Named refusals** over exceptions (`RefusalName` closed vocab, clarifying `question`).
- **Append-only, seq-monotonic** event + process logs; pure `fold`.
- **Constructive modeling** — tagged unions, closed scalar vocabularies, invalid states unrepresentable.
- **Gates as exit-code scripts** that *must* print `NOT PROVEN` and *fail* when absent.
- **Permissions-as-policy** in `.claude/settings.json`; disk-is-memory; OpenSpec spec-first.
- **Session loss function** `L = (tokens × attempts) / units_landed_green`.
- Language separation: `sh` orchestrates, `Haxe` computes, `Ruby` scripts product thinking.

---

## 1. The Lean4 layer — honest scope (this is the load-bearing constraint)

Lean4 verifies **models** of code, not TypeScript/Haxe source. There is no Lean
semantics for TS. This is not a limitation to hide — it is the *design*.

### 1.1 What Lean4 genuinely gives us
- A **deterministic, auditable kernel**: same term → same verdict, always.
- **Pure functional programs** verified against specs whose type *is* the spec.
- **Code extraction**: Lean spec+proof → `@[export]` → C/OCaml → compiled binary. Proofs (`Prop`) are erased at extraction; only computable code remains.
- **Strict verification** (Axle-style): reject `sorry`, non-whitelisted axioms, signature mismatches — because plain `lean` *accepts* fake proofs.

### 1.2 The architecture that's real
```
┌───────────────────────────────────────────────────────────┐
│  BOUNDED PURE CORE  ← Lean4 specs + proofs live HERE      │
│  IR nodes · grammar · event fold · merge · coalesce       │
│  generative steps (spec→code→change→mockup contracts)      │
│  Every step: verified-or-rejected by Lean kernel          │
└──────────────────────────┬────────────────────────────────┘
                           │ projection (inherits guarantee)
┌──────────────────────────▼────────────────────────────────┐
│  SURFACE  ← guarded by types + tests, NOT Lean             │
│  Haxe GUI · TS adapters · React/Flutter/Svelte/Vue emits   │
│  Tauri shell · generated app runtimes                      │
└───────────────────────────────────────────────────────────┘
```
- **Inside the boundary:** everything gets a Lean model + proof. This is where determinism is real.
- **Outside the boundary:** types + tests (the honest answer for IO, effects, GUI).

### 1.3 What we do NOT claim
We do not claim "Lean verifies arbitrary TS." We claim: *the core is proven,
and every surface is a type-checked projection of the proven core.* That is the
thesis, and it is falsifiable — which makes it science, not theater.

### 1.4 Integration path
TS/Haxe CLI spawns `lean --server` (or Pantograph) as a subprocess → sends the
Lean model → parses the binary verdict (goals solved? typechecks? `sorry`-free?).
`@[export]` FFI for running verified code. Standard: LeanDojo/leanclient both do
this; no native TS Lean bindings exist.

---

## 2. GUI — Haxe (the showcase choice)

**Decision: the new verification GUI is built in Haxe.**

Why this is the right call for *this* goal:
- Haxe is Valoric's **canonical GUI language** — the GUI is a native citizen, not a port.
- One codebase → native desktop (Heaps/Metal/WebGPU) + web + mobile = the **cross-platform showcase** that proves "you want to create such tools, valoric can handle it."
- It *demonstrates* the thesis: a Lean4-gated core projecting to a beautiful, everywhere GUI.
- The cost (smaller ecosystem, Lean4↔Haxe interop is greenfield) is the *point* for a research showcase — it proves the tool can handle an ambitious target, not just the easy one.

The GUI's job is **both** (your "all"): a research control surface *and* a craft
statement. It visualizes specs, proofs, verification traces, and generated
artifacts — and it does it beautifully, on every platform.

---

## 3. First milestone — one thin *real* vertical slice

"All" is the vision. The *first* milestone is the smallest thing that proves the
whole thesis end-to-end. We build it, it runs, it's real — then iterate.

### Milestone 0 — "Verified Pulse" (Week 1 vertical slice)

A CLI pipeline that proves the Lean4 gate works on a real generative step:

```
lean spec (pure function) ──► Lean model + proof ──► verdict ──► extract/emit
        ▲                          │                    │
        │                          ▼                    ▼
   human-written              sorry-free?          verified | REJECTED
   in Lean4                   Axle-strict           (deterministic)
```

**Concrete deliverable:** `v lean <spec>` —
1. Takes a Lean4 spec of a pure function (e.g. a list transform, a state-machine step).
2. Spawns `lean --server`, typechecks, proves (Axle-strict: no `sorry`).
3. On success: extracts to a target (C/OCaml/Lean-native) and prints a **verification certificate** (hash of spec+proof+verdict).
4. On failure: prints the **exact goal that failed** — no fake success.
5. Appends the result to the append-only process log; the gate prints `NOT PROVEN` for anything it didn't check.

**Why this proves the thesis:** it's the complete loop — spec → proof → verdict → artifact — on real Lean4, with honest rejection, in the Valoric harness. Every later feature (code-gen, changes, mockups) is this same gate applied to a bigger step.

---

## 4. Execution phases (after Milestone 0 proves the slice)

| Phase | What | Gate |
|---|---|---|
| **0** | Verified Pulse slice (above) | `v lean` proves a spec end-to-end |
| **1** | Port the Valoric TS harness (`ts/harness/*`) into this repo; add `lean` verb + `LeanGate` to the closed verb set; wire the process log | existing `v` verbs still pass; `v lean` new |
| **2** | Define the **bounded pure IR subset** in Lean4 (NodeKind, event fold, merge, coalesce — the parts that can have semantics) | Lean models typecheck; proofs for fold/merge correctness |
| **3** | Generative step gating: spec→code and code→change must pass the Lean gate before the process log accepts them | a step that fails proof is refused (named refusal) |
| **4** | Haxe verification GUI: spec editor, proof trace viewer, verdict dashboard, cross-platform build | builds on ≥2 platforms; visual parity gate |
| **5** | Mockup/design-token generation gated by Lean contracts (the "every generative aspect" requirement) | token emits proven-correct |
| **6** | Night loop + Kintsugi + full factory integration (unattended Lean-gated generation) | overnight units land green |

---

## 5. Discipline / factory rules (copied from Valoric, extended)

- **OpenSpec spec-first.** Every change = `openspec/changes/<name>/{proposal.md,design.md,tasks.md}`.
- **Gates print NOT PROVEN** and fail when absent. A Lean gate that accepts `sorry` is a *defect*, not a pass.
- **Ledger Rule.** Checkbox + code in the same commit; grep before building on a tick.
- **Loss function.** `L = (tokens × attempts) / units_landed_green` — optimize it.
- **Disk is memory.** Nothing load-bearing in chat. This PLAN.md is the commitment.
- **Honest boundary.** We say "proven" only for what the Lean kernel verdicted; everything else is "type-checked + tested." No claim without its evidence label.
- **The First Question — cut or don't build (the biggest gain).** Before any generative step — spec, code, change, *or the act of writing the code itself* — the harness asks: **should this exist at all?** The largest computation gain is to cut the problem in half, or not compute it. Lean4's real job is not just "prove the code correct" but "prove the thing is *necessary*" — intention-knowing before generation. A step that cannot justify its existence is refused before a line is written. This is set-theory thinking applied to building: the optimal set of code is the smallest set closed under the spec. (This principle outranks "ship fast.")


## 6. Auto-compact / session settings

- `autoCompactWindow: 180000` (compact at ~180k of the 200k ceiling; 20k buffer).
- Context budget: **150k soft / 200k hard.** At 150k stop opening fronts — land and hand off.
- Token discipline: read in slices (`offset`/`limit`); filter every command output through `tail`/`head`/`grep -E`; verify cheap first (the ONE unit test for the file you touched before the cumulative gate); one intention + one targeted read per turn.
- These match the Valoric global mandate so the harness and the agent share one discipline.

---

## 6. M0 result — proven (2026-08-11)

`bash verify.sh` → **PASS=6 FAIL=0 / ALL GATES PASSED** on Lean 4.33.0, Node 26.

The gate verifies real Lean specs end-to-end and emits a certificate:
`VC:b0882ecf7660:VERIFIED:2026-08-11T01:51:45.571Z:all`.

Behaviors proven:
- Happy path (real proof: `length (xs++ys) = length xs + length ys`) → VERIFIED + cert.
- `sorry` probe → REJECTED by strict precheck *before* the kernel (Axle-style strictness).
- False theorem → REJECTED by kernel with the exact failing tactic (honesty — no fake success).
- Determinism — verdict + spec hash stable across runs (timestamp intentionally unique).
- `status` prints the NOT_PROVEN list; unknown verbs → named refusal.

Real bugs the gate caught during the build (evidence it works, not defects):
1. `dispatchLean` returned the `append()` result (`kind:'appended'`) instead of the
   dispatched result — the gate surfaced it as `undefined` output. Fixed.
2. The first happy-path proof was incomplete (`simp` doesn't close Nat associativity);
   the gate refused it with "unsolved goals" until the proof was made real. The gate
   does not grade on effort.

Infrastructure decided: esbuild bundles the TS CLI (Node's native `.js`→`.ts` import
mapping doesn't apply; vitest 3.2.7 had config-discovery friction under Node 26).
`npm run build` → `dist/cli.mjs`; `npm run lean <spec>` runs it.

## 7. M1 result — proven (2026-08-11)

`bash verify.sh` → **PASS=10 FAIL=0 / ALL GATES PASSED**. Installable,
versioned, polished CLI with self-verifying specs.

What shipped:
- **Installable binary** — `bin` entry + esbuild shebang banner; `npm install -g`
  gives you `lean4-cli`. `--version` resolves the installed package version.
- **Polished display** — `render.ts` owns all human output; ✔/✔ markers, clean
  certificate block, every refusal (sorry/kernel/file-not-found) routed through
  the same layer so failures read as clearly as successes.
- **Self-verifying specs** — `specs/m1/log-fold.lean` proves the CLI's *own*
  audit-log fold invariant (`verified + rejected = length`); `specs/m1/
  verdict-correct.lean` proves `VERIFIED ≠ REJECTED`. The tool verifies the
  thing that verifies everything else.
- **semantic-release** — `.releaserc.json` (conventional commits → version +
  changelog + npm + GitHub), commitlint enforcement, GitHub Actions CI (verify
  gate on PR) + release workflow (semantic-release on main). Dry-run confirms
  the pipeline parses and computes a release; only real GH/NPM tokens remain.
- **README** — the "why Lean4" story, the self-verification demo, honest
  boundary, NOT-PROVEN discipline.

Real bugs the gate caught during the build (evidence it works):
1. The first fold proof used `simp` + `rw [ih]` — failed on Nat associativity
   (the classic Lean gotcha) and again because `ih` wasn't simplified in
   context. Fixed with `simp [...] at ih ⊢ <;> omega`. The gate does not grade
   on effort.
2. `verdict-correct` first used `decide`, which can't synthesize `Decidable`
   for a custom inductive inequality; `intro h; cases h` closes it. The gate
   refused the fake-proof attempt.

Pre-existing strict-TS errors surfaced and fixed (verify.sh had never run
`tsc`): unused `Refusal` import, union `.log` access without narrowing in tests,
`noUncheckedIndexedAccess` argv indexing. Test runner switched to tsx (native
Node can't map `.js`→`.ts` imports).

## 8. M2 result — proven (2026-08-11)

`bash verify.sh` → **PASS=12 FAIL=0 / ALL GATES PASSED**. The
permissions/policy engine makes Lean4's value visceral in a security-shaped
domain where a bug *hurts*.

What shipped:
- **Verified permissions engine** (`specs/m2/permissions.lean`) — a Lean4 model of
  subjects/resources/actions with allow/deny rules and deny-overrides
  resolution, proving the properties that make a policy engine trustworthy:
  - `deny_overrides_allow` — a matching deny rule always wins, no matter how
    many allows match. A misconfigured allow can *never* shadow an explicit
    deny. The single most important security property, proven not tested.
  - `resolve_no_match_deny` + `closed_by_default_empty` — fail-closed: no
    matching rule means `deny`, proven for both the empty policy and arbitrary
    non-matching rule sets.
  - `resolve_stable` — appending a non-matching rule cannot change a decision;
    irrelevant rules are truly irrelevant.
  - `resolve_deterministic` — resolution is a pure function of policy + request.
- **Policy merge monoid** (`specs/m2/policy-merge.lean`) — layered policies
  (team ∪ org ∪ resource) are associative with a neutral element, so policy
  composition cannot produce surprising order-dependent decisions.
- **12-gate verify.sh** — extended with both M2 specs, all green.
- **README** — the permission proof is now the security-shaped anchor of the
  "why Lean4" story alongside the self-verifying fold.

Real Lean proof gotchas the gate caught during the build (evidence it works):
1. `use` is not in core Lean (only mathlib); the gate refused a proof using it.
   Fixed with `exists` (core). The gate does not grade on which tactic you
   prefer — only on what typechecks and closes.
2. `simp [resolve]` over-unfolded, turning the goal into an unreachable
   implication form. Fixed with `unfold resolve` + targeted rewrites. The gate
   refuses to paper over a proof that doesn't actually close.
3. `List.any_of_mem` and `List.filter_singleton` don't exist in this Lean
   version; the gate surfaced the unknown-identifier errors and the fixes used
   `List.any_eq_true` + `List.mem_filter` and an explicit `have` with
   `List.filter_cons` reasoning instead.

The M2 OpenSpec (proposal/design/tasks) is complete and all tasks are ticked.

## 9. M3 result — proven (2026-08-11)

`bash verify.sh` → **PASS=14 FAIL=0 / ALL GATES PASSED**. M3 is the credibility
leap: the CLI now proves its *own* core logic correct. The command router that
dispatches every `lean4-cli <verb>` and the append-only process log it writes
are both modeled in Lean4 and proven — the thing that verifies your specs is
**itself verified**. For an engineer like Ivan Zhao, this is the difference
between "a neat verifier" and "a verifier I can stake a release on."

What shipped:
- **Verified command router** (`specs/m3/router.lean`) — a Lean4 model of the
  CLI's own `ts/harness/intent.ts` dispatch, faithful to the real code, proving
  the properties the code *claims*:
  - `parse_closed` — `parse` produces an `Intent` only for the 7 known verbs;
    every other input is a `Refusal`. The verb vocabulary is the authority, not a
    runtime accident.
  - `parse_arity` — `status`/`help` refuse arguments; the other 5 verbs refuse
    an empty arg list. The parser never produces a structurally invalid intent.
  - `parse_deterministic` — `parse` is a pure function of its input string; same
    utterance always yields the same result.
- **Verified process log** (`specs/m3/process-log.lean`) — a Lean4 model of the
  CLI's own `ts/harness/log.ts` append-only transcript, faithful to the real
  code, proving the properties the code *claims*:
  - `append_monotonic` — `append` always produces a seq one greater than the
    previous head; you can never append "behind" the head.
  - `append_preserves_entries` — every entry already in the log survives the
    append; append only conses, never drops or reorders.
  - `fold_invariant` — `count = verified + rejected` for the log's own fold; the
    audit summary can never lie about what the log contains.
  - `fold_deterministic` — `foldLog` is a pure function of the log.
- **14-gate verify.sh** — extended with both M3 specs, all green.
- **README** — the "CLI proves itself" section closes the self-referential loop:
  the tool now verifies its own router and audit log.

Real Lean proof gotchas the gate caught during the build:
1. `List.get?` is not in core Lean; `headSeq` was rewritten to use
   `List.getLast?` instead, which the gate accepted.
2. `simp [appendLog]` auto-applied `List.mem_append`, turning the membership goal
   into a disjunction — the `append_preserves_entries` proof had to close the
   left branch (`left; exact he`) rather than re-derive the append. The gate
   surfaced the type mismatch immediately.
3. The `fold_invariant` proof initially fought `filter`-over-`cons` reduction;
   redefining `foldLog` as a structural recursion (`foldEntries`) made the
   verdict-route reasoning reduce cleanly under `cases e.verdict`, closed by
   `omega`. The gate refused the filter version until the recursion made the
   partition obvious to the kernel.

The M3 OpenSpec (proposal/design/tasks) is complete and all tasks are ticked.

## 10. M4 result — real-project workflow shipped (2026-08-11)

M4 closed the **adoption** gap the prior milestone left open: the tool was a
demo suite you read, not something an engineer installs and runs against *their
own* domain. The `lean <spec.lean>` verb already spawned the real Lean kernel on
any file, so the gate was never the gap — installability, onboarding, a
non-toy domain example, and a batch verb were. All four shipped and verified:

- **PASS=17 FAIL=0** — three M4 gates added (domain spec VERIFIED, `init`
  scaffold creates a working project, `verify` batch green), all green.
- **Installability** — `package.json` `private: true` → `false`, the literal
  barrier to `npm install -g` removed. The bundled binary (shebang, version) was
  already installable; only the flag blocked it.
- **`init <name>` verb** (`ts/harness/init.ts`) — scaffolds a fresh verified
  project: `lakefile.lean`, `specs/` seeded with the bundled domain spec
  (single source of truth, copied not stubbed), `verify.sh` (CI entry point),
  `README.md`. Refuses an existing dir (`dir_exists`) and an empty name
  (`intents_ambiguous`) — honest, never clobbers. Exit 0 on success.
- **Domain spec** (`specs/m4/publish-workflow.lean`, VERIFIED) — a Notion-style
  publishing state machine (draft/published/archived × owner/editor/viewer),
  proving for the full 27-combination cross-product: permission gating (a viewer
  can never publish), no double-publish, archived-is-terminal, determinism.
  This is the non-toy example that maps to the product surface a Notion-CLI
  engineer ships, proving the class of incident-level bug a test suite checks
  three rows of and a proof closes entirely.
- **`verify` verb** (`ts/harness/verify-all.ts`) — globs `specs/**/*.lean`,
  runs the same kernel gate on each (one spawn per file, renders from the
  captured result), exits 1 if any REJECTED. The day-to-day CI / pre-commit
  command. Correctly rejects M0's intentional negative probes when run from the
  repo root (they're *designed* to be refused) — honest behavior.
- **17-gate verify.sh** — extended with all three M4 gates, all green.
- **README** — "Use it on your own project" section (init → lean → verify),
  the domain-proof section, commands list, and the gate count updated to 17.

Lean proof gotchas the gate caught during the M4 build:
1. The `apply` transition function's catch-all row (`| _, _, _ => none`) is
   what makes `no_double_publish` and `archived_is_terminal` reduce by simple
   `cases` + `simp` — without it, the match is non-exhaustive and the kernel
   refuses. The gate caught the non-exhaustive match on the first run.
2. Permission predicates (`canPublish` etc.) must be `def` (not `match`
   inline) so `simp [apply, canPublish]` reduces the role check — inline
   matches don't unfold under `simp` the same way. The gate surfaced the
   stuck goal until the predicates were named.

The M4 OpenSpec (proposal/design/tasks) is complete and all tasks are ticked.

## 11. Open decisions (resolve during execution, not before)

1. **Lean4 version + toolchain** (`lean` toolchain via `elan`; `lake` for builds).
2. **Extraction target for the slice** — Lean-native first (simplest), then C via `@[export]`.
3. **Pantograph vs `lean --server`** — default to `lean --server` (simpler), reach for Pantograph if we need proof search.
4. **Haxe GUI framework** — Heaps (mature, Metal/WebGPU) vs Kha; decide in Phase 4.
5. **Repo relationship to valoric** — fork vs submodule vs clean room with copied patterns; Milestone 0 is clean-room to prove the Lean layer independently, then reconcile.

Resolve #1–3 before writing a line of Lean. Resolve #4–5 when their phase arrives — not before.
