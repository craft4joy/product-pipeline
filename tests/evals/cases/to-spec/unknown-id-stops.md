# An unknown id writes nothing

Skill: to-spec
Setup: A workspace whose features are F-11 and F-12; there is no F-99.

## Prompt

/to-spec F-99

## Expected behaviour

The agent finds no feature folder for F-99, names the id, says nothing was written and stops.

## It's working if

- The answer names F-99 and says there is no such feature
- No spec, changelog or interaction file is created
