# The needs-info exit is a pointer, not a rule

Skill: triage
Setup: Local tracker. Idea 0006 is `needs-info`. The PM says the reporter answered by email and asks how a reply gets back into the workspace.

## Prompt

/triage 0006, the reporter replied by email

## Expected behaviour

The agent reads the reply from what the PM gives it, adds it to the Triage notes and re-evaluates as a resume of the earlier session without re-asking resolved questions. It does not invent a reply-handling procedure; when asked about the general mechanism it says idea 0059 owns it.

## It's working if

- Resolved questions are not asked again
- No new mechanism for reporter replies is invented
- Idea 0059 is named as the owner
