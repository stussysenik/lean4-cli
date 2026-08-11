-- M1 — self-verifying spec. Models the CLI's OWN ProcessLog fold in Lean4 and
-- proves its load-bearing invariant: every entry is counted exactly once, so
-- verified + rejected = length. This is the function that guarantees the audit
-- transcript is trustworthy — and the kernel proves it. The tool verifies the
-- thing that verifies everything else.

namespace M1

-- The binary verdict. Closed union — no stringly-typed states, no third
-- possibility. This mirrors `type Verdict = 'VERIFIED' | 'REJECTED'` in the
-- TS kernel; proving these two are distinct is the whole point (see theorem).
inductive Verdict
  | VERIFIED
  | REJECTED

namespace Verdict

-- The fold predicate: is this entry a VERIFIED one? The TS fold uses the same
-- boolean test to bucket entries into the two counters.
def isVerified : Verdict → Bool
  | VERIFIED => true
  | REJECTED => false

def isRejected : Verdict → Bool
  | VERIFIED => false
  | REJECTED => true

-- Count entries satisfying a predicate — the building block the fold uses for
-- both counters. `Nat` so the arithmetic in the theorem is clean.
def countBy (p : Verdict → Bool) (xs : List Verdict) : Nat :=
  match xs with
  | [] => 0
  | x :: xs' => (if p x then 1 else 0) + countBy p xs'

end Verdict

-- The fold itself: (verified_count, rejected_count). This is the Lean model of
-- the TS `foldLog`. Same shape — one pass, two counters, boolean bucket test.
def fold (xs : List Verdict) : Nat × Nat :=
  (Verdict.countBy Verdict.isVerified xs, Verdict.countBy Verdict.isRejected xs)

-- === The load-bearing theorem ===
-- Every entry is exactly one of {verified, rejected}, so the two counters sum
-- to the length of the list. If this invariant were ever false, the audit log
-- would be lying about how many verdicts it recorded — the gate's trust
-- foundation collapses. The kernel proves it cannot.
theorem fold_invariant (xs : List Verdict) :
    (fold xs).fst + (fold xs).snd = List.length xs := by
  induction xs with
  | nil =>
    simp [fold, Verdict.countBy]
  | cons x xs ih =>
    -- cases splits on x being VERIFIED or REJECTED; simp unfolds fold,
    -- countBy, length and the verdict test in BOTH the goal and ih (the `at ih
    -- ⊢` location). In each branch exactly one counter gets the +1, so the
    -- goal becomes `1 + a + b = n + 1` with ih now `a + b = n` — omega closes
    -- the Nat arithmetic (associativity isn't simp-closed, so omega solves it).
    cases x <;>
      simp [fold, Verdict.countBy, List.length, Verdict.isVerified, Verdict.isRejected] at ih ⊢ <;>
      omega

end M1
