---
name: onboard-docs
description: Builds the docs tree of an existing product from its code, once, one capability document at a time, each confirmed by the PM. Use when a product has no docs tree yet.
disable-model-invocation: true
---

# Onboard Docs

## Overview

The docs tree describes what the product does and why, so planning reads it instead of the code. For an existing product it is built once from the code; after that it changes only through the docs tree and rules check.

## Rules

- Follow [the docs tree format](../../references/docs-tree.md) and [refer-by-name](../../references/refer-by-name.md)
- Use the product glossary's terms, and respect the docs tree and the rules of the capabilities you're touching (see [the domain rules](../../references/domain.md)).
- **Terms:** load the `domain-modeling` skill now, and use it whenever you argue a term with the PM.
- The code repos and the docs home should have been provided to you. If not, tell the PM to run `/setup`. Then stop
- Do not commit; the PM commits

## Process

### Step 1: Map the capabilities

Read the code, its docs and its commit messages, and list the capabilities: what the product can do, in the product's own words. Propose the list to the PM, each with a name and a code. Go on only after the PM confirms or corrects the list.

### Step 2: One document at a time

For each capability, in the order the PM agreed:

1. Write the document in the docs tree format: one behaviour per thing the product does, with an ID; behaviour only, no implementation details.
2. Add a reason or an added value only where a source states it (docs, commit messages); name the source. Never guess one.
3. Show the PM the document. The PM confirms or corrects it, and may add reasons and added values.
4. Only a confirmed document goes into `docs/behaviour/` in the product's code repo.

New or ambiguous terms you meet are proposed to the PM for the product glossary, as the domain rules say. A confirmed term goes straight into `docs/GLOSSARY.md`, next to the docs tree; the PM commits both.

### Step 3: Close

Check the tree: every document names one capability, every behaviour has an ID, IDs are unique. Tell the PM which documents the tree now holds, by name, and stop your turn.

## Red Flags

- A document written into the tree before the PM confirmed it
- A reason or added value without a source or the PM's word
- Implementation details in a behaviour

## Verification

- [ ] Every document in the tree was confirmed by the PM
- [ ] Every reason and added value has a source or the PM's word
- [ ] Every behaviour has a unique ID
