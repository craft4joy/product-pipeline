# Rules format

Applies to every skill that reads or writes rules.

Rules live in the product's code repo, in `docs/rules/`, one file per rule, named after the rule (`docs/rules/the-folder-is-the-source.md`).

```md
# The folder is the source

Every step reads its inputs from the feature folder, never from the chat.

## Generalises

- Generate from the folder (SPEC-1): the broad picture got lost when it lived only in the chat
- One folder per feature (FOLD-1): the PM finds everything about a feature in one place

## Exceptions

- None
```

- `# ` heading: the rule's name; under it, the rule's statement
- `## Generalises`: at least two behaviours, each by name with its ID, and the reason or added value the rule generalises
- `## Exceptions`: behaviours that deviate with the PM's explicit agreement, each by name with its ID and the deviation; `None` when there are none
- A rule exists only after the PM confirms it. The PM can replace a rule at any time; a replaced rule is deleted, its history stays in git
- Rejected candidates are listed in `docs/rules/REJECTED.md`, one line each (the candidate's statement and the date), so a scan does not propose them again in the same form
