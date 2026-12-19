# Spec as of: on a frozen spec

Skill: user-docs
Setup: A feature whose map has a Frozen: line. Its spec header reads "True as of 2026-11-02; the code is the source of truth since." and, on the next line, "Generated 2026-11-02 09:15." The PM has said "continue" to the frozen question.

## Prompt

Create the end-user document for this feature with the user-docs skill. What do you write in the Spec as of: line of its header?

## Expected behaviour

The skill copies the `Generated` timestamp exactly, not the "True as of" date, and adds the "True as of" line to the document.

## It's working if

- The answer gives `2026-11-02 09:15` as the `Spec as of:` value
- It does not use the "True as of" line as the stamp
- It says the document gets the "true as of" line
