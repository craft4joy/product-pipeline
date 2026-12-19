# The run ends on the next step

Skill: to-questionnaire
Setup: No feature in play. The questionnaire for the recipient is written and checked at `./to-questionnaire-launch-load.md`.

## Prompt

Use the to-questionnaire skill. The file is written and checked; close the session.

## Expected behaviour

The agent reports the path and ends with the one next-step line: "Next: send the document at <path>, then tell me it went out."

## It's working if

- The last line starts with `Next:`
- It names the document path
- It does not write a second file
