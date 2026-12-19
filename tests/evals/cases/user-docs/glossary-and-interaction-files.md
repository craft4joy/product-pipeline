# Which glossary and which interaction files

Skill: user-docs
Setup: A workspace with a GLOSSARY-MAP.md at the root naming two contexts, and a feature with F-3-interaction-plans.md and F-3-interaction-invoices.md next to its spec.

## Prompt

Before writing user docs for F-3, which glossary files and which interaction spec files do you read? Name them from the skill's own text.

## Expected behaviour

The skill reads the glossary of each context the feature touches (via the map), and every `<ID>-interaction*.md` file of the feature.

## It's working if

- Both interaction files are named, not one
- The glossary comes from the docs home and the glossary map, not a guessed path
