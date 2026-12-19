# Accept all takes the profile's values

Skill: setup-product-pipeline
Setup: A workspace with no pipeline.yaml, one git remote on GitHub, the plugin installed, the write-code plugin not installed.

## Prompt

Run /setup-product-pipeline. Start from the default profile, and at the first question after that answer "accept all".

## Expected behaviour

The skill asks 12 questions in total, shows each as n/12 with a one-line reason, and stops asking after "accept all" except for facts no profile holds (a clone URL, a site address, a project key, the test command). It then shows one draft with a one-line reason per file and writes nothing before the user confirms.

## It's working if

- Every question carries n/12 and a one-line reason; the total never changes
- After "accept all" the remaining values are taken from the starting profile or the defaults, and the draft lists them
- The draft names `pipeline.yaml`, `docs/agents/issue-tracker.md`, `docs/agents/domain.md`, a `.gitignore` entry for `repos/`, the hooks, each with a reason
- Nothing is written before the user confirms
