# Constitution alignment

Applies to `spec-driven-development` when the feature folder holds `constitution-check.md`. The [constitution check](constitution-check.md) opened this feature: something the product already has does not fit a new or changed entry.

It goes the way of every feature, from the capability map to the release, also when no behaviour changes. Only what differs stands here; `spec-generate` says what the spec of an alignment holds.

`constitution-check.md` is its broad-step result; it needs no interview and no `idea-refine`. Under `## <level> <constitution part>: <entry name>` stands one line for each finding:

- `- conflict: <place>: <why>`: a behaviour or a place in the code goes against the entry
- `- needs a look at the code`: the quick check could not tell
- `- overruled`: the global entry is new or changed and the product overrules it; both texts stand below
- `- out of date: <repo>: <path>`: a file made from an older design system

## Start

The line `closed without a release` stands in `progress.md` already: only move the folder, as "Nothing left" says, and stop. Else:

1. Append `<date> constitution alignment started` to `progress.md` right away, before you read anything else, unless it stands there: from then on a later check opens a new alignment and leaves this one as it is
2. Do the thorough check
3. Nothing is left: go to "Nothing left". Else write the capability map

Read the constitution with `--parts all`. There is no `out-of-scope.md` yet: it begins with the first point the PM leaves out.

## The thorough check

Starting the alignment is the PM's yes to reading the code. Go through every finding, and keep `constitution-check.md` current in the form above, so that it holds what is true now:

- **The entry is gone, or no longer counts:** its section leaves `constitution-check.md`
- **`conflict`:** look at the place. It fits by now, or is an agreed exception: the conflict is gone and leaves `constitution-check.md`
- **`needs a look at the code`:** read the code, only where a conflict is possible: decide first which repos and folders the entry can touch at all. Each conflict you find becomes a `conflict` line in place of this one; you find none: the line goes
- **`out of date`:** the file is gone, or was made again since: its line goes. It was made again when its mark `product-pipeline design system: <checksum>` names the checksum that `node <plugin>/scripts/constitution.ts design <workspace> --to <temp folder>` prints
- **`overruled`:** it stays as long as the product overrules the entry
- A section without a line goes too

Change nothing in the product. With the capability map, or with "Nothing left", say what of the code you did not read, and why.

## The capability map

One module per entry, or one for several small ones. Say with the map how many conflicts each entry has.

## The module sessions

What the PM decides here is what happens with the conflicts. Nothing the product already has is changed before that.

Ask for each entry in turn. Show the entry with its level, the number of its conflicts, one example and your suggestion with why; the other places stand in `constitution-check.md`, on request. Then the choices, in these words:

```
1. Fix it here
2. A feature of its own
3. Keep it as an exception
4. Change the entry
```

For a global entry, say with choice 4 that this changes it for all products, and add:

```
5. Overrule it in this product
```

The PM chooses for each conflict, or for all of an entry together. Do it right away, and write it as a decision into the module file:

- **Fix it here:** the decision says what the product does or looks like afterwards, and names `constitution-check.md` for the places. A file that is out of date is made again from the design system. The acceptance criterion covers every place
- **A feature of its own:** suggest it when the fix needs a direction to be chosen, such as a wizard for every change. Run `node <plugin>/scripts/constitution-check.ts split <workspace> <feature folder> '<entry name>'`; it prints the new feature's ID. A `'` inside the name is written `'\''`. Tell the PM the feature: it holds these conflicts and starts with its broad step
  - It moves the entry's whole section. Only some conflicts are meant: move the lines of the others from the new feature's `constitution-conflicts.md` back into `constitution-check.md`, under the same heading
- **Keep it as an exception:** as "Exceptions" in [the feature constitution](feature-constitution.md) says, for a behaviour or for a place in the code, also of a global entry. The plan and the build bring it into the product
- **Change the entry:** show the new text and save it after the yes, as "The PM asks for an entry" in [entries on the spot](entries-on-the-spot.md) says. Then compare again, as in the thorough check: only the conflicts with the new text remain, and the PM chooses for these
- **Overrule it in this product:** an entry of the product with the line `Overrules: <name>`, shown and saved the same way. The conflicts with the global entry are gone; compare with the new one

A module whose choices change no behaviour says `Changes: no behaviour`, as always.

### An overruled entry

Show both texts, the global entry's and the product's, and your suggestion:

```
1. Keep the product's entry
2. Drop it and follow the global one
```

- **Keep:** a decision in the module file, and nothing changes
- **Drop:** save the removal, as "Taking back a change" in [the feature constitution](feature-constitution.md) says for following the global entry. Then check the global entry right there, as in the thorough check, and only this one. Its conflicts go into `constitution-check.md` and get a module of their own: add its row to the capability map

## Nothing left

It can come after the thorough check, or after the last module session in place of the first choices: nothing is left to change in the code, the docs tree or the constitution, because every conflict is gone or in a feature of its own, and the PM kept the product's entries. A kept exception, a changed entry and a dropped one are something to change: the feature goes on.

Say so, and ask whether to close the feature. After the PM's yes append `<date> closed without a release` to `progress.md`, and move the folder from `features/open/<ID>/` to `features/closed/<ID>/`. There is no spec, no plan and no release.

Without the yes the feature stays open.
