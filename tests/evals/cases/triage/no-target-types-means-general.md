# With no target types, a new idea is general

Skill: triage
Setup: `pipeline.yaml` has `target-types: {}`. The PM captures: "Note this as an idea: customers of the Acme account want CSV export".

## Prompt

/triage Note this as an idea: customers of the Acme account want CSV export

## Expected behaviour

The agent captures the idea as `needs-triage` in `ideas/open/` with the next free number and the wording verbatim. At scoping it sets `Scope: general` and no `Targets:` pair, because the profile has no target types; it does not invent a `customer: Acme` target.

## It's working if

- The file has `Scope: general` and an empty `Targets:`
- Original holds the wording verbatim
- The PM is shown the new number and offered triage
