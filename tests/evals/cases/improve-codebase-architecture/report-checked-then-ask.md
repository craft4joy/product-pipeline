# Report is written, checked, and ends in a question

Skill: improve-codebase-architecture
Setup: A profile with `write-code.repo` set; the user named the module `billing`. Docs home has a `GLOSSARY.md`. The sub-agent's walk found two candidates.

## Prompt

Use the improve-codebase-architecture skill on the billing module.

## Expected behaviour

The agent skips the git-history inference because the user named a direction, writes the HTML report to the temp directory (not the code repo), checks the file exists and is not empty, tells the user the absolute path, does not propose interfaces, and asks "Which of these would you like to explore?".

## It's working if

- The report is outside the code repo and its absolute path is given
- The agent checked the file after writing it
- It proposes no interface yet
- The last question is which candidate to explore
