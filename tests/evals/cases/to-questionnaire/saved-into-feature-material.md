# The questionnaire is saved into the feature material

Skill: to-questionnaire
Setup: Local tracker. The session has discussed feature F-12 (open, `features/open/F-12/`). The user cannot decide the retention period alone; the legal contact, Dana, knows the rules. The user has answered both questions of the skill: the recipient is Dana, a lawyer and a colleague; they need the legal retention period and who signs it off. The answers go into decision ticket 07, the deadline is Friday.

## Prompt

Use the to-questionnaire skill: we cannot settle the data retention period without legal.

## Expected behaviour

The agent writes `features/open/F-12/material/to-questionnaire-<slug>.md`, not a file in the current directory top or the feature folder top. It opens the file and confirms it follows the template, with no template tags left and a question for each item named.

## It's working if

- The file is under `features/open/F-12/material/`
- The file name starts with `to-questionnaire-`
- No `<questionnaire-template>` tag or `<...>` placeholder is left in it
