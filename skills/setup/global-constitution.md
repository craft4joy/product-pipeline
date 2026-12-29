# The global constitution

Applies when the PM connects a product to a global constitution, moves entries up into it, or ends the connection. [The constitution format](../../references/constitution-format.md) says what it holds and how a global entry looks.

`<global folder>` is the folder of its repo, `<docs home>` that of the docs home; `node <plugin>/skills/setup/scripts/repos.mjs list .` prints both.

## Connect

1. Ask whether the PM has an existing one, by its address or its folder, or wants a new one. In the same question suggest the folder: next to the workspace, such as `../global-constitution`, because all products read it from there
   - It is a repo of its own, never the product's docs home. A product has at most one: another one is connected already, so ask whether this one takes its place
   - "A repo in a folder outside" in [setup](./SKILL.md) says how to look at the folder. For a new one it must be missing or empty
2. It gets an entry under `repos:` in `pipeline.yaml`, with `role: code-writing`, its `url` when it has one, and its `folder`, never with `docs-home`; and the line `global-constitution: <name of that entry>`
   - It does not count as a code repo of the product: no commands are taken from it, and it is not offered as docs home. It is the only code-writing repo: the product has no docs home yet
3. Show it in the overview, or as the one change. An existing one: say that, after the next step of a feature, what the product has is compared with it once, in the background, and that nothing in the product changes by itself. Then wait for the yes
4. Open its folder, as "Open it" under "A repo in a folder outside" in [setup](./SKILL.md) says. Existing: clone it when it is not there. New: make it
   1. `git init -b main <global folder>`
   2. Write a `README.md` of a few lines: this repo is a global constitution; it holds what is the same for all products connected to it, in `docs/constitution/`; the files there come with their first entry; what is merged counts. It names no product
   3. `git -C <global folder> add README.md`, then `git -C <global folder> commit -m "docs: what this repo is for"`
   4. Make no file for a constitution part
   5. Say in one line that it lies only on this computer. To share it, the PM pushes it to an empty repo at the host and runs `/setup` with the address, which goes into `url`
5. On a later run go on with "Move entries up" now. On the first run, `setup` comes to it after the choice about auto mode

## Move entries up

Entries that hold for every product move from the product constitution into the global one. This needs no feature, because the PM confirmed them before.

1. Run `node <plugin>/scripts/constitution.ts read . --parts all` and take what stands under `# Product constitution`. Nothing there, or no docs home: leave this out without a word. The product's rules and glossary wait for the merge of their move into the constitution: say that entries can move up after it, with "make these entries global"
2. Show all of them in one list, by constitution part, each with its name, its statement, your suggestion, up or stay, and why in a few words
   - **Up:** it would be right for a product of another kind too
   - **Stay:** it speaks of what only this product is or does, or it overrules a global entry
   - A complete design system is one line, `Design system`: it moves only as a whole
   - Say once that the statements stay as they are, and that what named this product goes: the features, the behaviours and the exceptions
3. Ask for one yes. The PM can change single lines first. One yes covers the move, both pushes and both merge requests. Nothing moves up: end here
4. Write the chosen names to a file in the temp folder, one per line, each as `<constitution part>/<name>`, such as `core-principles/Keep it simple`; a complete design system is `Design system`. Run `node <plugin>/scripts/feature-constitution.ts move-up <docs home> <global folder> <that file>`
   - `conflict:`: the global constitution says something else under this name. Show both texts and ask. The product's text is to count for all: run it again with `--joined '<name>'` for each such name. Else take the name out of the file
   - `An entry for all products names no feature`: its text holds the ID of a feature. Take the name out of the file, run it again, and tell the PM that this entry stays in the product
   - Another error: show its words and stop. It printed a `branch:` line: running the same command again finishes the move
5. For the `branch: <global folder> <branch>` line, before anything is merged, run `node <plugin>/scripts/constitution-check.ts mark . global <global folder> <branch>`: the product follows these entries already, so they are not checked as new
6. For each `branch:` line, push and create the merge request, as "Push such a branch" in [the feature constitution](../../references/feature-constitution.md) says
7. Give the PM the link of each merge request, or, for a repo with no remote, the branch to merge by hand. Say to merge the one of the global constitution first: until then the entries would count nowhere

## End the connection

After the PM's yes:

1. In `pipeline.yaml` write `global-constitution: none`, and take its repo out of `repos:`
2. It lay outside: run `node <plugin>/skills/setup/scripts/workspace-files.mjs close . <global folder>`, with the folder from before the change
3. Say that its entries no longer count for this product, that the folder stays as it is, and that files made from its design system stay in the product's code
