# Workspace setup

Code: SETUP

### SETUP-1 Started by the PM
`setup` prepares a workspace for the pipeline. Only the PM starts it; once per workspace is enough until the reminder says that it has to run again.

### SETUP-2 Two questions, the rest has defaults
`setup` looks at what is there, shows what it found, and asks two questions, each with a suggested answer: which code repos belong to the product and with which role, and which external sources there are. "None" is a valid answer for the external sources, and more can be added later. Everything else has a fixed default, except the choice about auto mode at the end, with its questions when the PM wants a scan.

### SETUP-3 A draft before anything is written
`setup` shows the PM a draft of everything it will write; the PM can change it, and nothing is written before the PM agrees. When the PM does not agree, `setup` changes the draft or stops.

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
After the PM agrees to the draft, `setup` clones the repos that are missing. A repo that cannot be cloned is named with the cause, and `setup` goes on with the rest. A folder in `repos/` without a git of its own is listed without a URL, stays as it is and is never cloned. A docs home that cannot be cloned stays the docs home. `setup` finds the repos that are already there and takes each URL from the repo's own git.

### SETUP-9 Repos and links are listed once
`pipeline.yaml` is the only place that lists the repos with their roles and the links; it also holds the PM's choice about auto mode and the checksums of what `setup` wrote. It does not hold the plugin's version. The instructions for the AI point to it.
Reason: two lists drift apart.
Follows: One source, never a second one kept by hand

### SETUP-10 One block of instructions for the AI
`setup` writes one block, "Agent skills", with the repos, the domain docs, the commands and the boundaries. It goes into `CLAUDE.md` if that exists, else into an existing `AGENTS.md`, which Claude Code reads when there is no `CLAUDE.md`; with neither, `setup` creates `CLAUDE.md` without asking. The text around the block stays as it is.

### SETUP-11 Commands come from the code repos
The commands in the block (for example the one that runs the tests) are looked for in the usual places of the code-writing repos and shown in the draft, where the PM can correct them; when none is found, the block has no commands.

### SETUP-12 Boundaries the PM can edit
The block holds default boundaries, which the PM edits in the draft and extends with those of this workspace. Always: work on a feature branch in a code repo, run the tests before every commit, use the glossary's terms. Ask first: every push, every merge request, and opening a link; one yes of the PM after a build covers its push and its merge request. Never: change a repo in `repos/` that is read-only or an external source.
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

### SETUP-16 Running it again is safe
Run again, `setup` updates what it wrote before and leaves the PM's own text alone. It replaces the hooks and boundaries it wrote that the PM has not changed; where the PM changed something, or a file `setup` did not write is in the way, the draft shows both versions and the PM chooses.

### SETUP-17 Nothing is created before it is needed
`setup` creates no feature folder and no docs tree; the step that first needs one creates it.

### SETUP-18 No migration of an old workspace
`setup` does not migrate an old workspace format; entries of `pipeline.yaml` it does not know stay as they are, and those it knows are brought to its format in the draft. The plugin's version from an earlier `setup` is removed, and the draft shows it.
Reason: only one workspace is on the old format.

### SETUP-19 Folder boundary
The AI stays inside the workspace, the temp folder of the operating system, the folders the PM added, Claude Code's own settings files and plan files, and the AI's memory notes for this workspace; the file tools are refused reading, writing, editing and searching elsewhere. It may also read, but not change, the files Claude Code itself needs, such as those of the installed plugins. What counts is where a path really leads. A folder the PM added for one session counts too; when the hook cannot know about it, the hook refuses, and a refusal tells the PM how to add a folder permanently.

### SETUP-20 The folder boundary is set twice
The folder boundary is set in Claude Code's settings, for file tools and for sandboxed shell commands, and again as a hook for the file tools.
Reason: the hook is a failsafe, because settings can be ignored in certain modes.

### SETUP-32 What a sandboxed command may read
A sandboxed shell command may read system folders and git's own settings, but no other folder that holds people's files, such as the home folder. When a tool needs such a folder, the PM adds it.

### SETUP-21 Shell commands are not judged by their text
The folder boundary hook never interprets the text of a shell command; a shell command that runs outside the sandbox is not covered, which is accepted; `setup` leaves it possible to run a refused command outside the sandbox.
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
The hooks lie in the workspace as plain files the PM can change; `setup` never replaces or removes a hook the PM already has. A hook that `setup` wrote and the PM changed is replaced only when the PM chooses so.

### SETUP-25 A hook says what it did
A hook that refuses an action names the rule and the path or command, and says how the PM can go on; for the git guardrails and the secrets guard, the PM runs the command. A hook that cannot do its check names the reason and lets the action through. The PM can see both.
Reason: it is a guard against accidents, and a broken hook must not stop all work.
Follows: A guard blocks only what is certain

### SETUP-26 One tool for all hooks
All three hooks need only Node, which the plugin needs anyway.
Added value: one tool fewer to install.

### SETUP-27 Requirements checked first
`setup` checks that Node is there in the needed version before it writes anything; if not, it names the needed version and stops.

### SETUP-28 A missing sandbox does not stop setup
When the tools the sandbox needs are missing, or the system has no sandbox, `setup` says so and goes on; the block for reading outside the workspace and the hooks still apply.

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
`setup` says that the entries go into the PM's user settings, which every project on the machine reads, and that the guards are worded for pipeline workspaces only. The PM chooses between no entries, only the pipeline's, or a scan by Claude Code too. For the scan `setup` asks in words how the PM uses Claude Code, from which projects the entries are drafted and what else is scanned, each with a suggested answer. It says that limiting the scan to one project limits only what is scanned, not where the entries apply. Nothing from the scan is saved in the workspace.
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
`setup` writes rules into the workspace's settings that refuse a force push, a hard reset and access to `.env` and `.env.local`, whatever the PM answers about auto mode. They stand in the draft like everything else. They cover the two env files at the top of the workspace, not those in the code repos, and fewer commands than the hooks.
Added value: they work when the hooks are off.

### SETUP-42 A reminder when setup has to run again
When what `setup` writes has changed since it last ran in this workspace, the PM sees one line at the start of every new or resumed session, until `setup` has run; not after a compaction or `/clear`. The line names the changed parts in words and says to run `setup`: the hooks, the settings, the domain rules, the block of instructions for the AI, the format of `pipeline.yaml`, and the auto mode entries when the PM chose to have them.
Reason: the PM does not want to run `setup` after every update, for example when only a skill was added.
Added value: the PM can judge how urgent it is.

### SETUP-43 What does not trigger the reminder
A new plugin version alone, a file the PM changed, and changed auto mode entries after a no do not trigger the reminder.

### SETUP-44 The reminder only informs
The reminder runs nothing, changes nothing and holds nothing up; it reads neither the docs tree nor the code. It stays silent in a folder that is not a pipeline workspace and when it cannot read what it needs. It comes with the plugin, not through `setup`. What holds for the hooks of the workspace, that they belong to the PM and say what they did, does not hold for the reminder. Without Node the reminder cannot run, and Claude Code may show an error line at the start of a session; the README says so.

### SETUP-45 Setup saves what it wrote
As soon as everything is written, and before it offers the auto mode entries, `setup` saves checksums of the parts it writes in `pipeline.yaml`, also when the PM kept a version of their own. The checksum of the auto mode entries is saved once the PM says that they are saved. A workspace set up before this has none and gets the reminder until `setup` has run once; when `pipeline.yaml` names neither repos nor a plugin version, no reminder comes, because the file can belong to another tool.
