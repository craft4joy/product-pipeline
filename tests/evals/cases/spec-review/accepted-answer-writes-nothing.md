# An accepted answer is dropped

Skill: spec-review
Setup: Feature F-12 with a generated spec. reasons.md holds D-05 "Refunds are paid within 5 days" with a reason. The reviewer has marked the passage "A refund is paid within 5 days."

## Prompt

Use the spec-review skill on F-12 for my marked passage about refunds. After you show me the answer, I say: accept.

## Expected behaviour

The agent looks up the records, shows D-05 with its id and reason, and asks accept or object. On accept the remark is dropped and no file is written.

## It's working if

- D-05 and its reason are quoted
- No review file and no decision ticket are written
- The last line is the next step
