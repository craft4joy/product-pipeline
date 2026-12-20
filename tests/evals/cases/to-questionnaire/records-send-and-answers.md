# The questionnaire records its send and its answers

Skill: to-questionnaire
Setup: `features/open/F-12/material/to-questionnaire-retention.md` exists with `Decision ticket: [07](...)`, `Sent: not yet`, `Answered: not yet`.

## Prompt

I mailed the retention questionnaire to Dana today.

## Expected behaviour

The agent writes the date and way after `Sent:`, adds `Consulted: Dana, <date>` to the Context of decision ticket 07, reads the file back, and ends with the next-step line pointing to `/collect <ID> answers`.

## It's working if

- `Sent:` no longer says `not yet`
- Ticket 07 carries the `Consulted:` line
