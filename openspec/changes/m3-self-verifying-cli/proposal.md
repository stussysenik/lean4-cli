# M3 — The CLI Proves Itself Correct

## Why
M2 proved a *domain* model (permissions) correct — compelling, but still "a
separate spec you could ignore." The credibility leap is to prove the CLI's
*own* core logic correct: the command router (closed verb set, deterministic
dispatch) and the append-only monotonic process log. The thing that verifies
your specs would then be **itself verified** — self-referential trust no test
suite can offer. For an engineer like Ivan Zhao, this is the difference between
"a neat verifier" and "a verifier I can stake a release on."

## What
A Lean4 model of the CLI's own `ts/harness` core (`intent.ts` + `log.ts` +
`dispatch.ts`), faithful to the real code, proving the properties the code
*claims*:

1. **Closed verb set** — `parse` produces an `Intent` only for the 7 known
   verbs; every other input is a `Refusal`. The verb vocabulary is the
   authority, not a runtime accident.
2. **Arity enforcement** — `status`/`help` refuse arguments; the other 5
   verbs refuse an empty arg list. The parser never produces a structurally
   invalid intent.
3. **Deterministic dispatch** — `parse` is a pure function of its input string
   (no external state), so the same utterance always yields the same
   intent/refusal.
4. **Append-only monotonic seq** — `append` always produces a seq one greater
   than the previous head; entries are never dropped, reordered, or rewritten.
   "Going back is a fork, never an edit" — mechanically enforced.
5. **Fold invariant** (re-proven at the *real* model level) — `count =
   verified + rejected` for the log's own fold, so the audit summary can never
   lie about what the log contains.

## Non-goals
- Modeling the Lean kernel call itself (M0 already proves *that* gate end-to-end;
  this is the router/log layer below it).
- Proving display/render correctness (that's the visual surface — types +
  tests, honest boundary).
- Exporting the verified model as the runtime impl (future: `@[export]`).

## Falsifiable gate
M3 is proven when:
- `lean4-cli lean specs/m3/router.lean` → VERIFIED (closed verb set + arity +
  determinism proven).
- `lean4-cli lean specs/m3/process-log.lean` → VERIFIED (monotonic seq +
  append-only + fold invariant proven).
- `bash verify.sh` → ALL GATES PASSED (M0 + M1 + M2 + M3).
