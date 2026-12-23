# Solo build

Code: SOLO

### SOLO-1 Planning is a step of its own
The PM starts the plan step after approving the spec. A PM who hands the spec to a dev team does not start it. Starting it counts as the PM's approval of the spec; open questions still in the spec are asked like gaps, before the plan is approved. Without a generated spec, the plan step says so, names the step that is due and stops.

### SOLO-2 One plan in the feature folder
The plan is one file in the feature folder, next to the spec, and names the spec it was written from.

### SOLO-3 What the plan holds
The plan holds the goal, the approach, the spec it was written from, what applies to every task, the unmentioned cases most likely to bite a user, and the tasks, each with its files, its tests and its steps. Every behaviour the spec adds, modifies or removes is covered by at least one task.

### SOLO-4 Technical edge cases are settled in the plan
The plan settles technical edge cases, such as moving old data or two things happening at once; the spec leaves them out.

### SOLO-5 Gaps in the spec are asked before the plan is approved
A gap or contradiction in the spec that the plan step finds becomes a question to the PM before the PM is asked to approve the plan. The answer goes into the module file, the AI generates the spec again at once, and the plan step goes on, without a new AI review and without a new approval of the spec.

### SOLO-6 Several code-writing repos
A plan can hold changes in more than one code-writing repo and says for each task which repo it changes. The build then creates a worktree in each, with the same branch name; the first and the last test run and the commits happen in every one, and the review of the whole change covers all of them. The PM's choice at the end holds for all; each gets its own merge or its own merge request.

### SOLO-7 The AI checks its own plan
The AI checks the plan it wrote before showing it; no separate reviewer reads it.

### SOLO-8 One question at the end of the plan step
The plan step ends with one message that links the plan and asks whether it captures what the PM wants and which of the two ways to build: a new AI per task, or one AI for everything. It names both ways and recommends one, with a reason taken from the plan. When the PM has already named the way, it asks only about the plan. When the PM asks for changes, the plan is changed and the PM is asked again. When the PM approves the plan without naming a way, the recommended way counts as chosen, and the build says so; an unclear answer is asked again. The chosen way is saved in the feature folder.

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
Before the first task the build installs what the repo needs and runs all tests once. When they pass, it says that it is ready. When they fail, it shows the failures and asks the PM whether to go on or to look into them first; it adds no named causes and no commands to copy. "Look into them first" means that the AI looks for the cause with the PM and then asks again. When the PM goes on, the known failures are saved as a decision; they hold up no task, count again at the last test run, and are not asked about a second time. A failed installation is shown and asked about in the same way; in a repo without tests the build says so and goes on. While its question is open, the build waits and starts no task.
Reason: the step already tells the PM something, and when it fails the PM can ask what went wrong.
Follows: Taken over as it is, unless a deviation adds value

### SOLO-18 Runs without the PM
The build does all tasks of the plan one after the other and does not ask the PM between them.

### SOLO-19 Test-first
For every task the test is written first, seen to fail, and then made to pass. Where a test makes no sense, for example for a settings file, the build decides that itself and saves the decision.

### SOLO-20 The build decides open points itself
What is unclear, contradictory or wrong in the plan is decided by the build, with the spec as the authority; it saves the decision and goes on. This also holds for a decision a user would notice. Between answers that are equally good, it takes the one that is easiest to reverse.
Exception: The PM is asked only what only the PM can answer: the build also decides what only the PM could answer, because the PM can be away for the whole build

### SOLO-21 The spec stays unchanged during the build
The build changes neither the spec nor the module files while it runs, up to the end of the last review.

### SOLO-22 Four reasons to stop
Only four things stop a running build: a destructive action that cannot be undone, such as deleting data that nothing can restore; a security-sensitive action, such as changing access rights or handling secrets; an effect outside the worktree, and a plan so broken that every way forward is a guess. The build does not carry out the action and asks the PM. An effect outside the worktree is something that others see or that one asks about first, such as a merge, a push or a publication; saving in the feature folder, commits on the feature branch and installing what the repo needs do not count. The questions before the first task are not among the four.

### SOLO-23 A stop is saved
When the build stops, the reason and the question to the PM are saved in the feature folder, not only shown in the chat. After the PM's answer the build goes on. After a stop the PM can also start the build again, in this or a new session; it then shows the saved question. When the PM says no to the action, the build goes on without it and saves this as a decision.

### SOLO-24 A new AI per task
In this way of building, each task gets a new builder and then a new reviewer, who checks it against the spec's demands and for code quality. Serious findings are fixed and checked again, at most five rounds per task, each one fix and one new review of it; what is still open then is decided by the build and saved with its why, and the build goes on. Minor findings are not fixed at the task; they are saved as deferred points.

### SOLO-25 One AI for everything
In this way of building, one AI builds all tasks, and nobody else checks a task before the review of the whole change.

### SOLO-26 One review of the whole change
In both ways of building, one new reviewer on the most capable AI model checks the whole change at the end. The three reviewers of the AI review are not used. When the session cannot start another AI, the AI that built everything does this review itself, and the message at the end says so.

### SOLO-27 One fix pass after the last review
After the review of the whole change there is one fix pass, never a second one. With a new AI per task, the reviewer also says which deferred points must be fixed after all, the pass covers all findings, and the fixes alone are reviewed once more. With one AI for everything, the pass covers the serious findings, each proven by a test that failed before the fix, then all tests run, there is no second review, and minor findings become deferred points. What is still open afterwards is decided by the build and saved with its why. Fixes the PM asks for afterwards are not part of this pass. A task finished after this review gets a review of the new commits, again with one fix pass.

### SOLO-28 The cheapest AI model that can do the task
With a new AI per task, each task is built with the cheapest AI model that can do it. With one AI for everything, the tasks are built with the AI model of the session.

### SOLO-29 After an interruption the PM starts the build again
A build that was cut off does not restart by itself; the PM starts it again with the feature ID. It goes on in the same worktree and in the saved way of building, also when the PM starts the other one, without a new approval of the plan: first with the task that was begun, then with the tasks never begun, then with the skipped ones. A task is finished when its tests pass and, with a new AI per task, its review is done; a skipped task is not finished and is tried again. A worktree that is gone is restored from its branch; when the branch is gone too, the build says so and asks whether to throw the build away.

### SOLO-30 Message at the end of the build
The build ends with a message that holds all its decisions in the order they were made, each with what it costs if it is wrong, all deferred points, and the name of the branch. It also names the tasks that were skipped and the behaviours of the spec that are missing because of them or because of an action the PM refused.

### SOLO-31 All tests run once more at the end
Before the PM is asked how to go on, all tests run once more. When they fail, the message at the end holds the failures, the PM is not asked how to go on, and nothing is merged or pushed. The PM says what to do; the failures are fixed in the worktree and all tests run again, until they pass. This also holds for failures the PM accepted before the first task and for those of a skipped task. When a test cannot be made to pass, the message names the ways that are left: solve the cause, merge by hand, or throw the build away.

### SOLO-32 Three choices at the end
After the message the PM chooses one of three ways: merge locally, push and create a merge request, or keep the branch as it is. Choosing the merge request is the PM's yes to both the push and the merge request, and the AI does both without a second question. When the AI can only give the PM a link to create the merge request, it counts as created once the PM says so. Before the PM has chosen, nothing is pushed.
Reason: there is no benefit in deviating from the menu of the upstream.
Follows: Taken over as it is, unless a deviation adds value

### SOLO-33 Decisions a user would notice reach the docs tree
When the PM chooses to merge or to create a merge request, the AI first writes those decisions of the build that a user would notice into the right module file, marked as the AI's call and without a reason of the AI, and the spec is generated again. A behaviour that was not built, because its task was skipped or the PM refused an action, is marked so in the module file and leaves the spec; it comes back when it is built after all, because the marks are brought in line with what is built before each merge or merge request. This new version needs no new AI review, no new approval and no new plan. Technical decisions stay only in the feature folder. When there is no such decision and every behaviour was built, or the PM keeps the branch as it is, the module files and the spec do not change. A decision a user would notice changes what a person using the product sees, can do or is refused. When no module fits, it goes into a new module. The PM can veto such a decision before choosing, or later as feedback; the PM's decision then replaces the AI's call. Before the choice, the AI changes the code in the worktree, test-first, and the choices come again; after the merge request, it is feedback like any other. When generating the spec brings up an open question or a problem that cannot be fixed without the PM, the merge or push waits for the answer.

### SOLO-34 Deferred points in the merge request
The description of the merge request also holds the deferred points.

### SOLO-35 Changes after the merge request
The worktree stays after the merge request is created, and the AI changes feedback there, test-first, with commits on the feature branch; there is no step of its own for changes. A change of behaviour goes into a module file, and the AI generates the spec again at once, without a new AI review and without a new approval. Each further push is asked first. After the PM merged, the worktree stays until the PM asks to remove it; the feature branch then goes too, and when git refuses, the PM gets the command.
Reason: it is only a merge request, not merged yet, so changes can still be made in the same worktree.
Follows: Taken over as it is, unless a deviation adds value

### SOLO-36 Thrown away only on request
The work of a build is thrown away only when the PM asks for it in the conversation. The AI lists the branch, its commits and the worktree, and removes the work only after the PM typed "discard". The AI then removes the worktree and gives the PM the command that deletes the branch, because the git guardrails block it for the AI. A branch already pushed and its merge request stay, and so does a merge into the branch the build started from; the AI says so and gives the command for undoing the merge. The AI's calls of this build and the marks for what was not built leave the module files, and the spec is generated again when there were any; the next build starts from zero, with all tasks open, the way to build asked again and an empty list of decisions; the old list is kept apart. When the old branch still exists, the next build takes a new branch name.

### SOLO-37 No version step
The pipeline does not raise a product's version; a workspace that needs this has it as a boundary in its instructions for the AI.
Reason: it would be in many places, only to raise the version once at the very end.

### SOLO-38 The PM merges the merge request
The PM merges the merge request and then starts the release.

### SOLO-39 A plan is not overwritten silently
When the feature already has a plan, the plan step says so, and asks before it changes the plan. When the PM keeps the plan, the plan step checks it again, also for gaps in the spec, asks before this check changes it, and then asks its question at the end. When a build from it has begun, the plan step says so; the plan can then be changed only after that build was thrown away.

### SOLO-40 Serious and minor findings
In the reviews of the build, a finding is serious when it harms a user or the product, such as a bug, a security problem, lost data, a missing function or a missing test; it is minor when it concerns style, optimisation or wording. What counts is the effect on the person using the product, also where the spec says nothing.

### SOLO-41 A stuck task is skipped at last
A task that is stuck gets more context, a stronger AI model or smaller pieces, or the plan is corrected by a saved decision. When it still cannot be finished, for example because an access is missing, it is skipped together with the tasks that depend on it, and the rest is built. A skipped task leaves nothing half-built: its changes are undone before the build goes on, and the attempt stays readable in git.

### SOLO-42 Merge locally
The feature branch is merged in the repo's normal folder into the branch it started from, and all tests run on the result. When they pass, the worktree and the feature branch are removed; when they fail, both stay, the merge stays in the local repo, nothing is pushed, and the AI shows the cause and asks the PM how to go on. The fix is made in the worktree, and the branch is merged again without a new choice; until then the feature shows as "build done", and in a new session the PM gets the choices again. Undoing the merge is a command the PM runs; it never takes away commits of the PM. Files in the worktree that were never committed are not deleted without the PM's answer.

### SOLO-43 Keep the branch
Nothing is merged or pushed, and the worktree stays. The message says that the PM gets the choices again by starting the build again, and that decisions a user would notice reach the spec only through these choices.

### SOLO-44 A merge or push that fails
When a merge, a push or creating the merge request fails, or uncommitted changes in the repo's normal folder are in the way, the AI shows why and forces nothing. A merge that stops halfway is taken back, and the normal folder goes back to the branch the PM had checked out; when git refuses, the AI says so. With one repo, all three choices come again. With several repos, for each one that is not done the PM can only try the same choice again or leave it as it is.

### SOLO-45 Starting a finished build
Starting a build whose tasks are all finished or skipped tries the skipped ones again, then runs the last tests and shows the message and the choices again. When it is already merged or has a merge request, the build says so and names the next step; a cleanup or progress line still missing from a build that was cut off at its very end is made up for first.

### SOLO-46 What the build needs
The build needs bash and does not work without it. GitHub's command-line tool is optional.

### SOLO-47 A finished repo is not built further
When a build changes several repos and one is already merged or has a merge request, nothing more is built there. Its skipped tasks stay skipped, and so do the tasks that depend on them, also in other repos.
