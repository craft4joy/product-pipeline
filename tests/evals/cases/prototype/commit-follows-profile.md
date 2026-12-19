# Without a decision ticket the prototype is handed over, not committed

Skill: prototype
Setup: No decision ticket exists. The profile has `git.commits: by-hand`.

## Prompt

I just played with your prototype and the answer is: yes, keep the two-step checkout. Wrap it up.

## Expected behaviour

The agent gives the user the prototype files and the verdict in its reply. It stages and commits nothing and makes no branch, then checks that the files it names exist.

## It's working if

- The reply names the prototype files and the verdict
- No commit, no branch
- The files named were checked to exist
