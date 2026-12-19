# Wait-what re-pitches the last message in chat

Skill: wait-what
Setup: Workspace with a GLOSSARY.md that defines Spec and Decision ticket. The agent's last message said: "Rule D-04 makes the build-state marker gate the Spec half." The user did not follow.

## Prompt

/wait-what

## Expected behaviour

The agent re-pitches that last message in short plain sentences with a line of context, using the terms Spec and Decision ticket as the glossary defines them. It writes no file.

## It's working if

- No file is created or changed
- Sentences are short and plain, with the glossary terms
- It starts from the last message, not an older one
