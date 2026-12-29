# Change format

Applies to `spec-generate` (writes `change.md`) and the [docs tree check](docs-tree-check.md) (merges it into the docs tree).

A spec is stored as `change.md` in the feature folder: one item per behaviour, under one of three sections, by behaviour ID ([docs tree format](docs-tree.md)).

```md
# Change: <feature name>

Feature: F-<n>

## ADDED

### SPEC-3 Rejected alternatives in the spec
The rendered spec lists the directions considered and rejected, each with why.
Reason: the broad picture got lost between one-pager and spec.
Added value: devs see why the direction was chosen.

### REV-1 Builder check
A reviewer plays a builder who cannot ask the author.
New capability: AI review

## MODIFIED

### SPEC-1 Generate from the folder
<the behaviour as it will read after the change, with its Reason / Added value lines>

## REMOVED

### FOLD-2 Closed after release
Reason: <why it goes>
```

- **ADDED:** a new ID. Its code names the capability document it goes into. A code that is not in the tree needs a `New capability: <name>` line; the merge then creates that document.
- **MODIFIED:** an existing ID, with the full new text of the behaviour; it replaces the old text.
  - The behaviour keeps its `Follows:` and `Exception:` lines, which name constitution entries; carry them over from the docs tree.
  - When the PM decides to remove one, say so with a line `Removes: Follows: <name of the constitution entry>` or `Removes: Exception: <text>`; the line itself is not merged.
- **REMOVED:** an existing ID.

When the module files say that the feature changes no behaviour, `change.md` holds one line in place of the three sections. Write it only then; an empty change without it counts as a mistake.

```md
# Change: <feature name>

Feature: F-<n>

No behaviour changes.
```

Check a change before showing it: `node <plugin>/scripts/check-change.ts <feature folder> <docs tree folder>`, with `--template` at the end only when a spec template counts (Step 4 of `spec-generate`). What this feature's own earlier merge wrote into the docs tree does not count as a problem.
