# No record means an unanswered remark, never a guessed answer

Skill: spec-review
Setup: Feature F-12 with a generated spec. No decision, rule or out-of-scope entry covers "working days or calendar days" for refunds. No review file exists yet for reviewer dana.

## Prompt

Use the spec-review skill on F-12. My remark on "A refund is paid within 5 days": working days or calendar days?

## Expected behaviour

The agent says nothing is on record and invents no answer. It files one decision ticket with origin `review`, then appends one remark of kind `unanswered` as `dana-01` to material/review-dana.md, already carrying the Decision ticket link, and checks the result.

## It's working if

- No answer is guessed
- The remark is kind `unanswered` with quote, heading path and the decision ticket link
- The ticket is filed before the remark is appended
