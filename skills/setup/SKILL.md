---
name: setup
description: "Prepares a workspace for the Product Pipeline: its repos with their roles, the instructions for the AI, and the protections the PM chooses. Run before the first feature; again only to change something or a line at the start of a session names it."
disable-model-invocation: true
argument-hint: "[what to change, for example \"turn off secrets\"]"
---

# Setup

Prepare the workspace the pipeline's steps assume:

- **Repos and links:** which code repos belong to the product, what else may be read, and with which role
- **Instructions for the AI:** the "Agent skills" block in `CLAUDE.md`, with the commands and the boundaries, and the domain rules
- **Protections:** what the PM wants guarded, each with a hook and rules in the settings
- **Test run in GitHub:** for each code-writing repo there, all tests before every merge, and a lock on the main branch
- **Constitution:** the connection to a global constitution, and the move of a workspace's old structure into the product's constitution

This is a prompt-driven skill, not a deterministic script. Explore, ask what is still open, confirm with the user, then write. Everything the PM reads follows [refer-by-name](../../references/refer-by-name.md) and is worded for someone who is not technical.

What was decided once stays decided. Between two runs the workspace updates itself at the start of a session. Feature folders and the docs tree are created by the step that first needs them. A workspace from before `pipeline.yaml` is not migrated.

`<plugin>` below is the folder of this plugin.

## Process

### 1. Explore

First run `node <plugin>/scripts/check-node.mjs`. If it names a problem, tell the PM the needed version and stop; if `node` is not there at all, tell the PM that Node 24.2 or later is needed and stop. Nothing has been written then.

Then run `node <plugin>/hooks/workspace-update.mjs --update .`: it brings a workspace of an earlier version up to date, as every session start does. Tell the PM the line it prints; what it leaves open comes up in the steps below.

Look at the current workspace to understand its starting state. Read whatever exists; don't assume:

- `pipeline.yaml` and `repos.txt`: which repos are named already? Which sections does `pipeline.yaml` have?
- `repos/`: which folders are there? Take each URL from the repo's own git, with `git -C repos/<name> remote get-url origin`, only when `repos/<name>/.git` exists. A folder without a git of its own has no URL; never give it the one of the workspace around it
- `folder:` lines in `pipeline.yaml`: a repo with one lies outside `repos/`. `node <plugin>/skills/setup/scripts/repos.mjs list .` prints the folder of each repo
- `CLAUDE.md` and `AGENTS.md`: does either exist? Is there already an `## Agent skills` section?

For each repo the PM has not decided on yet, look at what "The offer" in [the test run](./test-run.md) needs. On the first run do this once the repos are known, before the overview.

Then take the way that fits:

- `pipeline.yaml` has a `protections:` section: go to "A later run"
- It has none: go on with step 2. Skip a question that `pipeline.yaml` or an installed protection already answers

### 2. Ask

Summarise what you found in a few lines. Then ask the questions one at a time, each with your suggested answer first, so the PM can accept it in a word. Say with each in one line what the thing is for and why you ask.

**Question 1: Which code repos belong to the product, and is each one code-writing or read-only?**

- For the PM: the code repos hold your product; the pipeline reads them, and keeps the description of your product in one of them
- Code-writing: the AI may change it. Read-only: the AI only reads it
- Exactly one code-writing repo is the docs home; the docs tree and the product glossary live there. With one code-writing repo, take it without asking. With several, ask which, in this same question
- The PM names a read-only repo as docs home: say that this does not work, because the release writes into the docs tree and confirmed terms go into the product glossary
- No code-writing repo yet: go on without a docs home, and say so

**Question 2: Which external sources are there?**

- For the PM: other repos or documentation the AI may look things up in, so that you don't have to explain them. "None" is a valid answer, and more can be added later
- An external source is an upstream repo or a link to documentation, always read-only
- Each needs a name, its location and one line on what it is for

**Question 3: Is the product connected to a global constitution?**

- For the PM: a global constitution holds what is the same for all your products, such as principles, coding standards or a design system, so that you say it only once. It is a repo of its own; what a product says itself counts more
- "None" is a valid answer, and one can be connected at any time. It is your suggestion, unless the PM speaks of several products. Save it as `global-constitution: none`
- Yes: follow "Connect" in [the global constitution](./global-constitution.md)

**Question 4: Which protections do you want?**

Show each one with what it does and what can happen without it:

| Name for the script | For the PM | What it does | Without it |
|---|---|---|---|
| `files` | Files outside the workspace | The AI's file tools read and change only this workspace and the folders you add; commands the AI runs in the shell are not covered | The AI can read or change private files elsewhere on your computer |
| `git-history` | Git history | Commands that destroy work in a repo are blocked, such as overwriting what others have pushed | A wrong command can delete work that can't be brought back |
| `secrets` | Secrets | Files with passwords and keys (env files) are off limits for the AI | Passwords and keys can end up in the chat or in a commit |

Then ask: the recommended set, which is all three (your suggestion), or one by one? For one by one use `AskUserQuestion` with `multiSelect: true` and one option per protection, with its two texts as the description. None ticked is a valid answer; every step works with any choice.

### 3. Show the overview

Run `node <plugin>/skills/setup/scripts/workspace-files.mjs check . --protections <names with commas>`, or `--protections none`. It writes nothing and names the files that would be written, those the PM changed, and those setup did not write.

Show a short overview in plain words and ask for one yes:

- The repos with their roles and the docs home, which ones get cloned, and the external sources
- The global constitution, when one is connected; with an existing one, that what the product has is compared with it once, as "Connect" in [the global constitution](./global-constitution.md) says
- Each folder outside the workspace, with its repo: the yes lets the AI into exactly this folder, whatever protections the PM took. The check names them as `folder outside:`, but only those `pipeline.yaml` holds already; add the new ones yourself
- The protections the PM took and declined
- **The test run in GitHub,** for each repo that gets the offer: its two choices, and what the yes covers, as "The offer" in [the test run](./test-run.md) says
- **Commands** you found in the code-writing repos, for example the one that runs the tests; never in the global constitution
- **Boundaries** for the AI: what it always does, what it asks first and what it never does. Say that opening a link is asked first, and reading a cloned external source is not
- What the steps need and what is therefore no choice, one line each:
  - The domain rules: how each step reads the constitution with the product glossary, and the docs tree
  - The block of instructions in `CLAUDE.md`: points the AI to all of this
  - `pipeline.yaml`: the one list of the repos and of your choices
- What is in the way, only when there is something. Name each, say what differs, and let the PM choose; without a choice the PM's own stays:
  - A file or `settings:<name>` that the check marks "changed by the PM", "removed by the PM" or "not from setup"
  - `sandbox`, when `pipeline.yaml` was there before this run: an earlier setup turned it on; suggest removing it, because it blocks writing to git and creating worktrees
  - An old `plugin-version` that goes

Add that the PM can change each point right there, and that "show me the files" shows the full text. On "show me the files", show the text of everything that will be written: `pipeline.yaml`, the block, and each file the check names.

When the PM does not agree, change the overview or stop; before the yes nothing is written, pushed or set in GitHub.

**`pipeline.yaml`** follows [the template](./templates/pipeline.yaml):

- Entries that are there and you do not know stay as they are; bring those you know to the template's format. Leave out an old `plugin-version`, and what is empty
- Scripts write the sections `auto-mode:`, `protections:` and `setup:`: keep those that are there exactly as they are, and leave out the template's commented lines for them

**The block** has the form [its template](./templates/agent-skills-block.md) gives: fill it in, and change its wording only for the PM.

- **Commands:** read them from the usual places of each code-writing repo, for example `package.json`, a Makefile or the README. When you find none, leave the section out
- **`<folder of the docs home>`:** of the repo that `repos.mjs list` marks with `docsHome`. In the workspace: from the workspace's root, such as `repos/shop`. Outside: as its `folder:` line writes it, because `CLAUDE.md` is shared. Without a docs home write `none yet`
- **Boundaries:** the PM can change them, and add those of this workspace only
  - The PM wants to add a step with a moment, such as "raise the version before the push": that is an entry of the constitution's workflow. An entry needs a feature, so say that, and offer to note it as an idea
- **An "Agent skills" section that is there already,** with or without a mark: compare it with the filled-in template line by line
  - Keep, without asking, what the section holds beyond the template: boundaries, commands and other lines the PM added, and what the PM added to a line of the template
  - A line that holds an earlier wording of the plugin word for word: take the wording of now without asking, with what the PM had added. `EARLIER_WORDINGS` in `<plugin>/skills/setup/scripts/update.mjs` lists them
  - Where any other line of the template is worded differently, or is missing: name it in the overview, and the PM chooses

### 4. Write

1. Write `pipeline.yaml`
2. Run `node <plugin>/skills/setup/scripts/workspace-files.mjs write . --protections <names>`; add `--replace <what> …` for each thing the PM chose to replace: a file, `settings:<name>`, or `sandbox` for the one of an earlier setup, named as in the check. It refuses a folder outside: see "A repo in a folder outside"
3. Write the block, in the form its template gives and filled in as in the overview the PM agreed to, to a temporary file. Run `node <plugin>/skills/setup/scripts/workspace-files.mjs block . <that file>`; add `--replace` when the section was there already, because the overview holds what the PM keeps. It goes into `CLAUDE.md`, or into `AGENTS.md` when only that exists. The text around the block stays
4. Clone each repo that is missing: `git clone <url> <folder>`, with `repos/<name>` or its folder outside. A new global constitution is made now, as "Connect" in [the global constitution](./global-constitution.md) says. When one cannot be cloned, name it with the cause and go on with the rest; it stays in `pipeline.yaml`
5. Run `node <plugin>/skills/setup/scripts/workspace-files.mjs checksums . --protections <names>`, also when the PM kept a version of their own. It saves the PM's choice and what the workspace needs to update itself
6. For each repo that got the offer: "Bring it" in [the test run](./test-run.md), also after a no, which it saves

### 5. Offer the entries for auto mode

Follow [the choice about auto mode](./auto-mode.md). A no, or a PM who stops here, breaks nothing; go on with the next step.

### 6. Bring in the constitution

Run `node <plugin>/hooks/workspace-update.mjs --update .` again, and go by the line it prints:

1. It says that rules and glossary move into the constitution: follow [the migration](./migration.md)
2. A global constitution was connected in this run: follow "Move entries up" in [the global constitution](./global-constitution.md)

Neither: go on without a word about it.

### 7. Done

Tell the PM in a few lines what was written, that the protections apply from the next session on, and that the workspace updates itself from now on.

Then name one next step and stop:

- The docs home could not be cloned: solve that and run `/setup` again
- The docs home has code but no `docs/behaviour/`: `/onboard-docs`
- Else: the broad step, `/interview-me` or `/brainstorming`. Without a docs home, add that the later steps need a code-writing repo

Setup belongs to no feature, so it writes no progress line. It commits only on branches of its own: the migration, entries that move up, and the test run in GitHub. The changes in the workspace are the PM's to commit.

## A repo in a folder outside

A repo lies in `repos/`, unless the PM names another folder, as in "use the folder … for this repo". Several workspaces can use the same one. `folder:` in `pipeline.yaml` holds it; write it from `~` or relative to the workspace where that works, because the file is shared.

Look at the folder before you show the overview, or the one change:

- **It is not there, or it is empty:** clone the repo into it after the yes
- **It holds this repo:** use it as it is. Compare its `git -C <folder> remote get-url origin` with the URL; the same address in the SSH and the HTTPS form is the same repo
- **It holds another repo, or files without a repo:** say so, change nothing in it, and ask for another folder
- **It is or holds the workspace or the home folder:** `check` and `write` refuse it and write nothing. Tell the PM that this would open everything in it to the AI, and ask for the folder of the repo itself

**Open it,** after the yes: change `pipeline.yaml`, then run `node <plugin>/skills/setup/scripts/workspace-files.mjs write .`, which lets the AI into the folder, then clone the repo when it is not there. On the first run, step 4 does this.

What the PM can change later, each after the yes:

- **Another folder for a repo:**
  1. Change `folder:` and open the new one, as above
  2. The old folder lay outside: run `node <plugin>/skills/setup/scripts/workspace-files.mjs close . <old folder>`, because `write` only opens folders
  3. It is the docs home: change the folder in the block too
  4. Name the old folder for the PM to delete; leave it as it is
- **Taken out:** take the repo out of `pipeline.yaml` and its commands out of the block. It lay outside: run `node <plugin>/skills/setup/scripts/workspace-files.mjs close . <folder>`. The folder stays, and the PM hears that

## A later run

Ask nothing about what `pipeline.yaml` already holds: the repos, the external sources, the global constitution, also a "none", the protections, the choices about the test run in GitHub and the lock, the choice about auto mode. What the PM changed or removed by hand stays, without a question.

1. Run `node <plugin>/skills/setup/scripts/workspace-files.mjs check .` and clone the repos of `pipeline.yaml` that are missing. When the check names `new: .claude/settings.local.json` or `changed: .claude/settings.local.json`, as on a second computer, run `node <plugin>/skills/setup/scripts/workspace-files.mjs write .`
2. **The PM said what to change,** with the command or as the answer below: go to "One change"
3. **The line from "Explore" says that rules and glossary move into the constitution:** follow [the migration](./migration.md), then go on here, also when an earlier session began it. The line says to merge the branch of the move: tell the PM that this is all that is left of it
4. **Something is new:** ask only about it, as in step 2 of the process
   - A protection the check marks "not decided": show its line of the table and ask whether the PM wants it
   - `pipeline.yaml` has no `global-constitution:` line: ask question 3. A "none" needs no further yes: write the line
   - The line from "Explore" says that the test run in GitHub or the lock waits for your decision: show what "The offer" in [the test run](./test-run.md) says for these repos. After the yes, "Bring it" there
   - A folder in `repos/` that `pipeline.yaml` does not list: ask for its role
   - The PM's answer is a change: go to "One change"
5. **What was taken and is not there yet:** for each repo with the test run taken or its own, run `node <plugin>/scripts/test-run.ts look <workspace> <repo>`
   - The merge request that brings the test run is still open: tell its result, as "What the PM reads" in [the test run in GitHub](../../references/test-run.md) says
   - The lock is taken and it prints `lock: off`: run `node <plugin>/scripts/test-run.ts lock on <workspace> <repo>`, with the number of the merge request that brings the test run at the end while that one is open, and say what came out
   - Our test run is taken and it prints `our test run: no`: without tests say in one line that there is nothing to run yet. With tests and no open merge request that brings it, ask for one yes, then "Bring it"
6. **The auto mode entries:** follow [the choice about auto mode](./auto-mode.md); it asks nothing when nothing changed
7. **Nothing was new:** show in a few lines what is set up. This step asks once whether the PM wants to change something; "no" ends the run

### One change

Show only this change and ask for one yes, then write it. Where the request can be read in two ways, ask one short question first.

| The PM says, for example | Do |
|---|---|
| "add a repo", "add a source" | Change `pipeline.yaml`, clone the repo, add its test command to the block. The PM names a folder for it: "Open it" in "A repo in a folder outside" |
| "turn off secrets", "turn on secrets" | `write` and `checksums`, each with `--protections` and all names the PM has then. Turning off a protection whose hook the check marks "changed by the PM": say before the yes that the PM's changes go too, and add `--replace <that file>`. Turning on a protection of which the check marks something "removed by the PM" or "changed by the PM": name it before the yes, and add `--replace <what the check names>` |
| "take the new domain rules" | `node <plugin>/skills/setup/scripts/workspace-files.mjs write . --replace <what the check names>` |
| "change a boundary", "change a command" | Change that line of the block in place |
| "turn off the test run", "turn on the lock" | "Turn on or off" in [the test run](./test-run.md) |
| "use the folder … for this repo", "take this repo out" | "A repo in a folder outside" |
| "connect a global constitution", "end the connection" | "Connect" or "End the connection" in [the global constitution](./global-constitution.md) |
| "make these entries global" | "Move entries up" in [the global constitution](./global-constitution.md); its list and its yes take the place of this one |

After a change to a code-writing repo, to a folder outside or to the global constitution, go on with [the choice about auto mode](./auto-mode.md): its entries name them. Then say in one line what changed, and stop.

## Red Flags

- A question about something `pipeline.yaml` already answers
- A repo listed anywhere but in `pipeline.yaml`
- Writing the PM's user settings

## Verification

- [ ] The PM agreed to the overview, or to the one change, before anything was written, pushed or set in GitHub
- [ ] `pipeline.yaml` has a `global-constitution:` line, also for "none"
- [ ] `pipeline.yaml` marks one code-writing repo as docs home, or none and the PM was told
- [ ] The files of the script are "unchanged" when `check` runs again, apart from those the PM kept
- [ ] `pipeline.yaml` holds the PM's choice of the protections and the checksums, and the choices about the test run in GitHub, the lock and auto mode when the PM made them
- [ ] One next step was named after a first run, and the turn ended

(Adapted from mattpocock `setup-matt-pocock-skills`; its hooks from mattpocock `git-guardrails-claude-code`.)
