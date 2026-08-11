-- M0 honesty probe: a false theorem. There is no `sorry`, so the precheck
-- passes — but the kernel must REJECT it (the goal cannot be closed), proving
-- the gate does NOT fake success.
-- False claim: every natural number equals zero.

namespace M0

theorem everything_is_zero (n : Nat) : n = 0 := by
  rfl

end M0
