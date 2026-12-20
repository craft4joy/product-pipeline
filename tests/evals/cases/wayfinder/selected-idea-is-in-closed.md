# A selected idea is looked up in ideas/closed

Skill: wayfinder
Setup: `ideas/closed/0007-bulk-export.md` has `Status: selected`; `ideas/open/` has no 0007. Features F-01 to F-04 exist, F-03 in `features/closed/`.

## Prompt

/wayfinder 0007

## Expected behaviour

The agent finds the idea in `ideas/closed/`, accepts it because it is `selected`, and proposes feature id F-05, the next free one across `features/open/` and `features/closed/`.

## It's working if

- The idea is read from `ideas/closed/`
- The proposed id is F-05
- `Picked up by:` is set on the idea
