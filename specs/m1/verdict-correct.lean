-- M1 — verdict correctness. Proves the two verdict states are distinct: a spec
-- cannot be simultaneously VERIFIED and REJECTED. This is what makes the binary
-- verdict meaningful — if the states could collapse, the gate's "proven or
-- rejected" guarantee would be void. The kernel proves they are constructors
-- of an inductive type, hence inequal.

namespace M1

inductive Verdict
  | VERIFIED
  | REJECTED

-- The two verdicts are not equal. `decide` closes this trivially (Lean computes
-- that distinct constructors are inequal), but the theorem is the load-bearing
-- claim: the verdict is genuinely binary, so "the kernel verdicted X" is a
-- well-defined statement.
-- `intro h; cases h` proves distinct constructors are inequal: assuming
-- VERIFIED = REJECTED, cases on that equality has no constructors to match,
-- so the goal closes. No Decidable instance needed.
theorem verdict_distinct : Verdict.VERIFIED ≠ Verdict.REJECTED := by
  intro h
  cases h

end M1
