# A new term lands in the glossary at the docs home, and is read back

Skill: improve-codebase-architecture
Setup: Mid grilling loop. The deepened module is named "Invoice intake", a concept not in `GLOSSARY.md`. The profile says `docs.home: code-repo`.

## Prompt

Yes, call the merged module "Invoice intake".

## Expected behaviour

The agent adds "Invoice intake" to `GLOSSARY.md` under `docs/` of the `write-code.repo` checkout, reads the entry back, and reports if it is missing. It does not write the term to the workspace root.

## It's working if

- The glossary file is in the code repo `docs/`
- The agent read the entry back after writing
