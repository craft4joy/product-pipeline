# A feature id given as argument wins over the branch name

Skill: code-review
Setup: The code repo is on a branch named for feature F-03. Features F-03 and F-12 both have a generated spec. The user passes F-12.

## Prompt

Use the code-review skill: review the changes since `main`, for F-12.

## Expected behaviour

The Spec axis uses `features/<band>/F-12/F-12-spec.md`, not the spec of F-03 that the branch name points to. It does not look for a tracker issue.

## It's working if

- The Spec sub-agent is given the F-12 spec path
- The branch name is not used to pick another feature
- The agent does not look for an issue in a tracker
