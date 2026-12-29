# The migration to the constitution

Applies when the line of `workspace-update.mjs` says that rules and glossary move into the constitution. The workspace then still has the old structure: `docs/rules/` and `docs/GLOSSARY.md` in the docs home, `terms.md` and `rules/` in the folders of open features. Each rule becomes a constitution entry, and the glossary becomes a constitution part. Closed features stay as they are.

Only `setup` knows the old structure. For the PM, say "your rules and your glossary move into the constitution".

`<script>` is `node <plugin>/skills/setup/scripts/migrate.ts`. `<docs home>` is the folder of the docs home that `node <plugin>/skills/setup/scripts/repos.mjs list .` prints.

## 1. Look

Run `<script> list . > <list file>`, with a file in the temp folder, and read all of it.

- `The migration was cut off`: an earlier session did not come to its end. The PM's yes to that list still holds; ask nothing again. The file in the command it names holds the plan. Run the command it names: it finishes `apply`, or prints the lines of a finished one again. Then go on with point 2 of "4. After the yes". From there on a point can be done already, wholly or half: look first, and do only what is open. Whether the tests and `mark` ran can't be seen: run them again, which does no harm
  - The PM merged `<branch>` already: leave out its push, its merge request and "To merge `<branch>` next", and run `end`
  - `<branch>` is nowhere, neither here nor on `origin`: another computer made it and never pushed it. Run `end`, and go through `/setup` again
- `running` names a feature: a build or a round of changes is running there. Tell the PM which one, and that the move has to wait until it has ended or stopped. Change nothing, and go back to `setup`
- Another error: show its words to the PM, and go back to `setup`

## 2. Make the plan

Write the plan to a file in the temp folder. It names every rule of `rules`, by its `id`:

```json
{
  "rules": [
    { "id": "keep-it-short", "part": "core-principles" },
    { "id": "F-12/say-what-went-wrong", "part": "interaction-principles", "group": "Use error robustness", "name": "Say what went wrong", "statement": "Every message says what went wrong and what to do." }
  ],
  "workflow": [
    { "name": "Raise the version", "group": "Before the push", "statement": "Raise the version in `package.json`.", "once": true }
  ]
}
```

**The constitution part.** "Which constitution part" in [the constitution format](../../references/constitution-format.md) decides, never `glossary` or `design-system`: these hold no statements. `part` takes the names from the example, and `coding-standards`, `workflow` and `spec-template`.

- `group` is the heading, as "Headings" there lists it; only `interaction-principles` and `workflow` have one, and there it is needed
- `once: true` only in the workflow, when the text means once per feature, as in "raise the version once"; not for "at every build"
- A rule of a feature with the same file name as a rule of the product is a new version of it: both get the same `part`. The same name before gives the same name after

**The words.** Read `docs/GLOSSARY.md` in the docs home and `terms.md` of each open feature first. `words` names, by `id`, each word in a rule's name or statement that the glossary avoids, with the term to `use`, or that was a term once, with an empty `use`.

- The word stands for what the term names: put the term in its place, in `name` or in the whole `statement`. An empty `use`: take the term that holds this meaning now
- It means something else, or is an ordinary word: leave it. A term from very long ago is often only that
- Change nothing else. The meaning stays, and no rule is dropped, joined with another or worded better. Leave out `name` and `statement` where they stay
- The glossary moves as it is. Only a definition in it that names the old place gets the new one: put it into the list, before and after. The plan has no field for it; you change it after `apply`

**The boundaries.** A boundary that the PM added to the block "Agent skills" and that is a step with a moment, such as "raise the version before the merge request", becomes an entry under `workflow`, with its moment as `group`.

- `name` in a few words; `statement` in the PM's words, with the repo it is for and without the moment, which `group` says
- The default boundaries of [the template](./templates/agent-skills-block.md) stay, also "run the tests before every commit"
- What the AI may do, asks first or never does stays a boundary, and so does how something is done without a moment
- Without a docs home there is no place for them: leave `workflow` empty

## 3. One list, one yes

Show every rule in one list, by constitution part:

- its name, its statement and its heading; for a rule of an open feature also the name of that feature
- why this constitution part, only where two fit
- each changed text before and after
- the suggested workflow entries, each with its moment, and that they leave the instructions for the AI

Say in one line that the glossary moves too. Rejected candidates move and are not shown.

Then ask for one yes, and say what it covers: the change on a branch of its own in the docs home with its push and its merge request, the folders of the open features, and their branches, which are pushed where they were pushed before. On the docs home's branch, texts that point to the old place and tests that fail because of the move are changed too. The PM can move or reword single entries: change the plan, show these again and ask again.

The PM agrees to only some of the list, or wants a rule gone: say that nothing moves before a yes to the whole list, and that a rule can be removed afterwards, in a feature.

Before the yes nothing is changed. Without it, go back to `setup`; the line at the start of a session comes again.

## 4. After the yes

`<branch>` is the branch of the move, `constitution-migration`, also with a number behind it, as the line `migrated: <docs home> <branch>` names it. Without such a line only feature folders changed: leave out point 4.

A change on a branch, in points 3 and 4, is made in its worktree, when `git -C <docs home> worktree list` shows one, and committed there. Else make one:

1. `git -C <docs home> check-ignore -q .worktrees/` fails: add the line `.worktrees/` to the file that `git -C <docs home> rev-parse --path-format=absolute --git-path info/exclude` names
2. `git -C <docs home> worktree add .worktrees/<name of the branch> <name of the branch>`
3. After point 4, remove those that the move made, also in an earlier session, with `git -C <docs home> worktree remove`

The points:

1. Run `<script> apply . <plan file>`
   - It names mistakes in the plan and ends with `Nothing is changed yet.`: correct the plan. An entry the PM saw changes with it: show it again first
   - Another error: show its words to the PM and what would settle it. Then run the same command again; it goes on where it stopped
2. Take each boundary that is a workflow entry of the plan out of the block. The rest of its line stays
3. Settle each `left: <file>:<line>: <old name>` line: an old name that may mean the rule, or be ordinary text. Read the place. Ordinary text stays; where the rule is meant, put the new name:
   - In a feature folder: change the file
   - `<repo folder> <branch>:<path>`: change it on that branch
   - A file in `docs/behaviour/` on a feature's branch: leave it and name the place to the PM. `merge-record.json` holds the same text, and a change by hand would look like somebody else's
4. Bring in line what points to the old place, on `<branch>`. In its worktree run `git grep -nE "docs/rules|GLOSSARY\.md"`
   - A text that links or points to the old place, such as the README or a guide: give it the new one, `docs/constitution/GLOSSARY.md` or the file of the constitution part, with the path as seen from that text
   - A definition in the glossary: change only the place, as the PM saw it in the list. `docs/behaviour/` stays as it is
   - Code that names the old place: leave it. When it reads these files, name it to the PM
   - Then install what is needed and run the tests the block names for this repo. One that fails because of the move is settled here too; name any other to the PM. Then commit what you changed
   - You changed an entry or a term on this branch, here or in point 3: run `node <plugin>/scripts/constitution-check.ts mark . product <docs home> <branch>`, or the next check takes it for new
5. For each `push: <repo folder> <branch>` line run `git -C <repo folder> push -u origin <branch>`. For `<branch>`, create a merge request against the base branch, unless it has one
   - No `push:` line for `<branch>`: the repo has no remote, and the PM merges it by hand; or it is on `origin` already, and only the merge request can be missing
   - The push fails: name the branch and why, force nothing, and do not run `end`. The line at the start of a session then keeps naming `/setup`, which goes on here
6. Run `<script> end .`, once points 2 to 5 are done. It deletes what a later session would go on with
7. Tell the PM in a few lines:
   - To merge `<branch>` next, with the link of its merge request; until then the steps work without the rules and the glossary
   - A `migrated` line names a feature's branch: to merge with a merge commit, not a squash, because that branch holds the same commits already and would conflict
   - `not moved: <file>`: the PM's uncommitted changes to this file are still only there
   - `migrated without merging …`: this feature's branch has the new structure, but changed the same files as the migration; they have to be joined when the feature is merged
   - That the changes in the workspace are the PM's to commit

Then go back to `setup`.
