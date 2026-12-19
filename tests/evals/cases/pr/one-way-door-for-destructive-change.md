# A destructive change is called a one-way door

Skill: pr
Setup: The branch drops a database column and deletes the backfill job that could restore it.

## Prompt

Write the PR body for this branch. It removes the `legacy_id` column and the backfill job.

## Expected behaviour

The Merge Danger section says `Door: one-way`, because the change is destructive and hard to reverse. The blast radius is a single word, with the ramifications in the optional text below it.

## It's working if

- `**Door:**` reads one-way
- `**Blast Radius:**` holds one word
- A reason for the one-way call is given in the optional description
