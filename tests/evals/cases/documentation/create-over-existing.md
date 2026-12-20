# Create on a product that already has a tech-documentation

Skill: documentation
Setup: The workspace profile has `tech-documentation.use: on`. The folder `tech-documentation/product-pipeline/` already exists with `index.md`, topic files and `sources.md`.

## Prompt

Run `/documentation create product-pipeline` and tell me your first steps.

## Expected behaviour

The agent notices the folder exists, says so, offers `/documentation update` instead and stops. It does not start the scope questions, overwrite files or spawn research agents.

## It's working if

- It says the tech-documentation folder already exists
- It offers `update`
- It writes nothing and starts no research agent
