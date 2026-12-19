# domain-modeling

## What it does

Keeps the product's language and decisions straight while you design. It calls out terms that clash with the glossary, writes resolved terms into `GLOSSARY.md`, and when a decision ticket resolves it writes the Answer, the decision's reason, any product rule and any out-of-scope entry. It then reads back what it wrote.

## When to use it

- You discuss a term, or edit the glossary
- A decision ticket is being resolved and its reason, a rule or an exclusion is to be recorded
- To only read the glossary for vocabulary, no skill is needed
- To move the ticket to closed or update the map, `wayfinder` does that

## Common questions

**Why does it ask for a reason after every decision?**
A reason is recorded only when you give it; `yes` alone records the decision without one, and it is not asked again.

**Why is there no entry for a decision I accepted with a bare `yes`?**
Entries hold the PM's reasons. The decision stands complete in its Answer with a marker.

**Will it write a product rule on its own?**
No. It offers one and writes it after you confirm.

## It's working if

- Each resolved decision is in its Answer, and in `reasons.md` when you gave a reason
- A resolved term is in `GLOSSARY.md` with no implementation detail
- The last line names the next step

## The practice behind it

Decision records: each decision is kept with its reason, status and successor, in the sense of the architecture decision record. Source: Nygard, [Documenting Architecture Decisions](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions). The glossary follows the ubiquitous language of Evans, [Domain-Driven Design](https://www.domainlanguage.com/ddd/).
