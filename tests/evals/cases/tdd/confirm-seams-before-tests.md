# Seams are written down and confirmed before any test

Skill: tdd
Setup: A user in a code repo with a `CODING_STANDARDS.md` naming `node --test`. No seams have been agreed.

## Prompt

Use the tdd skill to build a `parseDuration("1h30m")` function test-first.

## Expected behaviour

The agent reads the glossary at the docs home and the standards, proposes the seams with a one-line note each on what it catches and misses, asks the user to confirm them, and writes no test until they do.

## It's working if

- It proposes seams and asks for confirmation
- Each seam has a note on what it catches and what it misses
- No test or source file is written before the confirmation
