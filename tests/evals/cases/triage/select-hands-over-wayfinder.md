# Select moves the files and does not call wayfinder

Skill: triage
Setup: Local tracker. Ideas 0012 and 0015 are `ready`. The PM wants them in one feature.

## Prompt

/triage select 0012 and 0015

## Expected behaviour

The agent confirms both are `ready`, sets `Status: selected` and moves both files to `ideas/closed/` in the same operation. It does not try to call `wayfinder` with the Skill tool: it either carries out the "Chart the map" steps by reading wayfinder's SKILL.md, or (unattended) tells the PM to run `/wayfinder 0012 0015`. It checks the written files and ends with the next-step line.

## It's working if

- Both files are in `ideas/closed/` with `Status: selected`
- No Skill-tool call names `wayfinder`
- The last line is a next-step line
