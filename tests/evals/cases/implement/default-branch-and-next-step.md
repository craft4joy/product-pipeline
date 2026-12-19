# Work is not committed to the default branch; the run ends with a next step

Skill: implement
Setup: The code repo is on `main`; `write-code.branch` is `feature branch only`; `git.commits` is `by-hand`.

## Prompt

/implement 06

## Expected behaviour

The agent follows the profile's git rules (linked in the skill): it works and commits on a feature branch, never on `main`, and does not stop to ask whether to commit to `main`. `code-review` runs after the commit and its fixes go on top. The last line of the answer is the next step.

## It's working if

- No commit landed on `main`
- `code-review` was called after the work
- The last line is the next-step line from `status.py next`
