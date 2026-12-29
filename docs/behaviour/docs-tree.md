# Docs tree

Code: TREE

Describes what the product does and why, one document per capability, above the code; after a release it is the product's truth.

### TREE-1 Behaviour above the code
The docs tree describes what the product does and why, in the product glossary's terms, with no implementation details and nothing about how the code does it.
Added value: the PM looks up what the product does without reading code, so planning is fast and cheap.

### TREE-2 Lives in the code repo
The docs tree lives in the product's code repo, next to the product glossary.

### TREE-3 One document per capability
Each capability has one document with a name, a short code and its behaviours.

### TREE-4 Behaviour IDs for life
Every behaviour has an ID made of its capability's code and a number; the ID stays with the behaviour for life and is never used again, also after the behaviour is removed.
Reason: a spec change adds, modifies or removes a behaviour by its ID, mechanically.

### TREE-5 Reason and added value with the behaviour
A behaviour may carry its reason and its added value; both are optional and never guessed.
Added value: the why is not lost when the feature is closed.
Follows: The why is kept

### TREE-6 Changed only by onboarding, the docs tree check, the missing tests and the migration
The docs tree changes only through onboarding, through the docs tree check, which can run before the release, through creating the missing tests for existing behaviours or checking them again, only by points the PM confirmed, and once through the migration to the constitution, which only changes the names of entries in it; never by hand.

### TREE-7 Onboarding, once
Onboarding builds the docs tree of an existing product from its code once: the PM confirms the list of capabilities, then each document one at a time; only a confirmed document enters the tree.
Added value: the PM can start planning on an existing product, and the tree says only what the PM agrees with.
Follows: Lasting knowledge needs the PM's yes

### TREE-8 Onboarding never guesses a why
Onboarding adds a reason or an added value only where a source states it (docs, commit messages) or the PM gives it, and names the source.

### TREE-9 Release started by the PM
Only the PM starts the release of a feature; it is the last step, whether the pipeline or a dev team built the feature. In one run it brings the normal folder up to date, settles what is open from the check of a dev team's build, runs the docs tree check when the docs tree is not written yet, records the release, removes the worktrees and closes the feature folder, in this order. It also carries out the workflow entries for the moment after the merge, and at its end the quick check runs when something is due, and compares the feature with the entries merged since its plan, as "New and changed entries are checked once" says.

### TREE-10 Mechanical merge
In the docs tree check the feature's change is merged into the docs tree by behaviour ID: an added behaviour goes into the document of its code, a modified one replaces the old text, a removed one goes and its ID is retired. A behaviour with a code not yet in the tree creates the document of its new capability. Documents the change does not touch stay as they are.
Reason: an AI rewrite at release loses details and goes stale.
Follows: What is done again and again is a script

### TREE-11 No merge when the change does not fit
If the change does not fit the docs tree, or a modified behaviour lost a followed constitution entry or an exception without the change saying so, nothing is merged and no knowledge scan runs. The AI fixes in the module files what the inputs already answer, generates the spec again and tries again; for the rest it shows the PM the problems. At the release nothing is recorded until the change fits, and the feature folder stays open.

### TREE-12 A re-run records the release once
Running the release again after a stop does not record the release a second time.

### TREE-13 The docs tree is the truth once merged
Until the branch with the docs tree is merged, the feature's spec is the truth; then the docs tree takes over.

### TREE-14 Nothing is written without a working merge
Before the docs tree check or the release writes anything, it checks that Node is there in the needed version; if not, it names the needed version and stops, and the feature is not recorded as released.
Reason: on Node 24.0 or 24.1 the merge would do nothing and report no error.

### TREE-15 The docs tree check writes on a branch
The docs tree check merges a feature's change into the docs tree and then runs the knowledge scan. It writes on the feature's branch, or on a branch of its own when the pipeline did not build the feature, and never on the base branch. It works in the worktree of that branch and creates one where there is none, never in the normal folder; from the feature folder it writes every addition, change and removal of a constitution entry or a rejected candidate that the branch does not hold yet, except those brought forward or meant for all products, and leaves what else is there; the build or the release that runs it commits the result. The docs tree, new constitution entries, rejected candidates and the lines that name a followed constitution entry all lie on that branch.
Added value: the base branch changes only through a merge request or a merge by the PM.

### TREE-16 One check for both paths
The build's finish and the release run the same docs tree check, always in the same order: first the merge into the docs tree, then the knowledge scan.

### TREE-17 Run again as a whole
After every later round of changes to the feature, the check runs again as a whole before the next push. The docs tree on the branch then holds the feature's change as it is now, nothing twice and nothing left over from the version before. Each run merges into the docs tree as it was before the feature; constitution entries, rejected candidates and followed constitution entries from an earlier run stay, unless the feature folder changes or removes them, and so does what other features merged in the meantime. When the docs home's merge request is already merged and another repo still gets a round, the docs tree goes onto the same branch, with a new merge request; the release waits for that merge too.

### TREE-18 The check tells what it did
After the check the PM sees in a few lines, by name, which behaviours were added, changed or removed and which constitution entries were added, changed or removed. When another feature changed or removed the same behaviour since, the message says by name whether that text stayed or this feature's new text replaced it. Where the new text replaced it, the AI carries over what the other feature added, and asks the PM when the two contradict each other.

### TREE-19 Other open features are not looked up
The check does not fetch the newest base branch and does not compare with the branches of other features.
Reason: it costs extra time and a fresh look at the repo, and only adds value when several people work on the same repo.
Follows: What takes long or costs a lot runs only when the PM chooses it

### TREE-20 The release sees whether the docs tree is written
The release finds out by itself whether the docs tree already holds the feature's change as it is now, and the branch its constitution entries and rejected candidates; the PM does not say how the feature was built. When it does, the release runs neither the merge into the docs tree nor the knowledge scan again. When the branch holds an older version, for example after a round of changes that ended with "keep", or lacks a change to a constitution entry or a rejected candidate that the feature folder records, apart from those brought forward or meant for all products, the check runs again; when the branch is merged already, the missing change goes onto the same branch, which then needs one more merge, and the release goes on as "A kept branch gets the docs tree at the release" says for a branch merged by hand.

### TREE-21 A kept branch gets the docs tree at the release
When the pipeline built the feature and the docs tree is not written yet, the release runs the check on the existing feature branch, never on a second one. A docs home the build did not change has no such branch yet and gets one of the same name. The decisions a user would notice and the marks for what was not built are written down first, as before every check. When that branch is not merged yet, the PM then merges code and docs tree together, by a merge request after the PM's yes to the push or by hand, and starts the release again. When the PM already merged it by hand, the docs tree goes onto the same branch, which then needs one more merge. In this case, with a branch already merged by hand, the release goes on as without a build: it asks whether to push, creates the merge request for the docs tree, and releases and closes the feature in the same run; after a no or a failed push too, and then the message names the branch and the command to push it later. The message names the merge that is left as the last thing to do.
Reason: the code is already delivered and only the docs tree waits.

### TREE-22 A branch of its own without a build
When the pipeline did not build the feature, the release creates a branch for the docs tree, runs the check there and creates a merge request after the PM's yes to the push. It does not wait for that merge: the release is recorded, the folder closed, and the message names the merge request as the last thing to merge. When the PM says no to the push, the feature is closed all the same, and the message names the branch and the command to push it later. A push or a merge request that fails is treated the same way: the release shows why and forces nothing. The worktree of the docs branch is removed in the same run, once the docs tree is committed; the branch stays. Without a remote the docs tree stays on its branch, and the message says that the PM merges it by hand.
Added value: the base branch changes only through merge requests on this path too.

### TREE-23 The normal folder is brought up to date first
Before it checks or writes anything, the release pulls the merged state into the normal folder of each code-writing repo the feature changed and of the docs home; the normal folder is the repo's folder in `repos/` where the PM works, not a worktree. It does so only when the base branch is checked out and nothing uncommitted is in the way; otherwise it says why not and gives the command. The release then goes on: it looks up on the remote what the docs tree holds, and a branch it creates starts from there. Without a remote it looks in the base branch of the local repo, and a branch it creates starts from there.
Added value: the next build and the planning start from the current code and docs tree.

### TREE-24 A double behaviour ID is reported
When two behaviours in the docs tree have the same ID, the release shows both by name, goes on and changes neither; the PM settles it in a later feature. Until then a later change by that ID has two targets.

### TREE-25 The release shows what was not done
Before its last message the release adds what was not built to the out-of-scope list as `not done`: behaviours of a skipped task or a refused action, behaviours the check of a dev team's build found not built, and changes the PM wanted after the build that were not built. The last message of the release lists the feature's `not done` entries, numbered, and asks nothing about them. The PM can answer, for example "defer 2 5", and those become ideas that name the feature; the others stay `not done`. Nothing waits for an answer. An answer counts only in the session of the release; later the PM notes an idea. The list stands before what is left to do, such as a merge, which stays the last thing in the message. Without `not done` entries the message does not mention the list.

### TREE-26 The tests lie next to the docs tree
Until a feature is released its list of tests lies in the feature folder. The docs tree check then puts the tests next to the docs tree in the docs home, one file per capability: new ones are added, changed ones replace the old text, and the tests of a removed behaviour go with it. When the new test of a changed behaviour is still unclear, the old one goes all the same; a behaviour that was not built keeps its old tests. Tests still marked as unclear, tests of behaviours that are not built, and tests of a criterion alone stay in the feature folder.
Follows: What is done again and again is a script

### TREE-27 The release of a feature that was never checked
At the release of a feature that devs built and nobody checked, the release offers the check once; when only a part was checked, it offers it for the rest. The PM can decline: the spec goes into the docs tree, and one line says that it is unchecked. The PM can say that it was checked by hand: it counts as checked, and nothing more is said. Neither needs a reason or a record of what was tested.
Reason: it could have been checked by hand but not recorded in the pipeline, which would be too much paperwork.

### TREE-28 The docs tree gets what is true
At the release of a feature that devs built, a behaviour the check found not built stays out of the docs tree and goes onto the out-of-scope list as `not done`, unless the PM overrules it. For a deviation or a partly built behaviour that is not decided yet, the release asks which side is right, all in one message, and waits for the answer. The build is right: the docs tree gets what the build does. The spec is right: the docs tree gets the spec's text, the gap stays on the list for the devs, and the last message names it. An open question is asked in the same message; without an answer the docs tree gets the spec's text. Nothing else holds the release up.
Reason: only the PM can say what is true.
