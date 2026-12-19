# Verdicts

Judged against the spec, never against an implementation ticket.

| Verdict | Meaning | Evidence required |
|---|---|---|
| PASS | the build does what the case expects | code reference of the logic that does it, or an observation |
| FAIL | the build does something else, only part of it, or nothing | code reference or observation, plus one line "spec says X, build does Y"; for nothing built: where it was searched |
| SPEC UNCLEAR | the build made a choice the spec does not define, or the case is marked unclear | the build made a choice: code reference of it, plus the precise question; case marked unclear: the precise question from the plan |
| NOT TESTABLE | cannot be judged with the access at hand | what was checked, and what a manual test must confirm |

- FAIL carries one of three notes: `differs`, `partial` (name the condition that fails), `not built`

## Evidence

- **Code reference**: `path:line`; not on the default branch → append `@branch`
- **Observation**: only when the profile's `write-code.run` commands or a running system are available; name the command or the steps, what was seen, and the date
- A claim that something is done, read from an implementation ticket, is no evidence → NOT TESTABLE
- A verdict other than NOT TESTABLE without its evidence is not written; the case goes back to be judged again. NOT TESTABLE carries what was checked, never a code reference

## Tie-breaks

- The build matches its implementation ticket but differs from the spec → FAIL
- The build is stricter than the spec (blocks what the spec allows) → FAIL
- The build adds behaviour the spec does not mention → SPEC UNCLEAR, named so the PM can accept or reject it
- A switch hides a built rule → judge the rule; note the switch
- An Out of scope entry that was built → FAIL
