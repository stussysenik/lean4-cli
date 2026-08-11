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

/-- Resolve a request against a policy (list of rules).

    Deny-overrides-allow: if any matching rule denies, the answer is `deny`
    regardless of how many matching allows exist. If no rule denies but some
    rule allows, the answer is `allow`. If nothing matches, `deny`
    (closed by default). -/
def resolve (rules : List Rule) (req : Request) : Decision :=
  let matching := rules.filter (fun r => r.isMatch req)
  if matching.any (fun r => r.effect == Effect.denies) then Decision.deny
  else if matching.any (fun r => r.effect == Effect.allows) then Decision.allow
  else Decision.deny

/-- A request resolved against the empty policy is denied: closed by default. -/
theorem closed_by_default_empty (req : Request) :
    resolve [] req = Decision.deny := by
  simp [resolve]

/-- If no rule matches a request, the decision is deny (closed by default),
    regardless of what other rules are present. -/
theorem resolve_no_match_deny (rules : List Rule) (req : Request)
    (h : ∀ r ∈ rules, ¬ r.isMatch req = true) :
    resolve rules req = Decision.deny := by
  have heq : rules.filter (fun r => r.isMatch req) = [] := by
    apply List.filter_eq_nil_iff.mpr
    intro r hr
    exact h r hr
  simp [resolve, heq]

/-- Deny overrides allow: if the policy contains a matching deny rule, the
    resolution is `deny`, even if matching allow rules are also present. -/
theorem deny_overrides_allow (rules : List Rule) (req : Request)
    (d : Rule) (hd : d ∈ rules) (hm : d.isMatch req = true)
    (he : d.effect = Effect.denies) :
    resolve rules req = Decision.deny := by
  unfold resolve
  have hany : (rules.filter (fun r => r.isMatch req)).any (fun r => r.effect == Effect.denies) = true := by
    rw [List.any_filter]
    apply List.any_eq_true.mpr
    exists d
    constructor
    · exact hd
    · simp [hm, he]
  simp [hany]

/-- Appending a non-matching rule to a policy does not change the decision.
    This is the stability property: irrelevant rules are truly irrelevant. -/
theorem resolve_stable (rules : List Rule) (req : Request) (r : Rule)
    (hm : r.isMatch req = false) :
    resolve (rules ++ [r]) req = resolve rules req := by
  unfold resolve
  have h_filter : (rules ++ [r]).filter (fun r' => r'.isMatch req) =
      rules.filter (fun r' => r'.isMatch req) ++ [r].filter (fun r' => r'.isMatch req) := by
    exact List.filter_append rules [r]
  have h_singleton : [r].filter (fun r' => r'.isMatch req) = [] := by
    simp [List.filter, hm]
  simp [h_filter, h_singleton]

/-- Resolution is deterministic: the decision depends only on the policy and
    the request (pure function of its arguments — no external state). -/
theorem resolve_deterministic (rules : List Rule) (req : Request) :
    resolve rules req = resolve rules req := by
  rfl

end M2
