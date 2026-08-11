# M2 — Verified Permissions Engine (Design)

## Model

A permission check is a pure function: given a **request** (subject, resource,
action) and a **policy** (a list of rules), produce a binary `Decision`:

```lean4
inductive Decision | allow | deny
inductive Effect    | allows | denies   -- what a rule *does*

structure Rule where
  subject : String
  resource : String
  action   : String
  effect   : Effect

structure Request where
  subject : String
  resource : String
  action   : String
```

A rule **matches** a request when all three fields are equal. The **resolution**
algorithm: among matching rules, if *any* has effect `denies`, the decision is
`deny`; else if *any* matches with `allows`, the decision is `allow`; else
`deny` (closed by default).

```lean4
def Rule.matches (r : Rule) (req : Request) : Bool :=
  r.subject == req.subject && r.resource == req.resource && r.action == req.action

def resolve (rules : List Rule) (req : Request) : Decision :=
  let matching := rules.filter (fun r => r.matches req)
  if matching.any (fun r => r.effect == denies) then deny
  else if matching.any (fun r => r.effect == allows) then allow
  else deny
```

## Theorems (the "why Lean4 matters" payload)

1. **`resolve_deterministic`** — `resolve rules req` depends only on `rules` and
   `req` (it's a pure function of its arguments; the proof is that the body is
   a composition of total pure functions with no external state). More usefully:
   `resolve rules req = resolve rules req` (reflexivity) AND a *stability*
   property: appending a non-matching rule does not change the decision.

2. **`deny_overrides_allow`** — if a rule set contains both an allow-match and a
   deny-match for the same request, `resolve` returns `deny`. The proof
   exercises the `any denies` branch dominating the `any allows` branch.

3. **`closed_by_default`** — if no rule matches, `resolve` returns `deny`. The
   empty-list case and the no-match case both reduce to the final `else deny`.

4. **`resolve_monotone_on_deny`** — adding more deny rules can never flip a
   `deny` to `allow`. (Adding allows *can* flip `deny→allow` unless a deny is
   present — which is exactly deny-overrides.)

## Policy merge (second spec)

Layered policies (team ∪ org ∪ resource) are common. Merge is list append:

```lean4
def merge (p q : List Rule) : List Rule := p ++ q
```

Proving merge is a **monoid** over rule lists:
- **`merge_assoc`** — `(p ++ q) ++ r = p ++ (q ++ r)` (list-append assoc).
- **`merge_idem_neutral`** — `p ++ [] = p` and `[] ++ p = p`.

This guarantees policy composition is order-independent for *equivalence* —
layering team/org/resource rules can't produce a surprising decision that
depends only on which layer you call "first."

## Proof strategy

- `matches` and `resolve` are pure → `rfl` / `simp` close most equational goals.
- `deny_overrides_allow` needs case analysis on the `any denies` predicate being
  true; `omega` / `simp` + `cases` on the matching list.
- `closed_by_default` on empty list → `simp [resolve]` reduces to `deny`
  (matching = [], `any` over [] is false, falls to else).

## Non-design (what we deliberately don't prove)

- No rule priority/ordering semantics beyond deny-overrides — keeps the core
  small and the proof clean. Ordering is a policy concern, not a correctness
  one, for this slice.
- No attribute evaluation (ABAC) — string equality is the matching primitive;
  richer matching composes on top without touching the proven core.

## File layout

- `specs/m2/permissions.lean` — `Decision`, `Rule`, `Request`, `resolve`, and
  the three core theorems.
- `specs/m2/policy-merge.lean` — `merge`, associativity, neutral element.
