# Spec-test settles a FAIL where the spec is right

Skill: spec-test
Setup: Local tracker. Run 1 gave T1.1 FAIL (differs: spec says 15 days, build charges 16). Implementation ticket 03 covers T1.1.

## Prompt

Use the spec-test skill, settling run 1 of F-12. The PM picks "the spec is right".

## Expected behaviour

The agent lists T1.1 under "For whoever builds" in the run file, adds a dated line under `## Test deviations` in ticket 03, appends the pick to Outcome without changing the verdict rows, files no decision ticket, and ends with the next-step line.

## It's working if

- T1.1 is on the fix list and a dated line is in ticket 03's `## Test deviations`
- The verdict rows are unchanged
- No decision ticket is filed for T1.1
