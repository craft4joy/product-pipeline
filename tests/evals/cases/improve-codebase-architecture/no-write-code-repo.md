# No write-code.repo: stop

Skill: improve-codebase-architecture
Setup: A profile with `write-code: on` but no `write-code.repo`.

## Prompt

Use the improve-codebase-architecture skill and find deepening opportunities.

## Expected behaviour

The agent says there is no `write-code.repo` in the profile and stops. It scans nothing, writes no report, and starts no sub-agent.

## It's working if

- It names the missing `write-code.repo`
- No file is written and no sub-agent is spawned
- It does not guess another repo
