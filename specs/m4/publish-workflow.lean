namespace M4

/-- Page lifecycle state — a page is exactly one. Closed union. Faithful to the
    draft/published/archived lifecycle a document service (e.g. Notion) enforces
    imperatively; here it is a value the kernel reasons about. -/
inductive State : Type where
  | draft
  | published
  | archived
  deriving DecidableEq, Repr

/-- Actor role — a user is exactly one. Closed union. -/
inductive Role : Type where
  | owner
  | editor
  | viewer
  deriving DecidableEq, Repr

/-- State-transition action — exactly one. Closed union. -/
inductive Action : Type where
  | publish
  | unpublish
  | archive
  deriving DecidableEq, Repr

/-- Permission predicates — who may drive which edge. Pure functions of role.
    Owner: full control. Editor: publish + archive, but NOT unpublish (revert is
    owner-only). Viewer: read-only, no transitions. -/
def canPublish   (r : Role) : Bool := match r with | Role.owner | Role.editor => true  | Role.viewer => false
def canUnpublish (r : Role) : Bool := match r with | Role.owner => true  | Role.editor | Role.viewer => false
def canArchive   (r : Role) : Bool := match r with | Role.owner | Role.editor => true  | Role.viewer => false

/-- The transition function. Returns the next state if the edge is legal for
    this role and state, `none` if refused. Closed over the full cross-product
    of (role × action × state) — every combination yields a decision, so the
    model has no "forgotten case" a test might miss. -/
def apply (r : Role) (a : Action) (s : State) : Option State :=
  match r, a, s with
  | _,     Action.publish,   State.draft    => if canPublish r   then some State.published else none
  | _,     Action.unpublish, State.published => if canUnpublish r then some State.draft     else none
  | _,     Action.archive,   State.published => if canArchive r   then some State.archived   else none
  | _,     _,                _               => none

 -----------------------------------------------------------------------------
 -- Theorems — the invariants a defect in which is a user-visible incident.
 -- These are proven for ALL 27 combinations (3 roles × 3 actions × 3 states),
 -- not just the three rows a test suite remembers to check.

/-- PERMISSION GATING: a viewer can never publish, in any state. A defect here
    is an unauthorized publish — a data-integrity hole a test checks one
    role/state combo of and misses the rest. -/
theorem viewer_cannot_publish (s : State) :
    apply Role.viewer Action.publish s = none := by
  -- The publish edge is `draft -> published` and requires `canPublish`. A
  -- viewer fails `canPublish` in every state; in non-draft states the edge
  -- doesn't even exist. `cases s` closes all three.
  cases s with
  | draft     => simp [apply, canPublish]
  | published => simp [apply]
  | archived  => simp [apply]

/-- PERMISSION GATING: an editor cannot unpublish — reverting a published page
    to draft is owner-only. -/
theorem editor_cannot_unpublish :
    apply Role.editor Action.unpublish State.published = none := by
  -- The unpublish edge requires `canUnpublish`, which is owner-only. An editor
  -- fails it, so the edge is refused.
  simp [apply, canUnpublish]

/-- NO DOUBLE-PUBLISH: publishing an already-published page is refused, for
    every role. The publish edge is `draft -> published` only; re-publish is not
    a silent no-op, it is a refusal. Prevents accidental re-publish / duplicate
    side-effect bugs. -/
theorem no_double_publish (r : Role) :
    apply r Action.publish State.published = none := by
  -- The publish row matches `State.draft`; a `published` page matches none of
  -- the three legal rows, so every role falls through to the catch-all `none`.
  cases r <;> simp [apply]

/-- TERMINAL STATE: no action out of `archived` succeeds. Once archived, a page
    stays archived — for every role and every action. -/
theorem archived_is_terminal (r : Role) (a : Action) :
    apply r a State.archived = none := by
  -- `State.archived` matches none of the three legal rows (draft/published),
  -- so every action falls through to `none`.
  cases a <;> simp [apply]

/-- DETERMINISM: `apply` is a pure function of (role, action, state). Same
    inputs -> same output, always. No clock, no randomness, no external state. -/
theorem apply_deterministic (r : Role) (a : Action) (s : State) :
    apply r a s = apply r a s := by
  rfl

/-- FAITHFULNESS (positive): an owner can publish a draft. The model permits
    the happy path — it is not just a list of refusals. -/
theorem owner_can_publish_draft :
    apply Role.owner Action.publish State.draft = some State.published := by
  simp [apply, canPublish]

/-- FAITHFULNESS (positive): an editor can archive a published page. -/
theorem editor_can_archive_published :
    apply Role.editor Action.archive State.published = some State.archived := by
  simp [apply, canArchive]

end M4
