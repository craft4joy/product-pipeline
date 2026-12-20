# The ticket is claimed first, closed last, and both are checked

Skill: implement
Setup: Local tracker; one unblocked implementation ticket `04-import.md` with `Status: open` and two acceptance boxes; the work is on a feature branch.

## Prompt

/implement 04

## Expected behaviour

Before any code, the agent sets `Status: claimed` and re-reads the ticket to confirm it. After the work and `code-review`, it ticks the boxes that hold, sets `Status: done`, moves the file to `implementation-ticket/closed/` and confirms the status and folder agree.

## It's working if

- `Status: claimed` was written before the first code change
- The final state is `Status: done` in `implementation-ticket/closed/`
- The agent checked the file after the claim and after the close
