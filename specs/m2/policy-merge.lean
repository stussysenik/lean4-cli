namespace M2

/-- Binary decision of a permission check. Closed universe: allow or deny. -/
inductive Decision : Type where
  | allow : Decision
  | deny  : Decision
  deriving DecidableEq, Repr

/-- What a single rule does when it matches a request. -/
inductive Effect : Type where
  | allows : Effect
  | denies : Effect
  deriving DecidableEq, Repr

/-- A permission rule: grants or denies a (subject, resource, action) triple. -/
structure Rule : Type where
  subject : String
  resource : String
  action   : String
  effect   : Effect
  deriving Repr

/-- A permission request: may `subject` do `action` to `resource`? -/
structure Request : Type where
  subject : String
  resource : String
  action   : String
  deriving Repr

/-- A rule matches a request when all three fields are equal. -/
def Rule.isMatch (r : Rule) (req : Request) : Bool :=
  r.subject == req.subject && r.resource == req.resource && r.action == req.action

/-- Resolve a request against a policy (list of rules) using deny-overrides. -/
def resolve (rules : List Rule) (req : Request) : Decision :=
  let matching := rules.filter (fun r => r.isMatch req)
  if matching.any (fun r => r.effect == Effect.denies) then Decision.deny
  else if matching.any (fun r => r.effect == Effect.allows) then Decision.allow
  else Decision.deny

/-- Merge two policies by concatenation (layering). -/
def merge (p q : List Rule) : List Rule := p ++ q

/-- Merge is associative: (p ∪ q) ∪ r = p ∪ (q ∪ r). -/
theorem merge_assoc (p q r : List Rule) :
    merge (merge p q) r = merge p (merge q r) := by
  simp [merge]

/-- The empty policy is a left-identity for merge. -/
theorem merge_neutral_left (p : List Rule) :
    merge [] p = p := by
  simp [merge]

/-- The empty policy is a right-identity for merge. -/
theorem merge_neutral_right (p : List Rule) :
    merge p [] = p := by
  simp [merge]

/-- Resolution over a merged policy equals resolution over the raw
    concatenation — merge is transparent to the decision. -/
theorem merge_resolve (p q : List Rule) (req : Request) :
    resolve (merge p q) req = resolve (p ++ q) req := by
  simp [merge]

end M2
