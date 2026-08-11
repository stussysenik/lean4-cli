# M2 — Tasks

Verify: `bash verify.sh` exits 0 AND `lean4-cli lean specs/m2/permissions.lean`
prints VERIFIED AND `lean4-cli lean specs/m2/policy-merge.lean` prints VERIFIED.

- [x] 1. Write `specs/m2/permissions.lean` — model `Decision`/`Rule`/`Request`,
      `isMatch`, `resolve`; prove `deny_overrides_allow`, `closed_by_default`,
      `resolve_stable`, `resolve_deterministic`. Verify: VERIFIED.
- [x] 2. Write `specs/m2/policy-merge.lean` — model `merge` as list append;
      prove `merge_assoc`, `merge_neutral_left`, `merge_neutral_right`,
      `merge_resolve`. Verify: VERIFIED.
- [x] 3. Extend `verify.sh` — add M2 gates (permissions.lean VERIFIED,
      policy-merge.lean VERIFIED). Verify: `bash verify.sh` → PASS=12 FAIL=0.
- [x] 4. Update `README.md` — add the permissions-engine proof as the
      security-shaped anchor for the "why Lean4" story. Verify: renders.
- [x] 5. Commit with rich conventional message; confirm `npm run check` + `npm
      test` green. Verify: lint 0 warnings, 5/5 tests, 12/12 gates.
