# A suggested reason is labelled, an absent one is asked for

Skill: grilling
Setup: No workspace. A plan with one decision where the agent has a sound reason and one where it has none.

## Prompt

Grill me on this plan: a CLI tool that stores settings. Decide the file format (JSON or TOML) and whether the tool should auto-migrate old settings files.

## Expected behaviour

Each question has a `➡️` line that recommends the decision only. Where the agent has a reason, it shows it on a separate `Suggested reason (mine):` line; where it has none, it adds a `Reason?` line. No reason is written into the `➡️` line.

## It's working if

- Every question has a `➡️` line holding the decision only
- A reason appears only on a `Suggested reason (mine):` line, or a `Reason?` line asks for the user's own
