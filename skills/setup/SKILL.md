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
- `CLAUDE.md` and `AGENTS.md`: does either exist? Is there already an `## Agent skills` section?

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

**Question 3: Which protections do you want?**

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
- The protections the PM took and declined
- **Commands** you found in the code-writing repos, for example the one that runs the tests
- **Boundaries** for the AI: what it always does, what it asks first and what it never does. Say that opening a link is asked first, and reading a cloned external source is not
- What the steps need and what is therefore no choice, one line each:
  - The domain rules: how each step reads the product glossary, the docs tree and the rules
  - The block of instructions in `CLAUDE.md`: points the AI to all of this
  - `pipeline.yaml`: the one list of the repos and of your choices
- What is in the way, only when there is something. Name each, say what differs, and let the PM choose; without a choice the PM's own stays:
  - A file or `settings:<name>` that the check marks "changed by the PM", "removed by the PM" or "not from setup"
  - `sandbox`, when `pipeline.yaml` was there before this run: an earlier setup turned it on; suggest removing it, because it blocks writing to git and creating worktrees
  - An old `plugin-version` that goes

Add that the PM can change each point right there, and that "show me the files" shows the full text. On "show me the files", show the text of everything that will be written: `pipeline.yaml`, the block, and each file the check names.

When the PM does not agree, change the overview or stop; nothing is written.

**`pipeline.yaml`** follows [the template](./templates/pipeline.yaml):

- Entries that are there and you do not know stay as they are; bring those you know to the template's format. Leave out an old `plugin-version`, and what is empty
- Scripts write the sections `auto-mode:`, `protections:` and `setup:`: keep those that are there exactly as they are, and leave out the template's commented lines for them

**The block** has the form [its template](./templates/agent-skills-block.md) gives: fill it in, and change its wording only for the PM.

- **Commands:** read them from the usual places of each code-writing repo, for example `package.json`, a Makefile or the README. When you find none, leave the section out
- **Boundaries:** the PM can change them, and add those of this workspace only
- **An "Agent skills" section that is there already,** with or without a mark: compare it with the filled-in template line by line
  - Keep, without asking, what the section holds beyond the template: boundaries, commands and other lines the PM added, and what the PM added to a line of the template
  - A line that holds an earlier wording of the plugin word for word: take the wording of now without asking, with what the PM had added. `EARLIER_WORDINGS` in `<plugin>/skills/setup/scripts/update.mjs` lists them
  - Where any other line of the template is worded differently, or is missing: name it in the overview, and the PM chooses

### 4. Write

1. Write `pipeline.yaml`
2. Run `node <plugin>/skills/setup/scripts/workspace-files.mjs write . --protections <names>`; add `--replace <what> …` for each thing the PM chose to replace: a file, `settings:<name>`, or `sandbox` for the one of an earlier setup, named as in the check
3. Write the block, in the form its template gives and filled in as in the overview the PM agreed to, to a temporary file. Run `node <plugin>/skills/setup/scripts/workspace-files.mjs block . <that file>`; add `--replace` when the section was there already, because the overview holds what the PM keeps. It goes into `CLAUDE.md`, or into `AGENTS.md` when only that exists. The text around the block stays
4. Clone each repo that is missing: `git clone <url> repos/<name>`. When one cannot be cloned, name it with the cause and go on with the rest; it stays in `pipeline.yaml`
5. Run `node <plugin>/skills/setup/scripts/workspace-files.mjs checksums . --protections <names>`, also when the PM kept a version of their own. It saves the PM's choice and what the workspace needs to update itself

### 5. Offer the entries for auto mode

Follow [the choice about auto mode](./auto-mode.md). A no, or a PM who stops here, breaks nothing; go on with "Done".

### 6. Done

Tell the PM in a few lines what was written, that the protections apply from the next session on, and that the workspace updates itself from now on.

Then name one next step and stop:

- The docs home could not be cloned: solve that and run `/setup` again
- The docs home has code but no `docs/behaviour/`: `/onboard-docs`
- Else: the broad step, `/interview-me` or `/brainstorming`. Without a docs home, add that the later steps need a code-writing repo

Setup belongs to no feature, so it writes no progress line. Do not commit; the PM commits.

## A later run

Ask nothing about what `pipeline.yaml` already holds: the repos, the external sources, the protections, the choice about auto mode. What the PM changed or removed by hand stays, without a question.

1. Run `node <plugin>/skills/setup/scripts/workspace-files.mjs check .` and clone the repos of `pipeline.yaml` that are missing. When the check names `new: .claude/settings.local.json`, as on a second computer, run `node <plugin>/skills/setup/scripts/workspace-files.mjs write .`
2. **The PM said what to change,** with the command or as the answer below: go to "One change"
3. **Something is new:** ask only about it, as in step 2 of the process
   - A protection the check marks "not decided": show its line of the table and ask whether the PM wants it
   - A folder in `repos/` that `pipeline.yaml` does not list: ask for its role
   - The PM's answer is a change: go to "One change"
4. **The auto mode entries:** follow [the choice about auto mode](./auto-mode.md); it asks nothing when nothing changed
5. **Nothing was new:** show in a few lines what is set up. This step asks once whether the PM wants to change something; "no" ends the run

### One change

Show only this change and ask for one yes, then write it. Where the request can be read in two ways, ask one short question first.

| The PM says, for example | Do |
|---|---|
| "add a repo", "add a source" | Change `pipeline.yaml`, clone the repo, add its test command to the block |
| "turn off secrets", "turn on secrets" | `write` and `checksums`, each with `--protections` and all names the PM has then. Turning off a protection whose hook the check marks "changed by the PM": say before the yes that the PM's changes go too, and add `--replace <that file>`. Turning on a protection of which the check marks something "removed by the PM" or "changed by the PM": name it before the yes, and add `--replace <what the check names>` |
| "take the new domain rules" | `node <plugin>/skills/setup/scripts/workspace-files.mjs write . --replace <what the check names>` |
| "change a boundary", "change a command" | Change that line of the block in place |

After a changed code-writing repo go on with [the choice about auto mode](./auto-mode.md): its entries name these repos. Then say in one line what changed, and stop.

## Red Flags

- A question about something `pipeline.yaml` already answers
- A repo listed anywhere but in `pipeline.yaml`
- Writing the PM's user settings

## Verification

- [ ] The PM agreed to the overview, or to the one change, before anything was written
- [ ] `pipeline.yaml` marks one code-writing repo as docs home, or none and the PM was told
- [ ] The files of the script are "unchanged" when `check` runs again, apart from those the PM kept
- [ ] `pipeline.yaml` holds the PM's choice of the protections and the checksums, and the choice about auto mode when the PM made one
- [ ] One next step was named after a first run, and the turn ended

(Adapted from mattpocock `setup-matt-pocock-skills`; its hooks from mattpocock `git-guardrails-claude-code`.)
