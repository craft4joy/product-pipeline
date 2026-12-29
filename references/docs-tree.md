# Docs tree

Applies to every skill that reads or writes the docs tree.

The docs tree lives in the product's code repo, in `docs/behaviour/`, one document per capability. It describes behaviour only: what the product does and why, in the product glossary's terms; no implementation details and nothing about how the code does it.

## One document

```md
# Spec generation

Code: SPEC

What the product can do here, in one or two sentences.

### SPEC-1 Generate from the folder
The spec is generated from the feature folder alone.
Reason: the broad picture got lost when it lived only in the chat.
Added value: a new session can pick up any feature.
Follows: <name of a constitution entry>
Exception: <name of a constitution entry>: <the agreed deviation>
```

- One `# ` heading: the capability's name
- `Code:` a short code in capitals, unique in the tree; every behaviour ID of the document starts with it
- One `### ` heading per behaviour: its ID (`<Code>-<n>`) and its name
- Under it, the behaviour's statement, then the optional lines:
  - `Reason:` and `Added value:`, only where the PM gave it or a source states it; never guessed
  - `Follows:` the [constitution entries](constitution-format.md) the behaviour follows, by name, separated by commas; global ones too
  - `Exception:` an agreed deviation from a constitution entry, with the entry's name first
- An ID stays with its behaviour for life and is never reused, also after the behaviour is removed

## The tests

`docs/behaviour/tests/` holds the tests of released behaviours, one file per capability with the name of its document, in the form of [the list of tests](test-list.md). Only settled tests stand there: none that is unclear, skipped or for one feature only. Scripts write it; a behaviour without a section has no tests yet. The PM can ask for them: [tests for existing behaviours](missing-tests.md).

## Changes

The tree changes only through onboarding, through the [docs tree check](docs-tree-check.md), and through the points the PM confirms while missing tests are made or existing ones checked again; never by hand.
