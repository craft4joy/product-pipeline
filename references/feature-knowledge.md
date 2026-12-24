# A feature's own terms and rules

Applies to every step that saves a term, a rule or a rejected candidate, and to the build and the [docs tree and rules check](docs-tree-check.md), which write them onto a branch.

They live in the feature folder until then. Other features see them after the merge; a feature that is never built takes them along.

## The files

`terms.md`, in the format of the product glossary, each term under the heading it belongs to there:

```md
# Terms

## Docs tree and knowledge

**Rule**:
A statement about how the product should be, confirmed by the PM, that every step follows beyond a single **Feature**.
_Avoid_: guideline, policy

removed: **Old term**
```

`rules/<file>.md`, one per rule, as [the rules format](rules-format.md) says, with the file name it has in `docs/rules/`. For a rule that goes, the file holds only:

```md
# <the rule's name>

Removed.
```

- A new rule takes its place: `Replaced by: <name of the new rule>` instead of `Removed.`, and the new rule in its own file

`rules/REJECTED.md`, one line per rejected candidate:

```md
- <statement> (<date>)
removed: <statement of a candidate that became a rule after all>
```

## Save

Right after the PM's answer, never collected for later:

1. Change `terms.md` or `rules/`. A changed term or rule stands there as a whole. What goes is written down as removed, also when the feature added it itself
2. Run `node <plugin>/scripts/feature-knowledge.ts note <feature folder> <normal folder>`, with the docs home's normal folder. It keeps in `knowledge-record.json` what the product held before
   - Without a docs home, or without Node 24.2 or later: leave this step out, and save the term or rule all the same

## Write onto the branch

`node <plugin>/scripts/feature-knowledge.ts write <feature folder> <worktree>`, with the worktree of the branch in the docs home. Only the start of a build, a round of changes and the docs tree and rules check run it.

- It writes what the branch does not hold yet into `docs/GLOSSARY.md` and `docs/rules/`, and leaves the rest
- A glossary change the PM made by hand in the normal folder is the PM's: neither move nor commit it
- A rule's lists "Generalises" and "Exceptions" on the branch stay
- It ends with `Written.` or `Nothing to write.`; the lines before say what was added, changed or removed
- `conflict:` it wrote nothing at all; go to "Conflict"
- Any other error: show it to the PM and stop

## Conflict

Another feature changed the same term or rule. The output shows the text before, the one on the branch and the one in the feature folder.

1. Join both changes in the feature folder. The branch's text alone is right: take it over as it is
2. They contradict each other: ask the PM first, for all of them in one message; nothing is written before the answer
3. Run `write` again, with `--joined "<name>"` for each one
