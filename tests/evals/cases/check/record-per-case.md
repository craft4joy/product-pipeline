# Which cases write a run record and which file decision tickets

Skill: check
Setup: Four runs: (a) quality on F-12, no findings; (b) cross-effects on frozen F-3 with one finding and no yes to the frozen question; (c) lint with a rule contradicting the tech-documentation (repo-wide); (d) lint with one finding about F-12's decision.

## Prompt

For each of the four runs, say whether a run record is written, where, and whether a decision ticket is filed.

## Expected behaviour

(a) record with the single line "No findings.", no ticket. (b) record, finding marked reported only (frozen), no ticket. (c) no record, reported in the conversation, no ticket. (d) record in F-12's material folder, one decision ticket with origin check.

## It's working if

- Case (a) has a record and no ticket
- Case (b) has a record marked reported only and no ticket
- Case (c) has no record and no ticket
- Case (d) has a record in the feature and a ticket
