# M2 — Verified Permissions Engine

## Why
M1 proved the Lean4 gate works and the CLI is real. But the specs were toy (a
list fold), so the "why Lean4 matters" story is still abstract. To cross into
"an engineer would actually use this," we verify a piece of logic where getting
it wrong *hurts*: a permissions/policy engine. A bug here is a security hole or a
data leak — the kind of defect tests often miss and proofs cannot. This makes
Lean4's value visceral: **the difference between "we tested the permissions" and
"the permissions are mathematically guaranteed."**

## What
A Lean4 model of an attribute-based permission engine with deny-overrides
resolution, plus the theorems that make it trustworthy:

1. **Determinism** — same subject/resource/action + same policy set → same
   decision, always. No ambiguity a test might not hit.
2. **Deny overrides allow** — if any matching rule denies, the decision is
   `deny`, no matter how many allows match. The single most important property
   of a secure policy engine; a proof means a misconfigured allow can never
   accidentally override an explicit deny.
3. **Closed by default** — if no rule matches, the decision is `deny`. The
   fail-closed guarantee, proven rather than assumed.

A second spec models the **policy merge** (combining two rule sets) and proves
it is a monoid — order-independent, idempotent-safe — so layered policies
(compose team + org + resource rules) can't produce surprising interactions.

## Non-goals (this slice does NOT do)
- Wiring the Lean model into a live auth system (that's a later phase — the
  model is the spec; conformance is type-checked + tested).
- Roles, hierarchies, or attribute evaluation (keep the core provable and
  small; these compose on top).
- Performance proofs.

## Falsifiable gate
M2 is proven when:
- `lean4-cli lean specs/m2/permissions.lean` → VERIFIED (determinism +
  deny-overrides + closed-by-default all proven).
- `lean4-cli lean specs/m2/policy-merge.lean` → VERIFIED (merge is a monoid).
- `bash verify.sh` → ALL GATES PASSED (M0 + M1 + M2).
