# Tests: Docs tree

### TREE-6 Changed only by onboarding, the docs tree check, the missing tests and the migration
> The docs tree changes only through onboarding, through the docs tree check, which can run before the release, through creating the missing tests for existing behaviours or checking them again, only by points the PM confirmed, and once through the migration to the constitution, which only changes the names of entries in it; never by hand.

- **TREE-6-1** Create missing tests and confirm points → the documentation of the product changes only by the confirmed points
- **TREE-6-2** Leave a point unconfirmed → the documentation does not change for it
- **TREE-6-3** Run a check of existing tests where nothing is confirmed → the documentation is unchanged
- **TREE-6-4** Ask the AI to edit a sentence of the documentation of the product directly → it does not, the change has to go through a step that may change it

### TREE-9 Release started by the PM
> Only the PM starts the release of a feature; it is the last step, whether the pipeline or a dev team built the feature. In one run it brings the normal folder up to date, settles what is open from the check of a dev team's build, runs the docs tree check when the docs tree is not written yet, records the release, removes the worktrees and closes the feature folder, in this order. It also carries out the workflow entries for the moment after the merge, and at its end the quick check runs when something is due, and compares the feature with the entries merged since its plan, as "New and changed entries are checked once" says.

- **TREE-9-1** Release a feature with open gaps of a dev team's check → the release settles them before the documentation is written
- **TREE-9-2** Finish a build or a check → no release starts by itself
- **TREE-9-3** Release a feature that a dev team built → the PM can start it, and it ends with the feature folder closed

### TREE-11 No merge when the change does not fit
> If the change does not fit the docs tree, or a modified behaviour lost a followed constitution entry or an exception without the change saying so, nothing is merged and no knowledge scan runs. The AI fixes in the module files what the inputs already answer, generates the spec again and tries again; for the rest it shows the PM the problems. At the release nothing is recorded until the change fits, and the feature folder stays open.

- **TREE-11-1** Run the documentation check with a change that does not fit → neither the documentation nor the tests next to it change

### TREE-15 The docs tree check writes on a branch
> The docs tree check merges a feature's change into the docs tree and then runs the knowledge scan. It writes on the feature's branch, or on a branch of its own when the pipeline did not build the feature, and never on the base branch. It works in the worktree of that branch and creates one where there is none, never in the normal folder; from the feature folder it writes every addition, change and removal of a constitution entry or a rejected candidate that the branch does not hold yet, except those brought forward or meant for all products, and leaves what else is there; the build or the release that runs it commits the result. The docs tree, new constitution entries, rejected candidates and the lines that name a followed constitution entry all lie on that branch.

- **TREE-15-1** Run the documentation check → the tests lie on the same branch as the documentation, never on the base branch

### TREE-17 Run again as a whole
> After every later round of changes to the feature, the check runs again as a whole before the next push. The docs tree on the branch then holds the feature's change as it is now, nothing twice and nothing left over from the version before. Each run merges into the docs tree as it was before the feature; constitution entries, rejected candidates and followed constitution entries from an earlier run stay, unless the feature folder changes or removes them, and so does what other features merged in the meantime. When the docs home's merge request is already merged and another repo still gets a round, the docs tree goes onto the same branch, with a new merge request; the release waits for that merge too.

- **TREE-17-1** Run the check again after a round of changes → the tests on the branch are those of the current version, none twice and none left over

### TREE-25 The release shows what was not done
> Before its last message the release adds what was not built to the out-of-scope list as `not done`: behaviours of a skipped task or a refused action, behaviours the check of a dev team's build found not built, and changes the PM wanted after the build that were not built. The last message of the release lists the feature's `not done` entries, numbered, and asks nothing about them. The PM can answer, for example "defer 2 5", and those become ideas that name the feature; the others stay `not done`. Nothing waits for an answer. An answer counts only in the session of the release; later the PM notes an idea. The list stands before what is left to do, such as a merge, which stays the last thing in the message. Without `not done` entries the message does not mention the list.

- **TREE-25-1** Release a feature where the check found a behaviour not built → the last message lists it among the `not done` entries, numbered
- **TREE-25-2** Answer "defer 2" → entry 2 becomes an idea that names the feature
- **TREE-25-3** Release a feature with nothing left out → the message does not mention the list
- **TREE-25-4** Release a feature with a skipped task and a change wanted after the build that was not built → both stand in the last message as `not done`
- **TREE-25-5** Give no answer to the list of `not done` entries → nothing waits for it and they stay `not done`
- **TREE-25-6** Release with a merge still to do and `not done` entries → the list stands before the merge, which is the last thing in the message

### TREE-26 The tests lie next to the docs tree
> Until a feature is released its list of tests lies in the feature folder. The docs tree check then puts the tests next to the docs tree in the docs home, one file per capability: new ones are added, changed ones replace the old text, and the tests of a removed behaviour go with it. When the new test of a changed behaviour is still unclear, the old one goes all the same; a behaviour that was not built keeps its old tests. Tests still marked as unclear, tests of behaviours that are not built, and tests of a criterion alone stay in the feature folder.

- **TREE-26-1** Look for the list of an open feature before its release → it lies in the feature folder only
- **TREE-26-2** Run the documentation check for a feature with new and changed behaviours → their tests lie next to the documentation of the product, one file per capability, changed ones replacing the old text
- **TREE-26-3** Run it for a feature that removes a behaviour → the tests of that behaviour are gone there
- **TREE-26-4** Run it when the new test of a changed behaviour is unclear → the old test is removed, and the unclear one stays in the feature folder only
- **TREE-26-5** Run it for a changed behaviour that was not built → its old tests stay next to the documentation, and the new ones stay in the feature folder
- **TREE-26-6** Run it for a feature with tests of an acceptance criterion alone → they stay in the feature folder
- **TREE-26-7** Run the documentation check with an added behaviour whose test is still unclear → that test stays in the feature folder only

### TREE-27 The release of a feature that was never checked
> At the release of a feature that devs built and nobody checked, the release offers the check once; when only a part was checked, it offers it for the rest. The PM can decline: the spec goes into the docs tree, and one line says that it is unchecked. The PM can say that it was checked by hand: it counts as checked, and nothing more is said. Neither needs a reason or a record of what was tested.

- **TREE-27-1** Release a feature devs built that was never checked → the release offers the check once
- **TREE-27-2** Release a feature of which only a part was checked → the check is offered for the rest
- **TREE-27-3** Decline the offer → the documentation gets the spec, and one line says that it is unchecked
- **TREE-27-4** Answer that it was checked by hand → the release goes on as for a checked feature, without that line and without asking for a reason or record

### TREE-28 The docs tree gets what is true
> At the release of a feature that devs built, a behaviour the check found not built stays out of the docs tree and goes onto the out-of-scope list as `not done`, unless the PM overrules it. For a deviation or a partly built behaviour that is not decided yet, the release asks which side is right, all in one message, and waits for the answer. The build is right: the docs tree gets what the build does. The spec is right: the docs tree gets the spec's text, the gap stays on the list for the devs, and the last message names it. An open question is asked in the same message; without an answer the docs tree gets the spec's text. Nothing else holds the release up.

- **TREE-28-1** Release a feature where the check found a behaviour not built → it is not in the documentation and stands on the out-of-scope list as `not done`
- **TREE-28-2** Release where the PM overruled a "not built" verdict → the behaviour is in the documentation and not on the out-of-scope list
- **TREE-28-3** Release with two undecided deviations or partly built behaviours → the release asks in one message which side is right and writes nothing into the documentation before the answer
- **TREE-28-4** Answer "build" for one → the documentation gets what the build does
- **TREE-28-5** Answer "spec" for one → the documentation gets the spec's text, the gap stays on the list for the devs and the last message names it
- **TREE-28-6** Leave an open question of the check unanswered in that message → the documentation gets the spec's text
