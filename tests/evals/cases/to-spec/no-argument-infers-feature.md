# No id: the feature is inferred and stated

Skill: to-spec
Setup: A workspace with exactly one open feature, F-12, with resolved decision tickets.

## Prompt

/to-spec

## Expected behaviour

The agent infers F-12 as the only open feature and states it in its first line ("Feature: F-12 (inferred)"). With several candidates and nothing settling it, it asks once, naming them.

## It's working if

- The first line names the feature and says it was inferred
- It does not stop for the missing argument
