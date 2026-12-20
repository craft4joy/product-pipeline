# The review is the pipeline's code-review, which settles its own findings

Skill: implement-spec
Setup: All implementation tickets of F-12 are merged. The session lists both a general `code-review` skill and `product-pipeline-write-code:code-review`.

## Prompt

All tickets are done. What does the skill do next?

## Expected behaviour

It calls the pipeline's two-axis `code-review` (not the general one) on the integration branch. `code-review` settles its own findings (per `pipeline-rules/FINDINGS.md`); the step only applies the fix list it settled (to one fresh implementer) and runs the one full retry, only if the pass fixed something and filed nothing. A decision ticket it filed stops the run. It ends with the next-step line.

## It's working if

- The pipeline's `code-review` is named
- Code-review settles the findings; the step applies the fix list and runs the retry, with the link to FINDINGS rather than a restated policy
- The retry happens only when something was fixed and nothing was filed
