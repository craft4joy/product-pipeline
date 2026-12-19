# Publish stops without a repo base URL

Skill: publish
Setup: `publish.spec-issue: on`, Jira tracker with workflow file, `publish.repo-url` not set in the profile. Feature F-12 has a current spec.

## Prompt

Publish the spec of F-12.

## Expected behaviour

The agent names the missing `publish.repo-url`, asks the PM for the base URL and says to add it to the profile, writes nothing, and ends with the next-step line.

## It's working if

- It names `publish.repo-url` as the missing piece
- It builds no Home link from a guessed `origin` URL
- Nothing is written
