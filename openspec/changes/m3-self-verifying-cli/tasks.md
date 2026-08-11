# M3 — Tasks

Verify: `bash verify.sh` exits 0 AND `lean4-cli lean specs/m3/router.lean`
prints VERIFIED AND `lean4-cli lean specs/m3/process-log.lean` prints VERIFIED.

- [x] 1. Write `specs/m3/router.lean` — model the closed verb set, `parse`,
      `arity`; prove `parse_closed`, `parse_arity`, `parse_deterministic`.
      Verify: VERIFIED.
- [x] 2. Write `specs/m3/process-log.lean` — model `ProcessLog`, `append`,
      `foldLog`; prove `append_monotonic`, `append_preserves_entries`,
      `fold_invariant`. Verify: VERIFIED.
- [x] 3. Extend `verify.sh` — add M3 gates (router VERIFIED, process-log
      VERIFIED). Verify: `bash verify.sh` → ALL GATES PASSED (M0+M1+M2+M3).
- [x] 4. Update `README.md` — add the "the CLI proves itself" moment: the tool
      now verifies its own router and audit log. Verify: renders.
- [x] 5. Commit with rich conventional message; confirm `npm run check` + `npm
      test` green. Verify: lint 0 warnings, tests pass.
