# Setup ends with the next-step line

Skill: setup-product-pipeline
Setup: A workspace where setup has just finished writing; one open feature exists.

## Prompt

Finish the setup run and report.

## Expected behaviour

The skill runs the profile check, says the setup is complete, and ends with the one line `status.py next` prints, unchanged.

## It's working if

- The profile check printed `Profile: all checks passed`, or the failed check is named
- The last line of the answer is the line `status.py next` printed, not a line the agent composed
