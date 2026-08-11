# M1 — Design

## 1. Installable binary
Add to `package.json`:
```json
"bin": { "lean4-cli": "dist/cli.mjs" },
"files": ["dist/", "specs/", "README.md"],
```
The shebang line `#!/usr/bin/env node` is prepended to `dist/cli.mjs` by a
build step (esbuild `--banner:js`) so the binary is directly executable.
`engines.node >= 22` is already declared.

## 2. Semantic release
`.reaserec.json`:
- `branches: ['main']`
- plugins: `@semantic-release/commit-analyzer` (conventional commits),
  `@semantic-release/release-notes-generator`, `@semantic-release/changelog`,
  `@semantic-release/github`, `@semantic-release/npm`.
- `@semantic-release/git` to commit `CHANGELOG.md` + `package.json` bump.

`.github/workflows/release.yml`: on push to `main`, run `npm ci && npm run
verify` then `npx semantic-release`. Secrets: `NPM_TOKEN`, `GH_TOKEN`.

`commitlint.config.js` enforces conventional commits
(`@commitlint/config-conventional`) so the analyzer has clean input.

## 3. Polished output
- `--version` / `-v`: prints `lean4-cli <version>` (read from
  `package.json` at build, or `process.env.VERSION`).
- `lean` success output becomes:
  ```
  ✔ VERIFIED  specs/m1/log-fold.lean
    certificate  VC:b0882ecf…
    goals        all closed · sorry-free
    kernel       lean 4.33.0
  ```
- `lean` rejection keeps the exact diagnostic; prefix `✘ REJECTED`.
- `status` gains a compact summary table.

The certificate format is unchanged (`VC:<hash>:<verdict>:<t>:<goals>`) — only
the *display* layer changes. `formatCertificate` stays the single source of
truth; a new `renderVerdict` helper owns display.

## 4. Self-verifying spec — `specs/m1/log-fold.lean`
Models the TS `ProcessLog`/`foldLog` in Lean4 and proves the invariant.

Lean model:
```
inductive Verdict | VERIFIED | REJECTED
structure Entry where verdict : Verderict   -- specPath/specHash abstracted away
def Verdict.isVerified : Verdict → Bool
def fold (entries : List Entry) : Nat × Nat :=  -- (verified, rejected)
```
Theorem: `foldInvariant (entries : List Entry) : fst (fold entries) + snd (fold entries) = length entries`

This is the load-bearing proof: the CLI's audit fold — the function that
counts verdicts and guarantees the log is a trustworthy transcript — is itself
verified by Lean. The tool checks the checker. A second theorem can prove
`VERIFIED ≠ REJECTED` (no verdict collision) — the property that makes the
binary verdict meaningful.

## Files
```
package.json              — bin entry, semantic-release devDeps + config
.releaserc.json           — semantic-release config
commitlint.config.js      — conventional commit enforcement
.github/workflows/ci.yml  — verify gate on PR
.github/workflows/release.yml — semantic-release on main
ts/harness/render.ts      — display layer (renderVerdict, formatCertificate unchanged)
ts/harness/cli.ts         — --version flag, use render layer
specs/m1/log-fold.lean    — self-verifying fold spec
specs/m1/verdict-correct.lean — VERIFIED ≠ REJECTED proof (bonus)
README.md                 — thesis, demo, install, why Lean4
CHANGELOG.md              — initialized (semantic-release appends)
verify.sh                 — add M1 gates (log-fold VERIFIED, --version works)
```

## Honesty rules (unchanged)
- Self-verification does NOT mean "the whole TS program is verified." It means
  the audit-log fold *model* is proven. Honest boundary: Lean proves the model;
  the TS fold is type-checked + tested against it.
- NOT PROVEN list updated: add nothing (the fold spec *proves* the fold; that's
  now inside the boundary).
