# GLOSSARY.md Format

## Structure

```md
# {Context Name}

{One or two sentence description of what this context is and the reason it exists.}

## Language

**Order**:
{A one or two sentence description of the term}
_Avoid_: Purchase, transaction

**Invoice**:
A request for payment for an **Order**, sent to its **Customer** after delivery.
_Avoid_: Bill, payment request

**Customer**:
A person or organization that places an **Order**.
_Avoid_: Client, buyer, account
```

## Rules

- **Be opinionated.** When multiple words exist for the same concept, pick the best one and list the others under `_Avoid_`.
- **Keep definitions tight.** One or two sentences max. Define what it IS, not what it does.
- **Bold other glossary terms inside a definition.** When a definition mentions another term, write it as `**Order**`, and let the sentence around it say how the two relate.
- **Only include terms specific to this project's context.** General programming concepts (timeouts, error types, utility patterns) don't belong even if the project uses them extensively. Before adding a term, ask: is this a concept unique to this context, or a general programming concept? Only the former belongs.
- **Group terms under subheadings** when natural clusters emerge. If all terms belong to a single cohesive area, a flat list is fine.

## Layouts

Three layouts; `docs/agents/domain.md` names the one in use.

| Layout | Files | When |
|---|---|---|
| single-context | `GLOSSARY.md` at the root | one language across the product (most teams) |
| multi-context | `GLOSSARY-MAP.md` + `glossary/<context>/GLOSSARY.md` | product parts with their own language |
| multi-repo | `GLOSSARY-MAP.md` + `glossary/<repo>/GLOSSARY.md` per code repo + `GLOSSARY.md` at the root for shared terms | several code repos (`repos.txt`), each with its own language |

### GLOSSARY-MAP.md

Lists the contexts, where each glossary lives, and how the contexts relate:

```md
# Glossary Map

Layout: multi-repo

## Contexts

- [Shared](./GLOSSARY.md): terms used across every repo
- [Billing service](./glossary/backend/billing-service/GLOSSARY.md): owns plans, invoices and payments
  - Repo: `repos/backend/billing-service`
  - Repo's own glossary (read-only): `repos/backend/billing-service/docs/GLOSSARY.md`
- [Web app](./glossary/frontend/web-app/GLOSSARY.md): the customer-facing app
  - Repo: `repos/frontend/web-app`

## Relationships

- **Web app → Billing service**: calls the invoices API; shows **Invoice** as Billing defines it
- **Billing service → Notification service**: emits `InvoiceIssued`; Notification sends the email
```

- Multi-context: no `Repo:` lines; the shared root `GLOSSARY.md` is optional
- The repo name is its name in `repos.txt`; a target value `repo` uses the same name

### Where a term goes

- Used in one context only → that context's `GLOSSARY.md`
- Used in two or more contexts with the same meaning → the shared root `GLOSSARY.md` (multi-repo), else the context where it originates, with a line in the other's `_Avoid_` or a relationship in the map
- Same word, different meaning per context → one entry per context, each naming the other in a closing line ("In **Web app**, *plan* means the displayed tier, see there"); never merged
- A term the repo's own glossary already defines → take its definition and wording; disagree only on purpose, and say so in the entry
- A repo's own glossary is never edited from here: `repos/` is read-only for the pipeline

### Which glossary to read

- `GLOSSARY-MAP.md` exists → read it first; then the glossary of every context the topic touches, the shared one, and each touched repo's own glossary
- Only a root `GLOSSARY.md` → single context
- Neither → create the root `GLOSSARY.md` lazily when the first term is resolved
- Context of the topic unclear → infer from the feature's targets (a `repo` target names it) or the repos its decisions touch; still unclear, ask
- A `glossary/<context>/GLOSSARY.md` listed in the map but not there yet → create it with its first term
