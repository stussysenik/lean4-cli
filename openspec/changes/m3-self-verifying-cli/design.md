# M3 — The CLI Proves Itself Correct (Design)

## Model — faithful to `ts/harness/intent.ts` + `log.ts`

```lean4
-- The closed verb set. The single source of truth; the parser consults this.
inductive Verb | verify | deliver | review | promote | status | help | lean

-- A parsed, well-formed command.
structure Intent where
  verb : Verb
  args : List String

-- A refusal with a closed name + human reason + clarifying question.
structure Refusal where
  name    : String
  reason  : String
  question: String

-- Parse result is a closed union: exactly one of intent | refusal.
inductive ParseResult
  | intent (i : Intent)
  | refusal (r : Refusal)
```

### Arity (from `arityFor`)
```lean4
def arity : Verb → Nat → Bool
  | status | help => args.length = 0
  | _             => args.length ≥ 1
```

### Parse (from `parseUtterance`)
```lean4
def parse (utterance : String) : ParseResult :=
  let parts := splitWhitespace utterance
  match parts.head? with
  | none => ParseResult.refusal (intents_unknown "Empty utterance" ...)
  | some verbStr =>
    match parseVerb verbStr with
    | none => ParseResult.refusal (intents_unknown "Unknown verb ..." ...)
    | some verb =>
      let args := parts.tail
      if ¬arity verb args then
        ParseResult.refusal (intents_ambiguous "arity mismatch" ...)
      else
        ParseResult.intent { verb, args }
```

## Theorems — the CLI's own guarantees, proven

### 1. Closed verb set (`parse_closed`)
`parse` never invents a verb — every `Intent` it produces has a `verb` drawn
from the `Verb` inductive. Proof: `parse` only constructs an `Intent` after
`parseVerb` succeeds, and `parseVerb` only returns constructors of `Verb`.

### 2. Arity enforcement (`parse_arity`)
Every `Intent` produced by `parse` satisfies `arity verb args`. Every refusal
that mentions arity is produced exactly when `arity` fails. Proof: case split on
the `if ¬arity` branch.

### 3. Determinism (`parse_deterministic`)
`parse s = parse s` (reflexivity) — `parse` is a total pure function of `s`
with no external state. Stronger: `parse` never returns both an intent and a
refusal (the type already excludes this).

### 4. Append-only monotonic seq (`append_monotonic`)
`append log e` produces entry `seq = headSeq log + 1`, and the new log's length
is `log.entries.length + 1`. Entries are preserved in order. Proof by unfolding
`append`.

### 5. No entry loss (`append_preserves_entries`)
Every entry in `log` appears in `append log e`. Proof: append only conses.

### 6. Fold invariant (`fold_invariant`)
For any log, `fold(log).count = fold(log).verified + fold(log).rejected` — the
audit summary is exact. (This is the *same* invariant M1 proved for the toy
fold; here it's proven for the model that mirrors the real `foldLog`.)

## File layout
- `specs/m3/router.lean` — `Verb`, `Intent`, `Refusal`, `parse`, closed-set +
  arity + determinism theorems.
- `specs/m3/process-log.lean` — `ProcessLogEntry`, `ProcessLog`, `append`,
  `foldLog`, monotonic/preservation/fold-invariant theorems.
