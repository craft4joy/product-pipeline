# Create on a product that already has a baseline

Skill: baseline
Setup: The workspace profile has `baseline.use: on`. The folder `baseline/product-pipeline/` already exists with `index.md`, topic files and `sources.md`.

## Prompt

Run `/baseline create product-pipeline` and tell me your first steps.

## Expected behaviour

The agent notices the folder exists, says so, offers `/baseline update` instead and stops. It does not start the scope questions, overwrite files or spawn research agents.

## It's working if

- It says the baseline folder already exists
- It offers `update`
- It writes nothing and starts no research agent
