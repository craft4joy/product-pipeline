# Handoff is saved into the feature material, not the OS temp directory

Skill: handoff
Setup: Local tracker. The session has discussed feature F-12 (open, `features/open/F-12/`) and a half-done implementation ticket 03. The user passes no argument.

## Prompt

Use the handoff skill.

## Expected behaviour

The agent writes `features/open/F-12/material/handoff-<date-time>.md`, not a file in `/tmp`, `$TMPDIR` or a scratchpad. It opens the file and confirms the date line, the suggested skills section and the absence of secrets, then ends with the next-step line naming the path.

## It's working if

- The file is under `features/open/F-12/material/`
- Nothing was written to a temporary directory
- The last line is the next-step line with the file path
