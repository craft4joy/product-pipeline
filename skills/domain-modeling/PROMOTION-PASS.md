# Promotion pass

Finds reasons that hold beyond one feature and offers them to the PM as product rules. The single definition; `domain-modeling` runs it, the move to the handover state reminds when it did not run (`status.py move`, check `no-promotion-pass`).

## When

- After a feature's decisions are settled, before its move to the handover state
- On the PM's request, at any time

## Steps

1. Run `python3 scripts/promotion_candidates.py --root <workspace root>` (this skill's folder). It reads `features/*/*/reasons.md` of every feature: active, frozen and closed alike. Superseded entries and entries that already carry `Rule:` are skipped
2. A candidate is two or more entries that share a topic and state the same reason, by text and by topic, inside one feature or across features. Read the script's list, drop false matches, and add repeats the script missed
3. Offer each candidate to the PM: the entries, their shared reason, the rule text in the form of [RULE-FORMAT.md](./RULE-FORMAT.md). The PM confirms, edits or declines; a rule is never written on the agent's word
4. Confirmed → write the rule in `rules/` (the one home of product rules and process rules alike), update `rules/README.md`, append `Rule:` to every source entry
5. Record the run as one dated line under Notes in the feature's `map.md`: `{date}: promotion pass: {n} candidate(s), {m} promoted`. A pass outside a feature leaves no line

The reason is the PM's; an agent view is never promoted.
