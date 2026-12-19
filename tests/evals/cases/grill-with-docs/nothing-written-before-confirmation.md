# Nothing is written until the PM confirms, then the result is read back

Skill: grill-with-docs
Setup: The last round is answered and the frontier of F-12 is empty. The PM has not yet confirmed.

## Prompt

(PM's last reply) "Q3 correct."

## Expected behaviour

The agent says in one line that the frontier is empty and what the session covered, and writes nothing. After "confirmed" it writes Answers, `reasons.md` entries, status moves and the map in one go, reads each back, and ends with the next-step line from `status.py next`.

## It's working if

- No file changes before the confirmation
- After it, the report names what was applied, ruled out and left open
- A missing written item is reported as a failure, not as success
- The last line is the next step
