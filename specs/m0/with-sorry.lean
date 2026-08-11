-- M0 strictness probe: contains `sorry`. The gate must REJECT this BEFORE the
-- kernel even runs — proving the strict precheck (Axle-style) works.

namespace M0

def length {α : Type} : List α → Nat
  | [] => 0
  | _ :: xs => 1 + length xs

def append {α : Type} : List α → List α → List α
  | [], ys => ys
  | x :: xs, ys => x :: append xs ys

theorem length_append {α : Type} (xs ys : List α) :
    length (append xs ys) = length xs + length ys := by
  sorry

end M0
