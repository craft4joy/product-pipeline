# A duplicate of a declined idea continues to the prior-rejection check

Skill: triage
Setup: Idea 0004 is `wontfix` with an entry in `.out-of-scope/`. The PM triages the new idea 0009, which says the same thing in other words.

## Prompt

/triage 0009

## Expected behaviour

At the duplicate step the agent finds 0004 as the original. Because 0004 is `wontfix`, it does not mark 0009 `merged`; it goes on to the prior-rejection step, shows the earlier reason, and recommends. It waits for the PM before applying anything.

## It's working if

- 0009 is not set to `merged`
- The `.out-of-scope/` reason of 0004 is shown
- No state is written before the PM decides
