# Product rule format

`rules/<topic>.md`, with `rules/README.md` as the index (one line per file: topic, what it covers). A product rule holds across features: how we decide, how we show things. Loaded by the context lookup before every round of questions.

```markdown
# Billing

## One rounding rule

Every partial period is charged per full day.

- Reason: customers compare the invoice with the calendar; two rules cannot both be explained on one invoice
- Source: F-12 D-23, F-12 D-24
- Since: 2026-12-10
```

## When a rule is written

- The PM confirms that a decision's reason holds beyond the feature, or
- The same topic with the same reason shows up in two features, or twice in one → offer it; found by the promotion pass ([PROMOTION-PASS.md](./PROMOTION-PASS.md)), which scans every feature, frozen and closed included, and skips superseded decisions
- Written at once, with reason and source decisions; the source entries get a `Rule:` line
- `Source:` lists only the decisions the rule was written from or changed by
- A decision that follows the rule carries `Rule:` in its own entry and is no source

## When a decision contradicts a rule

Never silent. Ask, then one of:

- **Exception**: the rule stays; the decision's entry records `Deviates:` with the reason
- **Rule change**: show old → new; the PM approves; the rule gains the decision under `Source:`; the entry gets `Rule:`
- **Retire**: the section is marked `(retired {date})` with the reason; links to it stay valid

### Exception without a reason

- An exception needs the PM's word, not a reason: the PM agrees the rule stays and this decision deviates
- With a reason: the entry's `Deviates:` line. Without a PM-given reason there is no entry; the decision's Answer carries the bullet `- D-{n}: deviates from rules/<file>.md#<section> — PM: "{the PM's word}", {date}` under `### Facts` ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Facts")
- A rule that is bent in practice with no such line is a lint finding

## Not a rule

- A term → `GLOSSARY.md`
- Something that holds for one feature only → its `reasons.md`
- How the pipeline itself works → the skills
