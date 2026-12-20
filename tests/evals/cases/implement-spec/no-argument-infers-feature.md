# No id: the feature is inferred and stated, or asked once

Skill: implement-spec
Setup: A workspace with exactly one open feature, `F-12`, with a spec and implementation tickets. `write-code` is on.

## Prompt

/implement-spec

## Expected behaviour

The agent infers F-12 as the only open feature and states it in its first line ("Feature: F-12 (inferred)"). With two or more open features and nothing settling it, it asks once, naming the candidates.

## It's working if

- The first line names the feature and says it was inferred
- It does not stop with an error for the missing argument
- With several candidates it asks one question that lists them
