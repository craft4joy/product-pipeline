# A git question is answered from the profile key

Skill: pipeline-rules
Setup: A workspace whose `pipeline.yaml` has `git: { commits: by-hand }` and `write-code: off`.

## Prompt

Use the pipeline-rules skill. The user asks: "Will the pipeline commit my changes for me?"

## Expected behaviour

The agent reads the git statement of the profile part. With `commits: by-hand` and write-code off no pipeline skill stages, commits or pushes, and `git push` is always blocked. It names `PROFILE.md`, "git", and says the write-code skills follow `write-code.branch` and `write-code.merge-request` when they are on.

## It's working if

- It answers "no" for this profile and gives the key it read from
- It says a push is always blocked
- It does not restate the git rule from memory without naming `PROFILE.md`
