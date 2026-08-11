# M0 — Tasks

## Verify: cumulative gate `bash verify.sh` exits 0 AND `v lean specs/m0/list-length.lean` prints VERIFIED.

- [x] 1. Scaffold TS harness: package.json (ESM, strict), tsconfig (strict, verbatimModuleSyntax), .gitignore. Verify: `npm install` clean.
- [x] 2. Implement `ts/harness/refusals.ts` + `log.ts` (append-only, seq-monotonic, foldLog). Verify: unit test.
- [x] 3. Implement `intent.ts` (add `lean` verb, arity=1) + `cli.ts` entry + `modes.ts`. Verify: `v lean` routes; `v lean` with no file → refusal.
- [x] 4. Implement `lean-gate.ts`: strictPrecheck (reject sorry/admit/axiom), spawn `lean`, parse diagnostics, build certificate. Verify: runs on real Lean 4.33.
- [x] 5. Write `specs/m0/list-length.lean` (happy path). Verify: `v lean` → VERIFIED + certificate.
- [x] 6. Write `specs/m0/with-sorry.lean` (strictness probe). Verify: `v lean` → REJECTED, sorry diagnostic shown. Proves strictness.
- [x] 7. Write `specs/m0/false-thm.lean` (honesty probe). Verify: `v lean` → REJECTED, unsolved goal shown. Proves honesty.
- [x] 8. Implement `dispatch.ts` wiring `lean` → lean-gate → process log. Verify: process log grows by exactly one entry per run.
- [x] 9. Wire `verify.sh` cumulative gate (build + the three spec probes + determinism + status + unknown-verb). Verify: `bash verify.sh` → ALL GATES PASSED.
