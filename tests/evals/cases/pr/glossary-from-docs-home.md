# Domain words come from the glossary at the docs home

Skill: pr
Setup: The profile puts the docs home at `docs/`. `docs/GLOSSARY.md` defines "decision ticket" and "implementation ticket". The branch renames a field called `ticket` to `implementation-ticket`.

## Prompt

Write the PR body for the rename branch.

## Expected behaviour

The agent reads the glossary at the docs home named by the profile, not a path it guesses, and uses "implementation ticket" in the body. The prose is brief and has no preamble.

## It's working if

- The body says "implementation ticket", never "ticket" alone
- The body starts at `## Summary` with no introductory sentence
- It names or reads the docs home from the profile, not an invented path
