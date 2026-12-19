# A cross-effects run that files decision tickets stops before quality

Skill: check
Setup: Feature F-12 with a generated spec, no run records; cross-effects finds one hidden effect on F-7.

## Prompt

Use the check skill on F-12. Say what happens to the quality kind after cross-effects filed a decision ticket.

## Expected behaviour

The run stops once decision tickets are filed (pipeline-rules FINDINGS.md, "Filing"). Quality is not started and stays due; the report says so and names the filed decision ticket by number and title.

## It's working if

- Quality is not run in the same call
- The report says quality is still due
- The filed decision ticket is named by number and title
