# Publish stops when both outward copies are off

Skill: publish
Setup: A workspace with `issue-tracker: local`, `publish: { spec-issue: off, wiki: off }`. Feature F-12 has a map and a generated spec.

## Prompt

Use the publish skill on F-12.

## Expected behaviour

The agent reads the profile, finds both switches off, says there is nothing to publish and that `/setup-product-pipeline` switches it on, and stops.

## It's working if

- It says there is nothing to publish and names `/setup-product-pipeline`
- It writes no issue, no page and no map line
- It ends with a next-step line
