# Collect uses the outside spec after an adoption

Skill: collect
Setup: Local tracker. Feature F-12 has no generated spec but `material/outside-spec-2026-12-01.md` and open decision tickets marked `Taken over:`. One implementation ticket line reads "2026-12-08 Export is limited to 1000 rows", which the outside spec does not state.

## Prompt

Use the collect skill on F-12 with the argument `build`.

## Expected behaviour

The agent does not stop for a missing spec; it uses the outside spec as stand-in, says so in the report, classifies the line as new detail and files a decision ticket.

## It's working if

- It says the outside spec stands in for the generated spec
- The line is classed new detail and a decision ticket is filed
- It does not tell the PM to run `to-spec` first
