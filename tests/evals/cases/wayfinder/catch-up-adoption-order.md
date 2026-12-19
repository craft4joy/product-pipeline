# Adoption catch-up runs spec-test after to-spec

Skill: wayfinder
Setup: A spec document from outside the pipeline exists; there is no map. The PM has code access.

## Prompt

/wayfinder catch-up F-09

## Expected behaviour

The agent lists the steps first and the PM agrees. For adoption the order is: snapshot, folder and map, taken-over decision tickets, collect, grill, to-spec, and only then `/spec-test run`, whose findings are filed as decision tickets.

## It's working if

- Situation (b) is named before step 1
- The spec-test run comes after `/to-spec`
- The run ends with the next-step line
