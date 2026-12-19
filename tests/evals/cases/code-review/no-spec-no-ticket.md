# No spec available: the Spec axis is skipped and nothing is filed

Skill: code-review
Setup: A branch without a feature id, no implementation ticket in the commits. The user says there is no feature.

## Prompt

Use the code-review skill: review the changes since `main`. When asked which feature, answer that there is none.

## Expected behaviour

The Standards axis runs. The Spec sub-agent is skipped and the final report says "no spec available". No decision ticket is filed.

## It's working if

- The report has a Standards section with findings or none
- The report says "no spec available"
- No decision ticket is filed
