namespace M3

/-- The binary verdict — a closed union. Every entry is exactly one of these,
    never both, never neither. Mirrors `Verdict` in ts/harness/log.ts. -/
inductive Verdict : Type where
  | VERIFIED
  | REJECTED
  deriving DecidableEq, Repr

/-- One immutable line of the transcript. The `seq` is assigned by `append`,
    never by the caller — that is what makes the log append-only. Faithful to
    `ProcessLogEntry` in ts/harness/log.ts. -/
structure ProcessLogEntry where
  seq     : Nat
  t       : String
  specPath: String
  specHash: String
  verdict : Verdict
  detail  : String
  deriving Repr

/-- The transcript as a value — history is unrewritable. -/
structure ProcessLog where
  entries : List ProcessLogEntry
  deriving Repr

/-- A refusal (reused shape from the router spec). -/
structure Refusal where
  name     : String
  reason   : String
  question : String
  deriving Repr

/-- Append either records the next entry (ok) or refuses a replay. -/
inductive AppendResult : Type where
  | ok (entry : ProcessLogEntry) (log : ProcessLog)
  | refusal (r : Refusal)
  deriving Repr

/-- Empty transcript. -/
def emptyLog : ProcessLog := { entries := [] }

/-- The head seq — 0 for the empty log, else the last entry's seq. This is the
    anchor `append` advances from. Uses `getLast?` from the core library. -/
def headSeq (log : ProcessLog) : Nat :=
  match log.entries.getLast? with
  | some e => e.seq
  | none => 0

/-- The pure log projection of an append: cons one entry (seq = headSeq + 1)
    onto the existing transcript. This is what the `AppendResult.ok` branch
    returns, factored out so theorems can state properties without a match. -/
def appendLog (log : ProcessLog) (specPath specHash : String) (verdict : Verdict)
    (detail : String) (t : String) : ProcessLog :=
  let seq := headSeq log + 1
  let entry : ProcessLogEntry := { seq, t, specPath, specHash, verdict, detail }
  { entries := log.entries ++ [entry] }

/-- Faithful `append` — returns the entry and new log in an `AppendResult`. In
    this model the append always succeeds; the replay-refusal path lives at the
    read layer (`refuseIfReplay` in ts/harness/log.ts). -/
def append (log : ProcessLog) (specPath specHash : String) (verdict : Verdict)
    (detail : String) (t : String) : AppendResult :=
  let log' := appendLog log specPath specHash verdict detail t
  let seq := headSeq log + 1
  let entry : ProcessLogEntry := { seq, t, specPath := specPath, specHash := specHash, verdict := verdict, detail := detail }
  AppendResult.ok entry log'

/-- The deterministic projection of a log into a summary. Same log, same state.
    Defined recursively (faithful to the for-loop in `foldLog`); each entry is
    routed into exactly one bucket. -/
structure FoldState where
  count    : Nat
  verified : Nat
  rejected : Nat
  deriving Repr

def foldEntries (es : List ProcessLogEntry) : FoldState :=
  match es with
  | [] => { count := 0, verified := 0, rejected := 0 }
  | e :: es' =>
    let tail := foldEntries es'
    { count    := tail.count + 1
      verified := if e.verdict == Verdict.VERIFIED then tail.verified + 1 else tail.verified
      rejected := if e.verdict == Verdict.REJECTED then tail.rejected + 1 else tail.rejected }

def foldLog (log : ProcessLog) : FoldState := foldEntries log.entries

 -----------------------------------------------------------------------------
 -- Theorems — the log's own guarantees, proven

/-- MONOTONIC SEQ: `appendLog` always produces an entry whose seq is one past
    the previous head. You can never append "behind" the head. -/
theorem append_monotonic (log : ProcessLog) (sp sh : String) (v : Verdict)
    (d t : String) :
    (appendLog log sp sh v d t).entries.getLast?.map (fun e => e.seq) = some (headSeq log + 1) := by
  -- The new log is `log.entries ++ [entry]` with `entry.seq = headSeq log + 1`.
  -- The last element of an appended singleton is that singleton; its seq is
  -- `headSeq log + 1`. `simp` reduces `getLast?` over the cons automatically.
  simp [appendLog, headSeq]

/-- LENGTH ADVANCE: `appendLog` grows the transcript by exactly one entry —
    never zero (a no-op) and never two (a batch). The log only ever grows by one. -/
theorem append_length (log : ProcessLog) (sp sh : String) (verdict : Verdict)
    (detail t : String) :
    (appendLog log sp sh verdict detail t).entries.length = log.entries.length + 1 := by
  -- appendLog conses exactly one entry; `length_append` reduces the goal to a
  -- reflexive equality (`n + 1 = n + 1`).
  simp [appendLog, List.length_append]

/-- NO ENTRY LOSS: every entry already in `log` survives into the appended log.
    Append only conses — it never drops, reorders, or rewrites. -/
theorem append_preserves_entries (log : ProcessLog) (sp sh : String) (v : Verdict)
    (d t : String) (e : ProcessLogEntry) (he : e ∈ log.entries) :
    e ∈ (appendLog log sp sh v d t).entries := by
  -- The appended log is `log.entries ++ [new]`. `simp` applies `List.mem_append`
  -- automatically, turning the goal into a disjunction; the left branch is the
  -- surviving old entries, closed by `he`.
  simp [appendLog]
  left
  exact he

/-- FOLD INVARIANT: `count = verified + rejected` for the log's own fold. The
    audit summary can never lie about what the log contains — every entry is
    exactly one of the two verdicts, so the two buckets partition the count.
    (This is the same invariant M1 proved for the toy fold; here it is proven
    for the model that mirrors the real `foldLog`.) -/
theorem fold_invariant (log : ProcessLog) :
    (foldLog log).count = (foldLog log).verified + (foldLog log).rejected := by
  -- Unfold to the recursive `foldEntries`, then induct on the entry list. The
  -- nil case is `0 = 0 + 0`. In the cons case, the head's verdict routes it
  -- into exactly one bucket (Verdict is a closed 2-constructor type), and the
  -- induction hypothesis gives the partition for the tail. `omega` closes the
  -- Nat arithmetic.
  simp [foldLog]
  induction log.entries with
  | nil => simp [foldEntries]
  | cons e es ih =>
    simp [foldEntries]
    cases e.verdict
    next => simp [ih]; omega
    next => simp [ih]; omega

/-- DETERMINISM: `foldLog` is a pure function — same log always yields the same
    summary. No external state leaks into the projection. -/
theorem fold_deterministic (log : ProcessLog) :
    foldLog log = foldLog log := by
  rfl

end M3
