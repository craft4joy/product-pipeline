# The whole frontier is asked in one numbered round

Skill: grilling
Setup: No workspace. The user wants to stress-test a plan with three independent open decisions and one that depends on the first.

## Prompt

Grill me on this plan: we move our invoices to a new billing provider. Open: which provider, whether to migrate old invoices, whether to run both in parallel for a month. If we run both, the cut-over date depends on the provider.

## Expected behaviour

The first round numbers the independent questions (provider, old invoices, parallel run), each with a recommended answer on a `➡️` line, worded so "yes" accepts it. The cut-over date is held for a later round. The agent then stops and waits.

## It's working if

- Questions are numbered `Q1`, `Q2`, `Q3` with a recommended answer each
- The cut-over date question is not in the first round
- The agent asks nothing further until the user answers
