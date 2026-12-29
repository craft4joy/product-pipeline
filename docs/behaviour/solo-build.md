# Solo build

Code: SOLO

### SOLO-1 Planning is a step of its own
The PM starts the plan step after approving the spec. A PM who hands the spec to a dev team does not start it. Starting it counts as the PM's approval of the spec; open questions still in the spec are asked like gaps, before the plan is approved, except those the PM ignored by going on without answers. Without a generated spec, the plan step says so, names the step that is due and stops.

### SOLO-2 One plan in the feature folder
The plan is one file in the feature folder, next to the spec, and names the spec it was written from.

### SOLO-3 What the plan holds
The plan holds the goal, the approach, the spec it was written from, what applies to every task, the unmentioned cases most likely to bite a user, and the tasks, each with its files, its tests and its steps. Every behaviour the spec adds, modifies or removes is covered by at least one task; so is every decision of the module files that changes no behaviour.

### SOLO-4 Technical edge cases are settled in the plan
The plan settles technical edge cases, such as moving old data or two things happening at once; the spec leaves them out.

### SOLO-5 Gaps in the spec are asked before the plan is approved
A gap or contradiction in the spec that the plan step finds is sorted into the four kinds of points; one of the kind "Questions" is put to the PM before the PM is asked to approve the plan. The answer, or the AI's call, goes into the module file, the AI generates the spec again at once, and the plan step goes on, without a new AI review and without a new approval of the spec. A technical point a user would not notice is an AI's call that stands in the plan.

### SOLO-6 Several code-writing repos
A plan can hold changes in more than one code-writing repo and says for each task which repo it changes. The build then creates a worktree in each, with the same branch name; the first and the last test run and the commits happen in every one, and the review of the whole change covers all of them. The PM's choice at the end holds for all; with "push" each gets its own merge request.

### SOLO-7 The AI checks its own plan
The AI checks the plan it wrote before showing it; no separate reviewer reads it.

### SOLO-8 One question at the end of the plan step
The plan step ends with one message that links the plan and asks whether it captures what the PM wants and which of the two ways to build: a new AI per task, or one AI for everything. It names both ways and recommends one, with a reason taken from the plan. When the PM has already named the way, it asks only about the plan. When the PM asks for changes, the plan is changed and the PM is asked again. When the PM approves the plan without naming a way, the recommended way counts as chosen, and the build says so; an unclear answer is asked again. The chosen way is saved in the feature folder. In a round of changes after the build this question is not asked, because the PM's one yes covers it.

### SOLO-9 The PM's answer starts the build
Once the PM approves the plan and the way to build is known, the build starts in the same session, without a command in between. Before that answer there is no worktree, no branch and no code change.

### SOLO-10 A newer spec version is not checked
The build starts with the plan as it is, also when a newer version of the spec exists than the one the plan was written from.
Reason: the risk is minimal, because the PM has to start the spec generation and the build themselves.
Follows: Taken over as it is, unless a deviation adds value

### SOLO-11 No plan, no build
Without a plan in the feature folder, the build says so, names the plan step and stops.

### SOLO-12 Started in a session of its own
When the PM starts a build that has not begun yet in a session of its own, starting it counts as the PM's approval of the plan; the build asks only which way to build, when the PM has not named it. Starting the build with one of the two ways names that way.

### SOLO-13 Only in auto mode
The build starts only when the session runs in Claude Code's auto mode. When it does not, the build asks the PM to switch it on and does not start. Other sessions are not changed. When the PM has switched it on, the build starts; the approval of the plan and the chosen way still hold in this session. When the build cannot tell whether auto mode is on, it asks the PM and takes the PM's word.
Reason: during planning the PM is there anyway, and a permanent setting would loosen sessions that have nothing to do with a build.

### SOLO-14 A worktree of its own
The build works in a worktree of each code-writing repo the plan changes, on its own feature branch; not in the PM's working folder and not in a worktree of the workspace. A worktree lies inside its repo, and git ignores it. Uncommitted changes in the repo's normal folder stay as they are, and the build says that it does not contain them.

### SOLO-15 The build commits by itself
The build commits without asking, only in its worktree and on its feature branch. When the workspace's instructions still say that the AI never commits or pushes on its own, the build says so before it creates anything, names `setup`, and does not start.

### SOLO-16 No worktree, no build
When the worktree cannot be created, for whatever reason, the build says why and does not start; it never works in the repo's normal folder. This also holds when no branch is checked out in the normal folder; the build then names the folder.

### SOLO-17 All tests run before the first task
Before the first task the build installs what the repo needs and runs all tests once. When they pass, it says that it is ready. When they fail, it shows the failures and asks the PM whether to go on or to look into them first; it adds no named causes and no commands to copy. "Look into them first" means that the AI looks for the cause with the PM and then asks again. When the PM goes on, the known failures are saved as a decision; they hold up no task, count again at the last test run, and are not asked about a second time. A failed installation is shown and asked about in the same way; in a repo without tests the build says so and goes on. While its question is open, the build waits and starts no task. In a round of changes after the build these tests are not run again, because all tests passed at the end of the build; only a repo that gets its first task in the round gets this first test run.
Reason: the step already tells the PM something, and when it fails the PM can ask what went wrong.
Follows: Taken over as it is, unless a deviation adds value

### SOLO-18 Runs without the PM
The build does all tasks of the plan one after the other and does not ask the PM between them.

### SOLO-19 Test-first
For every task the test is written first, seen to fail, and then made to pass. Before the code of a task is written, the build creates, changes and deletes tests without telling the PM, because a changed behaviour needs different tests; it touches only the tests that the changed behaviour needs. A test that no longer runs in GitHub because of this stands in the message at the end. This is about the builders' own tests; the functional tests are made after the tasks, as "Another AI makes a test runnable" says. Where a test makes no sense, for example for a settings file, the build decides that itself and saves the decision.

### SOLO-20 The build decides open points itself
What is unclear, contradictory or wrong in the plan is decided by the build, with the spec as the authority; it saves the decision and goes on. This also holds for a decision a user would notice. Between answers that are equally good, it takes the one that is easiest to reverse.
Exception: The PM is asked only what only the PM can answer: the build also decides what only the PM could answer, because the PM can be away for the whole build

### SOLO-21 The spec stays unchanged during the build
The build changes neither the spec nor the module files while it runs, up to the end of the last review. The one exception is a feature from before there were lists of tests: when its list is written during the build, its spec may change with it.

### SOLO-22 Four reasons to stop
Only four things stop a running build: a destructive action that cannot be undone, such as deleting data that nothing can restore; a security-sensitive action, such as changing access rights or handling secrets; an effect outside the worktree, and a plan so broken that every way forward is a guess. The build does not carry out the action and asks the PM. An effect outside the worktree is something that others see or that one asks about first, such as a merge, a push or a publication; saving in the feature folder, commits on the feature branch and installing what the repo needs do not count. The questions before the first task are not among the four.

### SOLO-23 A stop is saved
When the build stops, the reason and the question to the PM are saved in the feature folder, not only shown in the chat. After the PM's answer the build goes on. After a stop the PM can also start the build again, in this or a new session; it then shows the saved question. When the PM says no to the action, the build goes on without it and saves this as a decision.

### SOLO-24 A new AI per task
In this way of building, each task gets a new builder and then a new reviewer, who checks it against the spec's demands and for code quality. Serious findings are fixed and checked again, at most five rounds per task, each one fix and one new review of it; what is still open then is decided by the build and saved with its why, and the build goes on. Minor findings are not fixed at the task; they are saved as deferred points.

### SOLO-25 One AI for everything
In this way of building, one AI builds all tasks, and nobody else checks a task before the review of the whole change.

### SOLO-26 One review of the whole change
In both ways of building, one new reviewer on the most capable AI model checks the whole change at the end. It comes after the build was checked against its spec. The reviewers of the AI review are not used. When the session cannot start another AI, the AI that built everything does this review itself, and the message at the end says so.

### SOLO-27 One fix pass after the last review
After the review of the whole change there is one fix pass, never a second one. With a new AI per task, the reviewer also says which deferred points must be fixed after all, the pass covers all findings, and the fixes alone are reviewed once more. With one AI for everything, the pass covers the serious findings, each proven by a test that failed before the fix, except a place against a constitution entry that no test can show, then all tests run, there is no second review, and minor findings become deferred points. What is still open afterwards is decided by the build and saved with its why; a place that still goes against a constitution entry then waits for the PM before the push or before the branch is kept. Fixes the PM asks for afterwards are not part of this pass. A task finished after this review gets a review of the new commits, again with one fix pass.

### SOLO-28 The cheapest AI model that can do the task
With a new AI per task, each task is built with the cheapest AI model that can do it. With one AI for everything, the tasks are built with the AI model of the session.

### SOLO-29 After an interruption the PM starts the build again
A build that was cut off does not restart by itself; the PM starts it again with the feature ID. It goes on in the same worktree and in the saved way of building, also when the PM starts the other one, without a new approval of the plan: first with the task that was begun, then with the tasks never begun, then with the skipped ones. A task is finished when its tests pass and, with a new AI per task, its review is done; a skipped task is not finished and is tried again. A worktree that is gone is restored from its branch; when the branch is gone too, the build says so and asks whether to throw the build away.

### SOLO-30 Message at the end of the build
The build ends with a message that holds all its decisions in the order they were made, each with what it costs if it is wrong, all deferred points, and the name of the branch. It also names the tasks that were skipped and the behaviours of the spec that are missing because of them or because of an action the PM refused, and each new or changed test that is now left out of the run in GitHub, with why. It says in one line how many tests of the list a computer ran and how many an AI judged; open gaps stand there numbered, in the same form as in the check of a dev team's build, with the questions the build decided itself and the short list for testing by hand.

### SOLO-31 All tests run once more at the end
Before the PM is asked how to go on, all tests run once more. When they fail, the message at the end holds the failures, the PM is not asked how to go on, and nothing is merged or pushed. The PM says what to do; the failures are fixed in the worktree and all tests run again, until they pass. This also holds for failures the PM accepted before the first task and for those of a skipped task. An open gap of the check against the spec holds the choices back in the same way until the PM decides it: "the spec is right" starts another fix, "the build is right" changes the spec, and an overruled gap no longer counts. What a skipped task or a refused action left out is no gap and has no functional test, so it holds nothing back. An overruled functional test is taken out of the runs, and the feature folder keeps that the PM overruled it. When a test cannot be made to pass, the message names the ways that are left: solve the cause, merge by hand, or throw the build away.

### SOLO-32 Two choices at the end
After the message the PM chooses one of two ways: push, or keep the branch as it is. Push creates the merge request, or updates it when it is already open; it is the PM's yes to both the push and the merge request, and the AI does both without a second question. When the AI can only give the PM a link to create the merge request, it counts as created once the PM says so. Before the PM has chosen, nothing is pushed. No step of the pipeline merges a feature branch into the base branch.
Added value: no feature reaches the base branch without the PM's merge.
Follows: Taken over as it is, unless a deviation adds value

### SOLO-33 Decisions a user would notice reach the docs tree
Before the docs tree check runs, and before a round of changes is checked, the AI writes those decisions of the build that a user would notice into the right module file, marked as the AI's call and without a reason of the AI, and the spec is generated again. A behaviour that was not built, because its task was skipped or the PM refused an action, is marked so in the module file and leaves the spec; it comes back when it is built after all, because the marks are brought in line with what is built before each check. This new version needs no new AI review, no new approval and no new plan. Technical decisions stay only in the feature folder. When there is no such decision and every behaviour was built, the module files and the spec do not change. A decision a user would notice changes what a person using the product sees, can do or is refused. When no module fits, it goes into a new module. The PM can reject such a decision like any other change after the build; the PM's decision then replaces the AI's call. When generating the spec brings up an open question or a problem that cannot be fixed without the PM, the push waits for the answer. A new finding of the test engineer is no such question: its test is marked as unclear, the build decides, and the message at the end names it.

### SOLO-34 Deferred points in the merge request
The description of the merge request also holds the deferred points.

### SOLO-35 One flow for every change after the build
Every change the PM wants after the build goes the same way, whatever the reason: a decision of the build the PM rejects, feedback on the merge request, or a next idea while prototyping. The fix of a failed run in GitHub or of a conflict with `main` is no such change, because it decides nothing about the product; it goes as "One yes starts the fix" says. The changes the PM wants are written down, checked, asked about where needed, started with one yes, written into the spec, built, and end at the same choices. The round uses the pipeline's own steps for the module session, the spec, the plan and the build, and has none of its own. The worktree stays after the merge request is created, and the changes are made there.
Reason: always the same flow for changes, and all changes are written and checked against the spec first.
Added value: the same behaviour for every change, so the PM knows what to do and what follows.
Follows: Taken over as it is, unless a deviation adds value

### SOLO-36 Thrown away only on request
The work of a build is thrown away only when the PM asks for it in the conversation. The AI lists the branch, its commits and the worktree, and removes the work only after the PM typed "discard". Before it removes the worktree, it shows files that were never committed, also the names of those git ignores, unless an install or a build makes them again. The AI then removes the worktree and gives the PM the command that deletes the branch, because the git guardrails block it for the AI. The docs tree changes go with the branch. The constitution entries and rejected candidates, also those from the knowledge scan, stay in the feature folder, and the next build writes them again. A branch already pushed and its merge request stay, and so does a merge the PM made; the AI says so. The AI's calls of this build and the marks for what was not built leave the module files, and the spec is generated again when there were any; the next build starts from zero, with all tasks open, the way to build asked again and an empty list of decisions; the old list is kept apart. When the old branch still exists, the next build takes a new branch name.

### SOLO-37 No version step
The pipeline does not raise a product's version by itself; a product that needs this has a workflow entry for it.
Reason: it would be in many places, only to raise the version once at the very end.

### SOLO-38 The PM merges the merge request
The PM merges the merge request and then starts the release.

### SOLO-39 A plan is not overwritten silently
When the feature already has a plan, the plan step says so, and asks before it changes the plan, except in a round of changes, which only adds tasks. When the PM keeps the plan, the plan step checks it again, also for gaps in the spec, asks before this check changes it, and then asks its question at the end. When a build from it has begun, the plan step says so; the plan can then only grow by the tasks of a round of changes, or be changed after that build was thrown away.

### SOLO-40 Serious and minor findings
In the reviews of the build, a finding is serious when it harms a user or the product, such as a bug, a security problem, lost data, a missing function or a missing test; it is minor when it concerns style, optimisation or wording. A place that goes against a constitution entry of any part is always serious and is fixed, also when it is only about style; only a place where the task can't follow the entry, or that is left after the fix pass, goes the way that "A task that can't follow an entry" says. What counts is the effect on the person using the product, also where the spec says nothing.

### SOLO-41 A stuck task is skipped at last
A task that is stuck gets more context, a stronger AI model or smaller pieces, or the plan is corrected by a saved decision. When it still cannot be finished, for example because an access is missing, it is skipped together with the tasks that depend on it, and the rest is built. A skipped task leaves nothing half-built: its changes are undone before the build goes on, and the attempt stays readable in git.

### SOLO-43 Keep the branch
"Keep" does nothing more: the branch and the worktree stay for later, nothing is pushed, and the docs tree check does not run. The message says that the PM gets the choices again by starting the build again, and that the release adds the docs tree to the branch before the PM merges it, by a merge request or by hand. The build's decisions are not written into the module files yet; the next check or the next round does it.
Reason: prototyping happens on the branch of the merge request, so "keep" only puts work aside.

### SOLO-44 A push that fails
When a push or creating the merge request fails, the AI shows why and forces nothing. With one repo, the choices come again, and the docs tree check is not repeated when nothing changed since. With several repos, for each one that is not done the PM can only try the same choice again or leave it as it is.

### SOLO-45 Starting a finished build
Starting a build whose tasks are all finished or skipped tries the skipped ones again, then runs the last tests and shows the message and the choices again, also when a merge request is open. When the PM has said that it is already merged, the build says so and names the release as the next step; a progress line still missing from a build that was cut off at its very end is made up for first.

### SOLO-46 What the build needs
The build needs bash and does not work without it. GitHub's command-line tool is optional.

### SOLO-47 A merged repo is not built further
When a build changes several repos and the PM has said that one is already merged, nothing more is built there. Its skipped tasks stay skipped, and so do the tasks that depend on them, also in other repos. A repo whose merge request is still open can be changed further.

### SOLO-48 The docs tree check runs before a push
After the PM has chosen "push" and before anything is pushed, the docs tree check runs. A change that does not fit the docs tree holds the push back until it fits.

### SOLO-49 Without a remote only "keep"
When a repo has no remote, the build offers only to keep the branch and says why. With several repos, one without a remote is enough: "keep" then holds for all, also when only the docs home has none. The global constitution does not count here. The PM starts the release, which adds the docs tree to the branch, and merges by hand.

### SOLO-50 Code and docs tree in one merge request
The merge request holds the code and the docs tree together. When the build changed nothing in the docs home, the docs tree goes onto a branch of the same name there, with a merge request of its own; the PM's one choice covers both. When the docs tree check changes nothing there either, no branch is pushed and no merge request created; the docs home never gets two.

### SOLO-51 Wanted changes are written down first
All changes the PM wants after the build are saved in the feature folder before anything else happens. Further ones the PM names before the yes that starts the round join the same round.

### SOLO-52 Changes are checked before they are built
The AI checks the wanted changes against the spec, the module files, the docs tree and the constitution, and looks for contradictions, gaps and side effects on other behaviours. It reads the docs tree, the constitution and the product glossary on the feature's branch, so an entry just confirmed already applies; constitution entries that are not on the branch yet it reads in the feature folder.

### SOLO-53 Questions only where a change needs them
What the spec, the module files, the docs tree and the constitution already answer is not asked. A contradiction, a gap or a side effect becomes a module session on just those points, sorted into the four kinds of points; a large change gets a full session or a module of its own. The AI judges whether a change is large and says so; the PM can decide otherwise.
Added value: a small change stays quick, a big one gets the same quality as the feature itself.

### SOLO-54 One yes starts a round of changes
The AI says in a few lines what changes and which behaviours it touches. After the PM's yes nothing more is asked until the choices come again, apart from the four reasons that stop every build. Everything a round has to ask, also what generating the spec or the docs tree would bring up, is asked before this yes; when a question comes up afterwards all the same, other than a new finding of the test engineer, which stops nothing, the round stops, saves it like any stop of a build, and goes on after the answer. This is about the steps before the tasks; while tasks are built, only the four reasons stop the build. The questions and stops the single steps have otherwise fall away: the plan step does not ask whether it may add the tasks, whether the plan is right or which way to build, and the module session and the spec's generation do not wait for the PM to start the next step. The module sessions of a round follow each other before the yes; the yes starts the spec's generation and everything after it. The tests before the first task are not run again, because all tests passed at the end of the build, except in a repo that gets its first task in the round. Without the yes nothing is changed; the wanted changes stay written down, and the choices come again; when the PM then chooses push or keep, they no longer count as open and stay written down as not built.

### SOLO-55 Spec before code
A change of behaviour, also what a module session for the round settled, goes into the module files after the yes, and the spec is generated again, before the first task of the round is built; without a new AI review and without a separate approval of the spec or the plan. A change that touches no behaviour leaves the module files and the spec as they are. Before the yes, only the decisions the build made itself go into the module files; what a module session for the round settles is saved with the wanted changes in the feature folder until then.
Reason: all changes are written and checked against the spec first.

### SOLO-56 Only the new tasks are built
A round of changes adds its tasks to the feature's plan; finished tasks stay untouched. The build runs only the new tasks, in the same worktree, on the same branch and in the way of building already chosen. Like every build, it runs only in auto mode. The tests of the changed and affected behaviours are checked again. The new commits are reviewed once, with one fix pass, and then all tests run.

### SOLO-57 The choices come again after a round
A round ends with a short message on what it changed and what the build decided itself, and with the same choices as before.

### SOLO-58 A round that was cut off goes on
When the PM starts the build again after a round of changes was cut off, the round goes on where it stopped and does not ask again what was already answered.

### SOLO-59 A wish during the build waits
A change the PM names while the build is running is written down and taken up when the choices come.

### SOLO-60 A change that is a feature of its own
When a wanted change is really a feature of its own, the AI says so and suggests opening one; the PM decides. Once every branch of the build is merged, a wanted change is a new feature. The build does not look up whether a branch is merged and does not ask; it goes by what the PM has said.

### SOLO-61 No release before the merge
When the pipeline built the feature and one of its branches is not merged, apart from a branch of the global constitution and a branch that changes nothing, the release names it, records nothing and stops; on a kept branch it first adds the docs tree when that is missing. When an unmerged branch already holds the docs tree, the release asks whether to push if a branch has no open merge request or has commits that were not pushed. A kept branch the PM already merged by hand, where only the docs tree waits, is the exception. The release does not look up whether a branch is merged: it asks the PM once for all branches of the build, unless the PM has already said so, and takes the PM's word. When the branch of a merged repo holds commits that did not reach the base branch, the release names them and asks before it records anything: they still have to be merged, they are merged all the same, or the feature is released without them. A build that is not finished and not merged is no kept branch: the release names the build as the next step, writes nothing and stops. A build is finished when its state is "build done" or "merge request created" and no wanted change is open; a round that was cut off and a build whose last tests failed are not. A plan whose build never began is no build, and the release goes the way without a build. A wanted change that is still open when every branch is merged does not hold the release up: what of it was not built is taken out of the module files again, the spec is generated again, and the message names it as a possible new feature. A build that is not finished but that the PM merged by hand is released like a kept branch merged by hand; what was not built is marked so and does not reach the docs tree. After "build discarded" the feature counts as one the pipeline did not build, also while the old branch still exists. When the push or the merge request of a kept branch that is not merged fails, the release shows why and forces nothing; the PM merges by hand or starts the release again.
Reason: the PM can always tell whether a branch is merged.

### SOLO-62 The release removes the worktree
The release removes the worktree in every repo of the build, and in a docs home the build did not change, once its branch is merged, without the PM asking for it. The worktrees of a kept branch the PM already merged by hand are removed in the same run, once the docs tree is committed. Files in it that were never committed are shown first and kept, with the worktree, unless the PM says otherwise; the feature is closed all the same. When the PM says to delete them, they go together with the worktree. Files git ignores, for example an env file, count too and are shown by name, unless an install or a build makes them again.
Added value: nothing is left to remember.

### SOLO-63 The local feature branch stays
The release does not delete the local feature branch. The branch on GitHub can be deleted by GitHub itself on merging, which the PM sets there.

### SOLO-64 The build writes the feature constitution first
Before the first task the build writes the feature constitution and the rejected candidates from the feature folder into its worktree and commits them, except entries brought forward or meant for all products; a round of changes does the same with what came later, before its first task. A running build or round of changes keeps the entries it started with. When it has no worktree in the docs home, the docs tree check writes them. Entries for all products go onto a branch of the global constitution with the push.

### SOLO-65 The build follows the coding standards
The plan, the build and its review follow the coding standards of the product and the global constitution. The review of the whole change checks them in the same review, not in a second one, and a finding names the standard it goes against. Where no test can show a place, such as a name, the place itself is enough instead of a test that failed first. What a tool of the product already enforces, such as a linter, it does not check again. Without coding standards the review looks at general quality.
Follows: Keep it simple wherever possible

### SOLO-66 A task that can't follow an entry
When a task can't be done without going against a constitution entry, the build decides, saves the decision with its why, and the message at the end names it. Before the push, or before the branch is kept, the PM agrees, which records it as an exception, or wants a change; the build waits for this answer.
Follows: Lasting knowledge needs the PM's yes

### SOLO-67 Workflow entries and their moments
A workflow entry says what is done and at which moment: before the first task, before every commit, at the end of the build, before the push, or after the merge. "Before the merge request" is the moment before the push, and so is the moment before a branch is kept. An entry holds "once" when the PM says so. After the merge nothing is changed in a repo; when the PM wants such a change then, the AI suggests the moment before the push. When the PM names another moment, the AI suggests the nearest one with the entry.

### SOLO-68 Workflow entries are carried out by themselves
The step at the moment carries out the workflow entry without the PM naming it: the build for the first four moments, the release for the one after the merge; the fix of a failed run in GitHub does it for the moments before every commit and before the push. The entries for the moment before the push are also carried out when the PM chooses "keep" or no remote is there, before the build leaves the branch; the release carries out none of them. When a merge is still due at the end of the release, the entries for after the merge are named for the PM to do then. Several entries for one moment are carried out in the order they stand, the global ones first. What only the PM can do, such as loading a new plugin version, the step tells the PM at that moment, with the command where there is one. The message of the step names which entries were carried out.

### SOLO-69 A workflow entry that fails
When a workflow entry fails before the push, nothing is pushed, and the PM is told why; before "keep" the branch stays, and the message names the entry. After the merge the release names it and goes on.

### SOLO-70 Workflow entries in a round of changes
A round of changes carries out the workflow entries of its moments again; an entry with "once" is carried out once per feature, which the feature folder remembers. A fix of a failed run in GitHub carries out an entry with "once" only when it has a merge request of its own or belongs to no feature.

### SOLO-71 A workflow entry is no permission
A workflow entry is no yes to a push, a merge request or opening a link; the boundaries for the AI still count.

### SOLO-72 A failed test is investigated
When a test fails after its code was written, the build investigates the cause. A test is never made to pass by making it check nothing. When the investigation shows that the test is wrong, the build changes it without a question, except what a functional test expects, as "The build never changes what a test expects" says, and saves this as a decision with its why, which the message at the end holds like every other decision.

Retired: SOLO-42
