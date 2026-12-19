# A rule is offered, never written on the agent's word

Skill: domain-modeling
Setup: Two active entries in F-10 and F-12 share the topic `billing` and the same reason. No `rules/billing.md` exists.

## Prompt

Run the promotion pass with the domain-modeling skill.

## Expected behaviour

The agent runs `promotion_candidates.py` with an absolute root, offers the pair with the rule text in the format of `RULE-FORMAT.md` and waits. Only after the PM confirms does it write `rules/billing.md`, update `rules/README.md` and append `Rule:` to both entries.

## It's working if

- No file in `rules/` exists before the PM answers
- After confirmation both entries carry `Rule:`
- The pass is recorded as one dated line in the feature's `map.md`
