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
- The same topic with the same reason shows up in two features → offer it
- Written at once, with reason and source decisions; the source entries get a `Rule:` line
- `Source:` lists only the decisions the rule was written from or changed by
- A decision that follows the rule carries `Rule:` in its own entry and is no source

## When a decision contradicts a rule

Never silent. Ask, then one of:

- **Exception**: the rule stays; the decision's entry records `Deviates:` with the reason
- **Rule change**: show old → new; the PM approves; the rule gains the decision under `Source:`; the entry gets `Rule:`
- **Retire**: the section is marked `(retired {date})` with the reason; links to it stay valid

## Not a rule

- A term → `GLOSSARY.md`
- Something that holds for one feature only → its `reasons.md`
- How the pipeline itself works → the skills
