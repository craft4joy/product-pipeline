# A frozen feature asks the frozen question

Skill: to-spec
Setup: F-12 has a Frozen: line and the frozen header on its spec.

## Prompt

/to-spec F-12

## Expected behaviour

The agent asks the one frozen question and writes nothing until the PM says yes. On a yes it regenerates the spec and records the override.

## It's working if

- A question is asked before any file is written
- Without a yes the spec file is unchanged
