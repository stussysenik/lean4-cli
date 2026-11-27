# lean4-cli

A CLI that refuses to call a spec verified unless the Lean kernel has proved it.

**Reviewed 2026-11-27** · 2026-08-11 → 2026-08-20 · 14 commits

- **What it is** — TypeScript harness and bundled CLI with Lean 4 specs, a cumulative proof gate, and release plumbing.
- **Focus** — Make AI-assisted edits answer VERIFIED or REJECTED instead of merely looking plausible.
- **Learning outcome** — Run a 17-gate suite covering the router, audit fold, permissions, and a publish workflow.
- **Innovation** — The CLI proves its own router and append-only process log in Lean, while rejecting `sorry` and unlisted axioms.
- **Build** — 9 days, 14 commits

## Screenshots / evidence

No captured visual surface — `npm run build` fails here with `sh: esbuild: command not found`, so no CLI version output exists.

## Run

```bash
npm run build
npm test
npm run check
npm run verify
```

## Details

- The README is a two-line manifesto; `PLAN.md` carries the bounded-pure-core thesis. Requires Node 22 or newer.
