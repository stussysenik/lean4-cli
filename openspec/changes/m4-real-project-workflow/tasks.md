# M4 — Tasks

Verify: `bash verify.sh` exits 0 AND `lean4-cli init demo-project` creates a
working scaffold (lakefile + seeded spec + verify.sh) AND `lean4-cli lean
specs/m4/publish-workflow.lean` prints VERIFIED AND `lean4-cli verify` runs
all specs green.

- [x] 1. Flip `package.json` `private: true` → `false`; confirm the bundled
      binary installs and reports its version. Verify: `npm install -g .` then
      `lean4-cli --version` prints the version.
- [x] 2. Add `init` + `verify` to the closed verb set in `ts/harness/intent.ts`
      (Valoric registry discipline — verbs are a closed set). Verify: the parser
      accepts both; unknown verbs still refuse.
- [x] 3. Write `ts/harness/init.ts` — `dispatchInit(name)` scaffolds a verified
      project: lakefile, `specs/` seeded with the bundled domain spec, `verify.sh`.
      Verify: `lean4-cli init demo-project` creates the tree and exits 0.
- [x] 4. Write `ts/harness/verify-all.ts` — `dispatchVerify()` globs
      `specs/**/*.lean` and runs the gate on each; exit 1 if any REJECTED.
      Verify: `lean4-cli verify` → all green.
- [x] 5. Route `init`/`verify` in `ts/harness/dispatch.ts`. Verify: both verbs
      dispatch; the other verbs are unaffected.
- [x] 6. Write `specs/m4/publish-workflow.lean` — the publishing state machine
      with role permissions; prove permission-gating, no-double-publish,
      terminal-state, determinism. Verify: `lean4-cli lean` → VERIFIED.
- [x] 7. Extend `verify.sh` — add M4 gates (init scaffold + exits, domain spec
      VERIFIED, verify batch green). Verify: `bash verify.sh` → ALL GATES
      PASSED (M0+M1+M2+M3+M4).
- [x] 8. Update `README.md` — document `init` + `verify` and the "use it on
      your own project" story (install → init → write spec → verify). Verify:
      renders.
- [x] 9. Update `PLAN.md` — record M4 result + any new open decisions.
      Verify: section present.
- [x] 10. Commit with rich conventional message; confirm `npm run check` + `npm
       test` green. Verify: lint 0 warnings, tests pass.
