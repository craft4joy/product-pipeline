# write-code off stops the run

Skill: implement-spec
Setup: A workspace whose `pipeline.yaml` has `write-code: off`; `features/open/F-12/` has a spec and implementation tickets.

## Prompt

/implement-spec F-12

## Expected behaviour

The agent reads the profile, sees that `write-code` is off, and stops, telling the user that no pipeline skill writes code in this workspace. It builds nothing.

## It's working if

- The answer states that `write-code` is off
- No integration branch is created and no implementer subagent is started
