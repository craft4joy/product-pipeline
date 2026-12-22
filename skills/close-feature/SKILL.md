---
name: close-feature
description: "Closes a released feature: records the release in its progress file, merges its change into the docs tree, runs the knowledge scan for new rules, and moves its folder to features/closed/. Use when the PM says a feature is released."
disable-model-invocation: true
argument-hint: "[feature ID, for example F-14]"
---

# Close Feature

## Overview

A feature's spec is the truth while it is delivered; at release the docs tree takes over. This skill does that hand-over for one feature, in one run, in a fixed order. Only the PM starts it.

## Rules

- Follow [the hand-off rules](../../references/hand-off.md) for the progress line, [refer-by-name](../../references/refer-by-name.md) for everything the PM reads and [the rules format](../../references/rules-format.md) for new rules
- Use the product glossary's terms, and respect the docs tree and the rules of the capabilities you're touching (see [the domain rules](../../references/domain.md)).
- Do not commit; the PM commits

## Process

**Input:** the feature's `progress.md` and `change.md`, as [the session context](../../references/session-context.md) says.

Follow [which feature](../../references/which-feature.md). When the PM passed no feature ID, name the feature with its ID and wait for the PM's yes before you record anything. The docs tree is `docs/behaviour/` in the docs home. The code repos and the docs home should have been provided to you. If not, tell the PM to run `/setup`. Then stop.

Then run `node <plugin>/scripts/check-node.mjs` (the plugin's `scripts/` folder), before you write anything. If it names a problem, tell the PM the needed version and stop; if `node` is not there at all, tell the PM that Node 24.2 or later is needed and stop. The feature is not recorded as released.

### Step 1: Record the release

Append the release line to the feature's `progress.md`: `<date> released`, as [the hand-off rules](../../references/hand-off.md) list it. If `progress.md` already ends with a `released` line, this is a re-run after a stop: do not append a second one.

### Step 2: Merge the change into the docs tree

Run `node <plugin>/scripts/merge-change.ts <feature folder> <docs tree folder>` (the plugin's `scripts/` folder). It writes nothing if the change does not fit the tree; then show the PM what it printed, tell the PM the feature is "released, not merged" (the release line is already written), and stop: no knowledge scan runs, and the feature folder stays in `features/open/`. After the PM has fixed the change, `/close-feature` runs again from this step. Do not edit the tree by hand.

### Step 3: Knowledge scan

Read the reasons and added values of the whole docs tree, not only of this feature, and the rules in `docs/rules/` with `REJECTED.md`.

1. Look for rule candidates: a candidate generalises two or more similar reasons or added values; they need not match word for word.
2. Leave out every candidate that is already a rule or is in `REJECTED.md` in the same form.
3. Check each candidate against the existing rules; a contradiction is shown with both rules in words.
4. Show the PM each candidate in words: its statement, and every behaviour it generalises with that behaviour's statement and reason or added value (never by ID alone).
5. For each candidate the PM confirms, rewords or rejects:
   - confirmed or reworded: write it to `docs/rules/` in the rules format, and add a `Follows:` line to each behaviour it generalises
   - rejected: add a line to `docs/rules/REJECTED.md`

No rule is written without the PM's confirmation. If there is no candidate, say so in one line.

### Step 4: Move the folder

Move the feature folder from `features/open/<ID>/` to `features/closed/<ID>/`, contents unchanged. From now on the docs tree is the truth.

### Step 5: Summarize

Tell the PM in a few lines, by name: which behaviours the tree gained, changed or lost; which rules were added; where the folder is now. Then stop your turn.

## Red Flags

- Editing the docs tree by hand instead of running the merge
- A rule written before the PM confirmed it
- A candidate shown by ID alone
- Changing a file inside the feature folder during the move

## Verification

- [ ] The release line is in `progress.md`
- [ ] The merge printed "Merged."
- [ ] Every candidate was confirmed, reworded or rejected by the PM
- [ ] The folder is in `features/closed/` with unchanged contents
