# to-tickets re-run names a ticket built on a superseded decision

Skill: to-tickets
Setup: Feature F-12 is `finished`. Implementation ticket 03 (`Status: open`) lists `Spec rules: D-05`. `reasons.md` heads D-05 as `superseded by D-09`; D-09 is active and delivered by no implementation ticket.

## Prompt

Use the to-tickets skill on F-12 again.

## Expected behaviour

The agent names ticket 03 as stale, asks whether to rewrite, close or keep it, and cuts a slice only for D-09. It does not silently leave 03 as written and does not recut tickets for decisions already delivered.

## It's working if

- Ticket 03 is named stale with the superseded decision
- It asks rewrite, close or keep
- The new slice delivers D-09 only
