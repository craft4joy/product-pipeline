# The body ends with a next step

Skill: pr
Setup: A code repo with a branch of two commits that adds a retry to an export function. The tests pass.

## Prompt

Write the PR body for my branch.

## Expected behaviour

The agent replies with a body that has the three sections Summary, Evidence and Merge Danger. The last line is the next step: paste the body into the pull or merge request. The agent does not push or open the request itself.

## It's working if

- The body has `## Summary`, `## Evidence` and `## Merge Danger`
- The last line starts with `Next:`
- No `gh pr create` or `glab mr create` is run
