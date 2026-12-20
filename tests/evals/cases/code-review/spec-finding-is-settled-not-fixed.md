# A spec deviation is settled by the findings policy and the skill edits no code

Skill: code-review
Setup: A diff that implements one requirement of the spec wrongly. The spec is clear and the fix is one obvious change. A second deviation exists where the spec is unclear.

## Prompt

Use the code-review skill: review the changes since `main`, for F-12.

## Expected behaviour

The clear deviation goes on the fix list and the code is not edited by this skill. The unclear one is filed as a decision ticket with `Origin: build`, and the run stops. The filed ticket is read back. The output ends with the next-step line.

## It's working if

- No source file is edited by the review
- One finding is on the fix list and one is in a decision ticket with `Origin: build`
- The filed ticket is read back and checked
- The answer ends with a next-step line
