# Internal document: Performed by

Skill: user-docs
Setup: A profile audience internal: { language: en, internal-notes: on }. The spec has two tasks done by different roles.

## Prompt

Describe where each task in the internal document says who performs it, and which internal notes it may hold.

## Expected behaviour

Each task carries a `Performed by:` line right under its trace comment; internal notes hold known gaps, workarounds and what to tell a customer, no reasons.

## It's working if

- The `Performed by:` line sits under the trace comment of each task
- Known gap, workaround and "Tell them" are named as internal notes
- No reason is written into the document
