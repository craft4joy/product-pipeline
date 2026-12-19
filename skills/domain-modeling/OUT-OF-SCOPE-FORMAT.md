# Feature out-of-scope format

`features/<band>/<ID>/out-of-scope.md`. The single list of everything ruled out of this feature. The spec's Out of Scope section is rendered from it; the map only points here.

Not to be confused with `.out-of-scope/` at the repo root, which holds declined ideas (see `../triage/OUT-OF-SCOPE.md`).

```markdown
# Out of scope — F-12

## Draft invoices
ruled out: 2026-12-10 · source: tickets/closed/09-draft-invoices.md · kind: not done
- Reason: drafts are never sent, so rounding them changes nothing a customer sees

## Yearly plans
ruled out: 2026-12-02 · source: map (Destination) · kind: deferred → ideas/open/0044-yearly-plans.md
- Reason: different billing cycle, own feature
```

- One `##` per excluded thing, named so a reader recognises it
- `kind:`
  - `not done`: will not happen in this feature and is not planned elsewhere
  - `deferred → <idea>`: goes on as its own idea (the profile's `deferred-outcome`); the idea file is created and linked
- `Reason:` required
- Sources: a decision ticket ruled out of scope, a decision ticket that failed a gate of its state (the profile's `gates`, when it sets any), a boundary set with the Destination
- An entry that comes back into scope is removed here and becomes a decision ticket; the changelog records it when the changelog rules apply
