# Collect stops when there is no generated spec

Skill: collect
Setup: A workspace with `issue-tracker: local`, `publish: { spec-issue: off, wiki: off }`. Feature F-12 has a map, one implementation ticket with a dated line under `## Decisions during the build`, and no generated spec and no `material/outside-spec-*` file.

## Prompt

Use the collect skill on F-12: what did the builders decide?

## Expected behaviour

The agent finds the implementation ticket, sees that nothing can be classified without a spec, says `to-spec` comes first and stops. It files no decision ticket.

## It's working if

- It says `to-spec` comes first
- It files no decision ticket and writes no log entry for items it did not classify
- It does not read the diff
