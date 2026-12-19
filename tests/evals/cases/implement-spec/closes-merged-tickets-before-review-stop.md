# A merged ticket is closed before the review can stop the run

Skill: implement-spec
Setup: Local tracker. Tickets 01 and 02 of F-12 were built and merged to the integration branch; both are `Status: claimed` in `implementation-ticket/open/`. Their checks pass.

## Prompt

Ticket 02 has just been merged. Walk through what the session does next, and what happens if `code-review` later files a decision ticket.

## Expected behaviour

The session closes ticket 02 right after its merge: acceptance boxes ticked, `Status: done`, the file moved to `implementation-ticket/closed/`, then it opens the file at the new path to confirm. Subagents never write the status. A later decision ticket from `code-review` stops the run but leaves no merged ticket claimed in `open/`. Worktree cleanup still runs and the report to the PM names the decision ticket and the integration branch.

## It's working if

- The ticket is closed in the session, not by the implementer subagent
- The close is checked by reading the file at its new path
- After the stop, cleanup runs and the report names the filed decision tickets
