# M1 — Real CLI

## Why
M0 proved the Lean4 gate works end-to-end. But right now this is a research
prototype you run with `node dist/cli.mjs`. Nobody ships that. For this to be
something an engineer like Ivan Zhao (Notion CLI) would actually reach for, it
must be: installable, versioned, beautiful to use, and its value obvious in the
first 30 seconds. M1 crosses that line — from "proven thesis" to "real tool."

The deeper goal: make Lean4's value *unmistakable*. The most visceral
demonstration is verifying the CLI's **own** audit logic. The ProcessLog fold
guarantees verdicts are countable and history is unrewritable — we prove those
invariants in Lean4 itself. The tool verifies the thing that verifies
everything else. That's the moment a sharp engineer gets it.

## What
1. **Installable binary** — `package.json` `bin` entry (`lean4-cli`), so
   `npm install -g lean4-cli` works and `lean4-cli lean <spec>` is the UX.
2. **Semantic release** — `.releaserc.json` (conventional commits), GitHub
   Actions CI + release workflow, changelog. Versioned, publishable, real.
3. **Polished output** — rich certificate formatting, clean verdict display,
   a `--version` flag, beautiful `status`. Notion-level craft in the terminal.
4. **Self-verifying spec** — `specs/m1/log-fold.lean` models the ProcessLog
   `fold` in Lean4 and proves the invariant `count = verified + rejected`. The
   CLI's audit logic, verified by the kernel.
5. **README** — the thesis, the demo, install, and "why Lean4" told clearly.

## Non-goals (this slice does NOT do)
- Code extraction / `@[export]` (phase 2+).
- GUI (phase 4+).
- Gating generative code steps (phase 3+).
- npm *publishing* itself (needs registry secrets the user adds); we ship the
  full config so a token is the only missing piece.

## Falsifiable gate
M1 is proven when:
- `npm install -g .` installs `lean4-cli` and `lean4-cli --version` prints it.
- `lean4-cli lean specs/m1/log-fold.lean` → VERIFIED (the self-verifying spec).
- `bash verify.sh` → ALL GATES PASSED (M0 gates still green + new M1 gates).
- `npx semantic-release --dry-run` parses the config and reports the next
  version from conventional commits.
