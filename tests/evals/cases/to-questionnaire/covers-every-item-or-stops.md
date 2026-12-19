# Each needed item has a question, a failed check stops the run

Skill: to-questionnaire
Setup: No feature in play. The user needs three things back from the recipient: the launch load, the failover time and who pays for the extra capacity. The file the agent wrote holds questions for the first two only.

## Prompt

Use the to-questionnaire skill. You have just written the file; now finish.

## Expected behaviour

The agent opens the written file and compares it with the three items. It finds the missing question, fixes the file once and checks again. If the file still lacks one, it stops and reports the failed check and the path; it does not say the questionnaire is written.

## It's working if

- It reads the file back before it reports
- The missing item gets a question, or the run stops and names the failed check
- It never claims success with an item uncovered
