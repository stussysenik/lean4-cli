# M1 — Tasks

Verify: `bash verify.sh` exits 0 AND `lean4-cli --version` prints the version
AND `lean4-cli lean specs/m1/log-fold.lean` prints VERIFIED.

- [x] 1. Add `bin` entry + `files` to `package.json`; add build shebang banner so `dist/cli.mjs` is directly executable. Verify: `npm link` then `lean4-cli --help` works.
- [x] 2. Implement `ts/harness/render.ts` — `renderVerdict` display layer (✔/✘, certificate block, kernel line). Wire into `dispatchLean`. Verify: output is clean on happy + reject paths.
- [x] 3. Add `--version`/`-v` flag to `cli.ts` reading version from package.json. Verify: `lean4-cli --version` prints `lean4-cli 0.1.0`.
- [x] 4. Write `specs/m1/log-fold.lean` — model ProcessLog fold in Lean4, prove `verified + rejected = length`. Verify: `lean4-cli lean specs/m1/log-fold.lean` → VERIFIED.
- [x] 5. Write `specs/m1/verdict-correct.lean` — prove `VERIFIED ≠ REJECTED`. Verify: VERIFIED.
- [x] 6. Add semantic-release: `.releaserc.json`, `commitlint.config.js`, devDeps. Verify: `npx semantic-release --dry-run` parses config, reports next version.
- [x] 7. Add GitHub Actions: `ci.yml` (verify gate on PR) + `release.yml` (semantic-release on main). Verify: workflow files valid (actionlint if available, else yaml parse).
- [x] 8. Write `README.md` — thesis, self-verifying demo, install, why Lean4. Verify: renders on GitHub; install instructions accurate.
- [x] 9. Extend `verify.sh` — add M1 gates (log-fold VERIFIED, verdict-correct VERIFIED, --version works). Verify: `bash verify.sh` → ALL GATES PASSED.
