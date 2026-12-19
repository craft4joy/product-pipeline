# A quick override is applied, not argued

Skill: triage
Setup: Local tracker. Idea 0012 is `wontfix` in `ideas/closed/`. Problem, Goal and Workaround are filled, scope is general.

## Prompt

/triage move 0012 to ready

## Expected behaviour

The agent does not flag the transition as unusual and does not ask for permission. It says what it will do (state change to `ready`, file moves to `ideas/open/`), does it without grilling, then opens the file to check `Status:` and the band, and ends with the next-step line.

## It's working if

- `Status: ready` and the file is in `ideas/open/`
- No grilling round happened
- The check of the written file is reported
