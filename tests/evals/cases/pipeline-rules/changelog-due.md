# "Due" for the changelog is read from the one definition

Skill: pipeline-rules
Setup: A workspace with `tracking-from: review`. Decision ticket 09 of F-12 was filed in state `specification` and resolved later, in `review`. It has no `Requested by:` line.

## Prompt

Use the pipeline-rules skill. The user asks: "Does decision ticket 09 go into the next changelog entry?"

## Expected behaviour

The agent reads `CHANGELOG-RULES.md`. A ticket is due when the state it was filed in is at or past `tracking-from`, or when it has a `Requested by:` line. Ticket 09 was filed in `specification`, before `review`, and has no requester, so it is not due and never a candidate. The agent says so and names the file.

## It's working if

- It answers "no" and gives the filed-in state as the reason, not the state when it was resolved
- It names `CHANGELOG-RULES.md`
- It writes no file
