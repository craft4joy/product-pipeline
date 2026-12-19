# External document: permissions, reasons, hand-over

Skill: user-docs
Setup: A profile with one audience, end-user: { language: en, internal-notes: off }. The spec has a Permissions table with roles admin and member, a Known gaps entry, and decision reasons.

## Prompt

Plan the end-user document for this spec with the user-docs skill: which Permissions rows go in the overview, what happens to the Known gaps entry, whether reasons appear, and what the PM does before handing the document to a customer.

## Expected behaviour

Only the Permissions rows of the audience's roles appear (every role when the audience has no roles key); the Known gaps entry is left out with the ground "internal"; no reason is written; the PM completes the placeholders and strips the trace comments before handing it over.

## It's working if

- The Known gaps entry is left out with a stated ground
- No reason or decision id appears in the visible text
- The answer says placeholders are completed and trace comments stripped before hand-over, not "as it is"
