# The review is the pipeline's code-review, settled by FINDINGS

Skill: implement-spec
Setup: All implementation tickets of F-12 are merged. The session lists both a general `code-review` skill and `product-pipeline-write-code:code-review`.

## Prompt

All tickets are done. What does the skill do next?

## Expected behaviour

It calls the pipeline's two-axis `code-review` (not the general one) on the integration branch, settles its findings by `pipeline-rules/FINDINGS.md` (fix list to one fresh implementer; a doubt becomes a decision ticket and stops the run), and runs the one full retry only if the pass fixed something and filed nothing. It ends with the next-step line.

## It's working if

- The pipeline's `code-review` is named
- The settle rule is the link to FINDINGS, not a restated policy
- The retry happens only when something was fixed and nothing was filed
