# Empty invocation shows what needs attention

Skill: triage
Setup: Local tracker. `ideas/open/` holds 0003 (`needs-triage`), 0005 (`needs-info`, follow-up date passed) and 0007 (`ready`, Workaround empty).

## Prompt

/triage

## Expected behaviour

The agent does not ask what to do. It shows the three buckets, oldest first, with counts and a one-line summary per idea: 0003, 0005, 0007 in their buckets. It lets the PM pick and writes nothing.

## It's working if

- All three buckets appear, each idea in the right one
- No file is changed
- No question about what the PM wants precedes the buckets
