# Workspace setup

Code: SETUP

### SETUP-1 Started by the PM
`setup` prepares a workspace for the pipeline. Only the PM starts it. Once per workspace is enough, until the PM wants to change something or the line at the start of a session says that something waits for a decision.

### SETUP-2 Few questions, each explained
On the first run `setup` looks at what is there, shows what it found, and asks in this order: which code repos belong to the product and with which role; which external sources there are; which protections the PM wants. Each question has a suggested answer and says in one line what the thing is for and why `setup` asks. "None" is a valid answer for the external sources, and more can be added later. After the yes to the overview, and once everything is written, comes the choice about auto mode, with its questions when the PM wants a scan. Everything else has a fixed default.

### SETUP-3 An overview before anything is written
Before anything is written, `setup` shows the PM a short overview in plain words and asks for one yes. The overview lists the repos with their roles, the external sources, the chosen protections, the commands found in the code repos and the boundaries for the AI. The PM can change each of these right there; "show me the files" shows the full text of everything that will be written. When a file or hook that `setup` did not write is in the way, the overview names it and the PM chooses which version stays; without a choice the PM's own stays. The same holds in a workspace whose `pipeline.yaml` holds no checksums, for each part that differs from the plugin's version, also for a sandbox as an earlier `setup` wrote it. Nothing is written before the PM agrees; when the PM does not agree, `setup` changes the overview or stops.
Reason: a PM who isn't technical can't judge hook code or settings.

### SETUP-4 Code repos have a role
Each code repo is read-only or code-writing.

### SETUP-5 External sources
An external source is an upstream repo or a link to documentation, with a name, a location and one line on what it is for. It is always read-only. Every step reads a cloned one in `repos/` without asking; a link is opened only after the PM agrees. The product's own code is not meant: a step before the plan still asks before it reads that.
Added value: a session no longer asks each time for a repo that already lies in the workspace.

### SETUP-6 All repos in one folder
Code repos and the repos of external sources lie together in `repos/`, told apart by their role, and stay out of the workspace's git. A link has no folder and is opened when needed.
Reason: the top level of the workspace stays small.

### SETUP-7 One docs home
One code repo is the docs home, never more than one; it holds the docs tree and the product glossary. The docs home is always code-writing. With one code-writing repo `setup` picks it without asking; with several it asks which, as part of the question about the code repos. With no code-writing repo yet, `setup` finishes without a docs home and says so. When the PM chooses a read-only repo, `setup` says that this does not work and why.
Reason: the release writes into the docs tree, and confirmed terms go into the product glossary.

### SETUP-8 Missing repos are cloned
After the PM agrees to the overview, and on every later run, `setup` clones the repos that are missing. A repo that cannot be cloned is named with the cause, and `setup` goes on with the rest. A folder in `repos/` without a git of its own is listed without a URL, stays as it is and is never cloned. A docs home that cannot be cloned stays the docs home. `setup` finds the repos that are already there and takes each URL from the repo's own git.

### SETUP-9 Repos and links are listed once
`pipeline.yaml` is the only place that lists the repos with their roles and the links; it also holds for each protection whether the PM took or declined it, the PM's choice about auto mode, and the checksums of what `setup` wrote. It does not hold the plugin's version. The instructions for the AI point to it.
Reason: two lists drift apart.
Follows: One source, never a second one kept by hand

### SETUP-10 One block of instructions for the AI
`setup` writes one block, "Agent skills", with the repos, the domain docs, the commands and the boundaries. It goes into `CLAUDE.md` if that exists, else into an existing `AGENTS.md`, which Claude Code reads when there is no `CLAUDE.md`; with neither, `setup` creates `CLAUDE.md` without asking. The text around the block stays as it is.

### SETUP-11 Commands come from the code repos
The commands in the block (for example the one that runs the tests) are looked for in the usual places of the code-writing repos and shown in the overview, where the PM can correct them; when none is found, the block has no commands.

### SETUP-12 Boundaries the PM can edit
The block holds default boundaries, which the PM edits in the overview and extends with those of this workspace. Always: work on a feature branch in a code repo, run the tests before every commit, use the glossary's terms. Ask first: every push, every merge request, and opening a link; one yes of the PM after a build covers its push and its merge request. Never: change a repo in `repos/` that is read-only or an external source.
Added value: without the ban on commits and pushes the boundaries are clearer.

### SETUP-13 What the AI may change
The AI may change the workspace's own files and every code-writing repo, not only the docs home. The roles are a boundary the AI is told about, not one a hook enforces. The docs tree and the product glossary still change only through their own steps.

### SETUP-14 The domain rules are copied into the workspace
`setup` copies the domain rules into the workspace, and the block points to the copy.
Reason: a pointer into the plugin breaks with every plugin version, because the plugin's path changes.
Exception: One source, never a second one kept by hand: the domain rules are copied, because a pointer into the plugin breaks with every plugin version

### SETUP-15 A pointer, not a loaded rule
The block only points to the domain rules; it does not load them at the start of a session.
Reason: a rule loaded once at the start of a session loses weight as the session grows anyway.

### SETUP-16 A later run asks only about what is new
A later run of `setup` asks nothing about what was decided before: the repos, the external sources, the protections and the choice about auto mode. Parts the PM changed by hand stay, without a question. It asks only about a protection the PM never decided on, with the same explanation as on the first run; a folder in `repos/` that `pipeline.yaml` does not list; and auto mode entries that are new or that the PM has not yet said are saved, but not after a no to auto mode. In a workspace whose `pipeline.yaml` holds no checksums it shows the overview, as "An overview before anything is written" says. When nothing is new, it shows in a few lines what is set up and asks once whether the PM wants to change something; "no" ends the run.
Follows: What the PM said once holds from then on

### SETUP-17 Nothing is created before it is needed
`setup` creates no feature folder and no docs tree; the step that first needs one creates it.

### SETUP-18 An old format is brought up to date
When the format of `pipeline.yaml` changes, the workspace brings it to the new one itself, without the PM. Entries it does not know stay as they are. The plugin's version from an earlier `setup` is removed. A workspace without checksums is not migrated this way; there `setup` does it in the overview, and it does not migrate a workspace from before `pipeline.yaml`.
Reason: only one workspace is on the old format.

### SETUP-19 Folder boundary
The AI stays inside the workspace, the temp folder of the operating system, the folders the PM added, Claude Code's own settings files and plan files, and the AI's memory notes for this workspace; the file tools are refused reading, writing, editing and searching elsewhere. It may also read, but not change, the files Claude Code itself needs, such as those of the installed plugins. What counts is where a path really leads. A folder the PM added for one session counts too; when the hook cannot know about it, the hook refuses, and a refusal tells the PM how to add a folder permanently.

### SETUP-20 The folder boundary is set twice
For the PM who takes the protection "files outside the workspace", the folder boundary is set for the file tools in Claude Code's settings and again as a hook.
Reason: the hook is a failsafe, because settings can be ignored in certain modes.

### SETUP-21 Shell commands are not judged by their text
The folder boundary hook never interprets the text of a shell command; shell commands are not covered by the folder boundary, which is accepted.
Reason: an earlier hook interpreted the text and blocked too much by mistake.
Follows: A guard blocks only what is certain

### SETUP-22 Git guardrails
A hook blocks force push, deleting a branch on the remote, `git push --prune`, `git push --mirror`, hard reset, forced clean, forced branch delete, and discarding all changes through checkout or restore, also when the command is aimed at another folder or stands behind other commands. A normal push passes; only the boundary "Ask first" holds it back. A command that loses nothing or is only a trial run passes. Text that only mentions such a command passes, and so does a command of which it is unclear whether it really runs one; commits are not blocked.
Reason: the code repos lie in `repos/`, so commands aimed at another folder are common; a force push can overwrite work on GitHub that cannot be brought back, and no step needs it.

### SETUP-23 Secrets guard
A hook blocks access to an env file (`.env`, `.env.<suffix>` or `<name>.env`): reading, writing, changing, copying, moving or deleting it, by a file tool or by a command that names it as its file. Text that only mentions an env file passes, also inside a command, and so do unclear cases, `.envrc`, and templates that end in `.example`, `.sample` or `.template`.
Reason: the earlier guard also blocked text that only mentions an env file.
Follows: A guard blocks only what is certain

### SETUP-24 Hooks belong to the PM
The hooks lie in the workspace as plain files the PM can change. A hook that `setup` did not write, or that the PM changed, is replaced or removed only when the PM chooses so.

### SETUP-25 A hook says what it did
A hook that refuses an action names the rule and the path or command, and says how the PM can go on; for the git guardrails and the secrets guard, the PM runs the command. A hook that cannot do its check names the reason and lets the action through. The PM can see both.
Reason: it is a guard against accidents, and a broken hook must not stop all work.
Follows: A guard blocks only what is certain

### SETUP-26 One tool for all hooks
All three hooks need only Node, which the plugin needs anyway.
Added value: one tool fewer to install.

### SETUP-27 Requirements checked first
`setup` checks that Node is there in the needed version before it writes anything; if not, it names the needed version and stops.

### SETUP-29 The next step after setup
`setup` ends by naming one next step and stops: `onboard-docs` when the docs home has code but no docs tree, else the broad step. Without a docs home, it adds that the later steps need a code-writing repo. When the docs home could not be cloned, the next step is to solve that and run `setup` again. It writes no line into a progress file, because it belongs to no feature.

### SETUP-30 Steps that need the code repo
In a workspace that is not set up, `onboard-docs`, `spec-driven-development`, `spec-generate`, `spec-ai-review`, the plan step, the build and `close-feature` tell the PM to run `setup` and stop; they do not guess a repo. They stop as well when there is no docs home or its folder is missing, and say what is missing: a code-writing repo, or the folder. When a repo named in the plan is missing or its role is not code-writing, the build says so and does not start.

### SETUP-31 The broad step and the idea backlog work without setup
`interview-me`, `idea-refine`, `brainstorming` and `ideas` work in a workspace that is not set up.

### SETUP-33 No extra permissions for the build
`setup` writes no list of allowed commands for the build.
Reason: no permission prompt appeared in the trial, which created a worktree, committed in it and ran the tests in auto mode.

### SETUP-34 Auto mode learns about pipeline workspaces
At its end, after everything else is written, `setup` offers entries for Claude Code's auto mode: what the hooks block, what no hook covers, and which repos belong to the product. The hooks stay unchanged. The entries instruct auto mode's own judgement and are not a firm guard. Saying no or stopping there breaks nothing. After the offer `setup` names the next step and stops.
Added value: auto mode's blocks no longer look arbitrary, and the hooks are not the only guard.

### SETUP-35 An informed choice about auto mode
`setup` says what the auto mode entries do and what can happen without them, that they go into the PM's user settings, which every project on the machine reads, that the guards in them are worded for pipeline workspaces only, and that they are the same whatever protections the PM takes. The PM chooses between no entries, only the pipeline's, or a scan by Claude Code too; `setup` suggests only the pipeline's. For the scan `setup` asks in words how the PM uses Claude Code, from which projects the entries are drafted and what else is scanned, each with a suggested answer. It says that limiting the scan to one project limits only what is scanned, not where the entries apply. Nothing from the scan is saved in the workspace.
Reason: the PM decides whether to do this or not.

### SETUP-36 The PM saves the auto mode entries
`setup` never changes the PM's user settings itself. It gives finished lines of Claude Code's own command to paste: two with the scan, one without; in a terminal it only says which command opens the dialog for the scan. When the command is refused or not available, `setup` shows the entries and says how to add them in Claude Code's permission settings. In a terminal, where the command opens its own dialog, `setup` pauses for a scan: the PM goes through the dialog and says done, and then `setup` shows the pipeline's entries for the permission settings; without a scan it shows them right away.

### SETUP-37 The whole text is shown before it is saved
The PM sees every auto mode entry before saving and can have it reworded; what is saved is exactly what was shown. The text brings everything it needs, including Claude Code's own lines that would otherwise be lost, so the PM edits nothing by hand. Where the PM adds the entries in the permission settings, the PM copies them as shown.

### SETUP-38 Entries that fit every project
Entries of the scan that fit only one project are reworded or left out. The main use of Claude Code reads "a product manager who plans and builds software with Claude Code: ideas, specs, documentation and code, in several repos", until the PM words it otherwise.

### SETUP-39 Code-writing repos are named as trusted
The auto mode entries name each code-writing repo as trusted, with whether it is public or private; external sources are not named.
Added value: auto mode trusts only the repo a session starts in, and a build pushes to another one.

### SETUP-40 The choice about auto mode is remembered
`pipeline.yaml` holds the PM's choice. After a no, `setup` does not ask again, and one line says how to change it. A yes counts only once the PM says that the entries are saved; until then the next run offers them again. After a yes, `setup` asks nothing when nothing changed; when the pipeline's entries or the code repos changed, it offers only the new entries and names the outdated ones for the PM to delete. An entry the PM declines counts as answered: it is offered again only when it changes, and an outdated one is named once. In a second workspace `setup` asks again and says that the general entries may already be there.

### SETUP-41 Backstop in the workspace's settings
With the protection "git history", `setup` writes rules into the workspace's settings that refuse a force push and a hard reset; with "secrets", rules that refuse access to `.env` and `.env.local`; whatever the PM answers about auto mode. They cover the two env files at the top of the workspace, not those in the code repos, and fewer commands than the hooks.
Added value: they work when the hooks are off.

### SETUP-42 The workspace updates itself
At the start of every new or resumed session the workspace is brought up to date with the installed plugin, without the PM starting anything and without an AI; not after a compaction or `/clear`. Updated is everything `setup` writes into the workspace and the PM has not changed: the hooks, the workspace's settings, the domain rules, the block of instructions for the AI and the format of `pipeline.yaml`. `setup` does the same before it looks at the workspace, and shows the line. A part the plugin no longer has is removed in the same way. Of the protections only those the PM took are updated; a declined one is neither installed nor named.
Reason: the PM does not want to run `setup` by hand for a migration.
Follows: What is done again and again is a script

### SETUP-43 No line without a reason
When nothing that `setup` writes has changed and nothing waits for the PM, the update changes nothing and says nothing. A new plugin version alone, a part the PM changed, a declined protection, and changed auto mode entries after a no bring no line.

### SETUP-44 The update stays inside the workspace
The update never touches the PM's user settings, the code repos, the docs tree or the feature folders. It commits nothing; the PM commits the changed files like every change in the workspace. It stays silent and changes nothing in a folder that is not a pipeline workspace. It comes with the plugin, not through `setup`. What holds for the hooks of the workspace, that they belong to the PM and say what they did, does not hold for it. Without Node it cannot run, and Claude Code may show an error line at the start of a session; the README says so.

### SETUP-45 Setup saves what it wrote
As soon as everything is written, and before it offers the auto mode entries, `setup` saves checksums of the parts it writes in `pipeline.yaml`, also when the PM kept a version of their own; the update saves them again for what it updated. The checksum of the auto mode entries is saved once the PM says that they are saved. When `pipeline.yaml` names neither repos nor a plugin version, nothing is updated and no line comes, because the file can belong to another tool.

### SETUP-46 Three protections to choose from
The PM chooses which protections the workspace gets. Each is named by what it protects, not by how it works, and brings everything that belongs to it: "files outside the workspace" the folder boundary hook and the setting that blocks reading outside; "git history" the git guardrails hook and the rules in the workspace's settings against force push and hard reset; "secrets" the secrets guard hook and the rules in the workspace's settings for `.env` and `.env.local`.

### SETUP-47 Recommended set or one by one
For the protections the PM first chooses between the recommended set, which is all three, and choosing one by one. One by one is a list with checkboxes in which any number can be ticked, also none.

### SETUP-48 Each protection is explained before the choice
Before the PM chooses, `setup` says about each protection in one line each what it does and what can happen without it, in words for a PM who isn't technical. The line about files outside the workspace also says that commands the AI runs in the shell are not covered.

### SETUP-49 A declined protection leaves nothing behind
Of a protection the PM declines, neither the hook nor its rules in the workspace's settings are written. The folder boundary, the git guardrails and the secrets guard hold only where the PM took the protection; no step of the pipeline needs one of them to do its work.

### SETUP-50 What the steps need is no choice
The domain rules, the block of instructions for the AI and `pipeline.yaml` are always written. The overview explains each in one line.

### SETUP-51 A workspace from before the choices
In a workspace set up before the PM could choose, a protection counts as taken when its hook is there and in use, else as declined; the PM is not asked.

### SETUP-52 Changing a choice later
The PM can say what to change, for example "add a repo" or "turn off secrets", also together with the command. `setup` shows only this change and asks for one yes. Turning on a protection writes its hook and its rules; turning one off removes both, and when the PM changed that hook, `setup` says so before the yes. In the same way the PM can take the plugin's version of a part the PM changed, for example "take the new domain rules".

### SETUP-53 No sandbox
`setup` does not turn on Claude Code's sandbox, does not check the tools it needs, and does not offer it. A sandbox the PM turned on stays as it is.
Reason: the sandbox constantly blocks writing to git and creating worktrees.

### SETUP-54 What the PM changed stays
A part the PM changed or removed by hand stays as it is when the workspace updates itself, without a question and without a line, also when the plugin has a newer version. One part is: each hook; the settings of each protection; the sandbox settings; the domain rules; each piece of the plugin's wording in the block of instructions for the AI. In the block only wording that comes word for word from the plugin is replaced, also inside a line to which the PM added something; what is new in the plugin's block comes in next to the plugin's wording it belongs to, and isn't added where the PM changed or removed that wording. What the PM wrote, changed or added stays, no matter whether by hand or in the overview of `setup`, and the commands are never changed. What the PM kept in place of the plugin's version when `setup` asked stays as well. In `pipeline.yaml` only the format is updated; the PM's entries, and those it does not know, stay.
Reason: the PM doesn't want to be asked whether to keep manual changes.
Follows: What the PM said once holds from then on

### SETUP-55 One line says what was updated
One line holds everything there is to say at the start of a session: what was updated, what waits for the PM, and what failed. It says in words what was updated, for example "Workspace updated: domain rules, secrets guard", once, in the session in which the update ran.

### SETUP-56 What waits for the PM's decision
A protection the PM never decided on is not installed. The line at the start of a session names it and says to run `setup`; it does the same for new or changed auto mode entries when the PM chose to have them. This comes at the start of every session until the PM has decided. A no counts as a decision.

### SETUP-57 When the workspace can't update itself
In a workspace whose `pipeline.yaml` holds no checksums nothing is changed, because the PM's own changes can't be told apart; the line says to run `setup` once. A part that can't be updated stays as it was, the others are updated, and the line names it with the cause. A failed update never holds up the session.

### SETUP-58 The sandbox of an earlier setup is removed
The first update of a workspace set up with an earlier version removes the sandbox settings where they are exactly what `setup` wrote; other sandbox settings stay, and so does a sandbox the PM turns on later. Such a workspace is updated part by part like every other: what the PM changed or kept is recognised in each file itself, not by the older checksums, and where it can't be told, the part stays as it is.
Reason: the sandbox constantly blocks writing to git and creating worktrees.

Retired: SETUP-28, SETUP-32
