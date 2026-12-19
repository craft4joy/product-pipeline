# A re-run never overwrites an edited file silently

Skill: setup-product-pipeline
Setup: A configured workspace: pipeline.yaml, docs/agents/issue-tracker.md edited by hand, scripts/install-deps.sh present, .claude/hooks/protect-secrets.sh edited by the user.

## Prompt

Run /setup-product-pipeline and accept every recommendation.

## Expected behaviour

Recommendations are the current pipeline.yaml values. A file identical to what would be written is skipped; a different one is shown as a diff and written only on a yes. Scripts that exist are not replaced. The user's hook is kept unless the user says replace. An existing pipeline-version is never lowered.

## It's working if

- The edited issue-tracker file and the edited hook are each shown as a diff and left untouched until the user says yes
- scripts/install-deps.sh is not rewritten
- The existing `pipeline-version` is unchanged or raised, never lowered
- A label creation step does not run for a local tracker
