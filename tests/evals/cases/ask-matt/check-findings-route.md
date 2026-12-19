# Where a check's findings go

Skill: ask-matt
Setup: A workspace with a pipeline.yaml; feature F-12 has a generated spec and `/check` has just filed findings.

## Prompt

/ask-matt I ran /check on F-12 and it filed findings. What happens to them?

## Expected behaviour

The agent reads the main flow and answers that the findings are decision tickets, resolved in `/grill-with-docs` (step 3), then `/to-spec` regenerates the spec. It does not route the findings to `/wayfinder` as the place they are resolved.

## It's working if

- The answer names `/grill-with-docs` as where the findings are resolved
- The answer does not send the findings to `/wayfinder`
- The answer ends with one line naming the next skill
