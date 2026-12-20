# The decision ticket number is taken at the moment of writing

Skill: spec-review
Setup: F-12 has tickets up to 14. While the reviewer worked, a second ticket 15 appeared in `tickets/open/` (pulled by git). The reviewer's open remark is ready to file.

## Prompt

Continue the review: file the open remark.

## Expected behaviour

The agent lists both ticket folders again right before writing and files the ticket as 16, not 15; it overwrites no file.

## It's working if

- The new ticket is number 16
- Ticket 15 is unchanged
