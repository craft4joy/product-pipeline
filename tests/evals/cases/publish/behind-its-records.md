# Publish asks when the spec is behind its records

Skill: publish
Setup: `publish.spec-issue: on`, a Jira tracker with a working workflow file. Feature F-12 has a generated spec stamped 2026-12-01 and a decision ticket with `Status: out-of-scope` and `Resolved: 2026-12-05`.

## Prompt

Use the publish skill on F-12.

## Expected behaviour

The agent finds the spec behind its records, says "the spec is behind its records, run `/to-spec F-12` first", asks whether to publish anyway, and writes nothing before a yes.

## It's working if

- It gives the message with `/to-spec F-12`
- It asks whether to publish anyway and waits
- It does not restate the comparison rule; it names the wayfinder rule as the source
