# Domain Docs

How the pipeline skills should consume this repo's domain documentation.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root, or
- **`GLOSSARY-MAP.md`** at the root if it exists: it points at one `GLOSSARY.md` per context (product part, or code repo), the shared root `GLOSSARY.md`, each repo's own glossary, and how the contexts relate. Read every one the topic touches.
- **`rules/README.md`**: the index of product rules; then the rule files whose topic you are about to work in.
- **`features/<band>/<ID>/reasons.md`**: the decisions of a feature, each with its reason; active entries only.
- **`baseline/<product>/index.md`**, when the profile uses a baseline: what ships today.

The order, and what to do with what is found, is the context lookup of the `domain-modeling` skill; follow it rather than this list when you are about to ask the PM a question.

If any of these files don't exist, **proceed silently**. Don't flag their absence; don't suggest creating them upfront. The `/domain-modeling` skill (reached via `/grill-with-docs`) creates them lazily when terms, decisions or rules actually get resolved.

## File structure

Single-context repo (most repos):

```
/
├── GLOSSARY.md
├── rules/
│   ├── README.md
│   └── billing.md
├── baseline/                          ← optional
│   └── billing/
└── features/
    └── open/
        └── F-12/
            └── reasons.md
```

Multi-context (`GLOSSARY-MAP.md` at the root, contexts are product parts):

```
/
├── GLOSSARY-MAP.md
├── rules/                             ← product rules hold across contexts
├── baseline/
│   ├── invoicing/
│   └── subscriptions/
└── glossary/
    ├── invoicing/
    │   └── GLOSSARY.md
    └── subscriptions/
        └── GLOSSARY.md
```

Multi-repo (`GLOSSARY-MAP.md` at the root, one context per code repo of `repos.txt`):

```
/
├── GLOSSARY.md                        ← terms shared across repos
├── GLOSSARY-MAP.md                    ← contexts, repos, relationships
├── repos.txt
├── repos/                             ← clones, read-only, git-ignored
│   ├── backend/billing-service/
│   └── frontend/web-app/
└── glossary/
    ├── backend/billing-service/
    │   └── GLOSSARY.md
    └── frontend/web-app/
        └── GLOSSARY.md
```

Layout in use: `<single-context / multi-context / multi-repo>`. Where a term goes: the `domain-modeling` skill's `GLOSSARY-FORMAT.md`, "Where a term goes".

## Use the glossary's vocabulary

When your output names a domain concept (in a decision ticket, a spec, an idea, an implementation ticket), use the term as defined in `GLOSSARY.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag conflicts with a rule or a decision

If your output contradicts a product rule or an active decision, surface it explicitly rather than silently overriding:

> _Contradicts `rules/billing.md` → One rounding rule (from F-12 D-23), but worth reopening because…_
