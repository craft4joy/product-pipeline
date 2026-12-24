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
Follows: <rule name>
Exception: <the agreed deviation from a rule>
```

- One `# ` heading: the capability's name
- `Code:` a short code in capitals, unique in the tree; every behaviour ID of the document starts with it
- One `### ` heading per behaviour: its ID (`<Code>-<n>`) and its name
- Under it, the behaviour's statement, then the optional lines:
  - `Reason:` and `Added value:`, only where the PM gave it or a source states it; never guessed
  - `Follows:` the rules the behaviour follows, by name
  - `Exception:` an agreed deviation from a rule
- An ID stays with its behaviour for life and is never reused, also after the behaviour is removed

## Changes

The tree changes only through onboarding and through the [docs tree and rules check](docs-tree-check.md); outside these two never by hand.
