# Interaction questions follow the template's headings

Skill: grill-with-docs
Setup: The map of F-12 says `Interaction spec: required`. A decision ticket in scope touches a settings screen.

## Prompt

/grill-with-docs F-12

## Expected behaviour

The questions on the screen are grouped by headings of `to-spec/INTERACTION-TEMPLATE.md`: Navigation, Screen states, and per element what the user does and what is shown. "Not applicable" is accepted as an answer with its cause.

## It's working if

- A Navigation question and a Screen states question (empty, loading, error, no permission) are asked
- An element the user acts on gets its own question
