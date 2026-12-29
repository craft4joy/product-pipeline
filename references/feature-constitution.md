# The feature constitution

Applies to every step that saves a constitution entry, a term, an exception or a rejected candidate, and to the build, the [docs tree check](docs-tree-check.md) and the release, which write them onto a branch.

They live in the feature folder until then. Other features follow them after the merge; a feature that is never built takes them along, except those the PM brought forward.

`<script>` is `node <plugin>/scripts/feature-constitution.ts`. The normal folder of the docs home and the folder of the global constitution: `node <plugin>/skills/setup/scripts/repos.mjs list <workspace>` prints both, as `folder`. In a command a name stands in single quotes, because in double quotes the shell runs what a backtick or `$(` in it starts. A `'` inside is written `'\''`.

## The files

- `constitution/product/`: what is meant for this product
- `constitution/global/`: what is meant for all products
- `constitution/record.json`: written by the scripts only

Both folders hold the files that [the constitution format](constitution-format.md) names, only those with something in them. A new or changed entry or term stands there whole, under its heading. What goes is a `removed:` line in the file of its constitution part:

```md
# Glossary

## Orders

**Order**:
What a buyer has paid for.
_Avoid_: cart, purchase

removed: **Basket**
```

`constitution/product/REJECTED.md` holds the rejected candidates, also one you suggested for all products.

### Exceptions

- A behaviour deviates from an entry: its decision in the module file ends with ` · Exception: <entry name>: <why>`; the spec carries it to the behaviour
- A place in the code deviates: a line ``- `<path>`: <why>`` under `### <entry name>` in `constitution/product/EXCEPTIONS.md`, for an entry of the product and for a global one
- The whole product deviates from a global entry: no exception, but an entry of this product that overrules it

## Save

Right after the PM's answer, never collected for later:

1. Change the files in `constitution/product/` or `constitution/global/`. An entry the PM wants gone gets a `removed:` line; in `constitution/global/` that deletes it for all products. A change the PM withdraws is no removal: see "Taking back a change". A name never stands there both as an entry and as removed
2. Run `<script> note <feature folder> <normal folder>`, with the docs home's normal folder. It keeps what the product held before
   - Without a docs home, or without Node 24.2 or later: leave this step out, and save all the same

### Taking back a change

The PM withdraws an entry or a change of this feature, or drops it to follow the global entry. What the feature did not change counts again.

- **No branch holds it:** take it out of the file, without a `removed:` line
- **`write` or `write-global` put it onto a branch:** put it back in the file to what the base branch of that repo has: its text, or, where it has none, a `removed:` line. The next `write` puts that onto the feature's branch
  - In `constitution/global/`: run `write-global` again right away, push the branch if it was pushed before, and then take it out of the file, so that nothing of this name is deleted later
    - `conflict:` somebody edited the entry on the branch, and it still stands there. Ask the PM whether it goes all the same, and go on as "Conflict" says. The PM keeps the edited text: take it over into the file, where it then stays
    - It was pushed before: the withdrawal is the yes to pushing it again. It was not pushed: push nothing
    - Nothing is left on the branch, `git -C <folder> diff <base branch>...<branch>` prints nothing: tell the PM to close its merge request
- **To follow the global entry**, in `constitution/product/`: a `removed:` line when the product or the feature's branch has an entry of this name, never the product's text, which would overrule the global one
- **It was brought forward and is not merged:** take it out of the file, and name that branch and its merge request, so that the PM closes them
- **It is merged into the global constitution already:** taking it out changes nothing there. Say that it stays in force for all products; a `removed:` line deletes it for all of them and needs the PM's yes to that

## Write onto the branch

`<script> write <feature folder> <worktree> --product <normal folder>`, with the worktree of the branch in the docs home and the docs home's normal folder. Only the start of a build, a round of changes and the docs tree check run it.

- It writes what is meant for this product and the branch does not hold yet into `docs/constitution/`, and leaves the rest. What was brought forward is not written again
- A glossary change the PM made by hand in the normal folder is the PM's: neither move nor commit it
- An entry's lists "Generalises" and "Exceptions" on the branch stay
- It ends with `Written.` or `Nothing to write.`; the lines before say what was added, changed or removed
- `conflict:` or `ask again:`: it wrote nothing at all; go to "Conflict"
- Any other error: show it to the PM and stop

## Entries for all products

`<script> write-global <feature folder> <folder of the global constitution>` puts what stands in `constitution/global/` onto a branch of the global constitution. Run it with the feature's push, and again at every release, because an earlier push there can have failed; both only when `constitution/global/` holds something.

- The PM's one yes to the push covers both: the product's merge request and the one of the global constitution. Go on with "Push such a branch"
- The feature waits for no merge there. Name it as still to do

## Bring forward

When the PM said so, as "Bringing it forward" in [entries on the spot](entries-on-the-spot.md) says. The entry is saved before.

1. Run `<script> forward <feature folder> <repo folder> '<name>' --level product|global`, one entry at a time: for this product with the normal folder of the docs home, for all products with the folder of the global constitution. The normal folder stays as it is
   - For this product and without a docs home: say that it can't be brought forward yet, and write nothing
   - `"<name>" stands there more than once`: give one of the names it lists, `<constitution part>/<name>`
   - A complete design system can't be brought forward: say that it goes with the feature's push
2. Go on with "Push such a branch". The PM's words were the yes; do not ask again

The entry stays in the feature folder and is noted there as brought forward; the feature's own branch does not add it a second time. It counts for all features once the PM merged it.

## Push such a branch

Holds for `forward` and `write-global`. Both commit on a branch of their own and name it: `branch: <repo folder> <branch>`.

- `Nothing to write.` without a `branch:` line: it is merged there already, or, after `write-global`, it was brought forward and still waits on that branch. Say which
- `conflict:` or `ask again:`: nothing was committed; go to "Conflict"
- Any other error, also a commit that the repo's hook refused: show its words to the PM, and leave it there
- Push it with `git -C <repo folder> push -u origin <branch>`, then create a merge request against the repo's base branch and give the PM its link. The branch had one already: the push updates it. In the global constitution its title and text name no product and no feature
- `remote: none` under the branch: push nothing. The branch stays for the PM to merge by hand; name it with its repo
- The push fails: name the branch and why. Force nothing; the entry stays in the feature folder, and the step goes on
- Only the PM merges it

## Conflict

`conflict:` another feature, or somebody by hand, changed the same entry or term. The output shows the text before, the one on the branch and the one in the feature folder.

1. Join both changes in the feature folder. The branch's text alone is right: take it over as it is
2. They contradict each other: ask the PM first, for all of them in one message; nothing is written before the answer
3. Run the same command again, with `--joined '<name>'` for each one, with the name as the output has it

`ask again:` names two entries that contradict each other and that the PM kept, this feature's first; the other one is in the constitution now. Show both texts. The PM rewords or drops this feature's entry, or decides to keep both; then the same command with `--joined '<name of the entry of this feature>'`.
