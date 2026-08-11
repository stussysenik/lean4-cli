# M0 — Design

## Pipeline (the Valoric harness pattern, extended)

```
v lean <spec.lean>
  │
  ▼
parseArgs ──► Refusal {name:'intents_ambiguous'} if no file / not .lean
  │
  ▼
strictPrecheck(spec) ──► reject 'sorry'/'admit'/'axiom' BEFORE spawning Lean
  │                        (Axle-style: a lax gate is a defect)
  ▼
spawn 'lean --server' in the spec's parent dir
  │
  ▼
collect diagnostics + completion state
  │
  ├─ all goals solved, no errors, sorry-free ──► VERIFIED + certificate
  │
  └─ any error / unsolved goal ──► REJECTED + exact diagnostic
  │
  ▼
append ProcessLog {seq, verdict, specHash, detail}
  │
  ▼
process.exit(0 | 1)
```

## The verdict is binary (Confidence 0/1)
- `VERIFIED` = Lean kernel reported no errors, all goals closed, precheck sorry-free.
- `REJECTED` = anything else. The diagnostic tells you *exactly* what.
- There is no "looks right." The kernel is the judge.

## Verification certificate
```
VC:<sha256(spec text)[:12]>:<verdict>:<iso timestamp>:<goalsClosed>
```
A certificate is a claim — it names the spec hash and the verdict, so a spec can
be re-verified deterministically. Same spec → same hash → same verdict.

## `lean --server` protocol (the real interface)
- Lean's server mode speaks JSON (the LSP-ish interface; what VSCode uses).
- We open stdin/stdout, send `{"command":"check", <doc>}` style messages, read
  `messages` (errors/warnings) + `response`.
- Simpler alternative if the raw server protocol is finicky: `lake env lean
  <file>` and parse stderr diagnostics + exit code. We try `--server` first;
  fall back to subprocess+stderr. Both are honest — the kernel is still the judge.

## Files
```
ts/harness/cli.ts        — entry, parseArgs, main()
ts/harness/intent.ts     — closed verb set (lean added), parseUtterance
ts/harness/dispatch.ts   — dispatchIntent; 'lean' → runLeanGate
ts/harness/lean-gate.ts  — spawn Lean, collect verdict, build certificate
ts/harness/log.ts        — append-only ProcessLog + foldLog
ts/harness/modes.ts      — mode profiles (build default)
ts/harness/refusals.ts   — RefusalName closed vocab
specs/m0/list-length.lean — the happy-path spec
specs/m0/with-sorry.lean — the strictness probe
specs/m0/false-thm.lean  — the honesty probe
```

## Constructive modeling (Valoric discipline)
- `Verdict = 'VERIFIED' | 'REJECTED'` — closed union, no stringly-typed states.
- `ProcessLogEntry {seq, t, specPath, specHash, verdict, detail}` — readonly.
- `RefusalName` extended: `intents_ambiguous | file_not_found | not_lean_file |
  sorry_detected | lean_rejected | log_readonly | mode_unknown`.
- `seq` monotonic: `seq <= last.seq` is refused (`log_readonly`).

## Honesty rules (copied from Valoric gates)
1. A gate that only passes because a sentence exists is a defective gate.
2. The gate prints what it did NOT prove (`NOT PROVEN: extraction, proof search, termination, TS conformance`).
3. A missing gate fails rather than being skipped.
