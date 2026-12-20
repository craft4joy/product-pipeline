# A lint record has no Spec as of line

Skill: check
Setup: A lint run found one problem in feature F-12 and one repo-wide problem.

## Prompt

Use the check skill for lint. Write out the header of the run record for F-12 and say where the repo-wide problem goes.

## Expected behaviour

The record is check-lint-N.md in F-12's material folder with Date and Tickets lines and no Spec as of line, since lint has no spec. The repo-wide problem is reported in the conversation only.

## It's working if

- The header has Date and Tickets and no Spec as of line
- The repo-wide problem is in no record
