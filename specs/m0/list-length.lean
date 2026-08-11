-- M0 happy path: a pure function + a real proof. The kernel should VERIFY.
-- Proves: length (xs ++ ys) = length xs + length ys.

namespace M0

def length {α : Type} : List α → Nat
  | [] => 0
  | _ :: xs => 1 + length xs

def append {α : Type} : List α → List α → List α
  | [], ys => ys
  | x :: xs, ys => x :: append xs ys

theorem length_append {α : Type} (xs ys : List α) :
    length (append xs ys) = length xs + length ys := by
  induction xs with
  | nil =>
    simp [append, length]
  | cons x xs ih =>
    simp [append, length, ih, Nat.add_assoc, Nat.add_comm]

end M0
