---
name: setup
description: "Prepares a workspace for the Product Pipeline: its repos with their roles, the instructions for the AI, and three hooks. Run before the first feature; that is enough until the reminder says that it has to run again."
disable-model-invocation: true
---

# Setup

Prepare the workspace the pipeline's steps assume:

- **Repos and links:** which code repos belong to the product, what else may be read, and with which role
- **Instructions for the AI:** the "Agent skills" block in `CLAUDE.md`, with the commands and the boundaries
- **Guards:** the folder boundary, the git guardrails and the secrets guard

This is a prompt-driven skill, not a deterministic script. Explore, present what you found, confirm with the user, then write. Everything the PM reads follows [refer-by-name](../../references/refer-by-name.md).

Two questions; everything else has a default, except the choice about auto mode at the end. Feature folders and the docs tree are not created here, but by the step that first needs them. An old format of the workspace is not migrated.

`<plugin>` below is the folder of this plugin.

## Process

### 1. Explore

First run `node <plugin>/scripts/check-node.mjs`. If it names a problem, tell the PM the needed version and stop; if `node` is not there at all, tell the PM that Node 24.2 or later is needed and stop. Nothing has been written then.

Look at the current workspace to understand its starting state. Read whatever exists; don't assume:

- `pipeline.yaml` and `repos.txt`: which repos are named already?
- `repos/`: which folders are there? Take each URL from the repo's own git, with `git -C repos/<name> remote get-url origin`, only when `repos/<name>/.git` exists. A folder without a git of its own has no URL; never give it the one of the workspace around it
- `CLAUDE.md` and `AGENTS.md`: does either exist? Is there already an `## Agent skills` section?
- `node <plugin>/skills/setup/scripts/workspace-files.mjs check .`: which files would be new, updated, or are changed by the PM? It also names missing sandbox tools; it writes nothing

### 2. Present findings and ask

Summarise what's present and what's missing, in a few lines. Then ask the two questions, one at a time, each with your suggested answer first, so the PM can accept it in a word.

**Question 1: Which code repos belong to the product, and is each one code-writing or read-only?**

- Code-writing: the AI may change it. Read-only: the AI only reads it
- Exactly one code-writing repo is the docs home; the docs tree and the product glossary live there. With one code-writing repo, take it without asking. With several, ask which, in this same question
- The PM names a read-only repo as docs home: say that this does not work, because the release writes into the docs tree and confirmed terms go into the product glossary
- No code-writing repo yet: go on without a docs home, and say so

**Question 2: Which external sources are there?** "None" is a valid answer, and more can be added later.

- An external source is an upstream repo or a link to documentation, always read-only
- Each needs a name, its location and one line on what it is for

### 3. Show the draft

Show the PM a draft of:

- `pipeline.yaml`, from [the template](./templates/pipeline.yaml). Entries that are there and you do not know stay as they are; bring those you know to the template's format. Leave out an old `plugin-version`, and what is empty. Scripts write the sections `auto-mode:` and `setup:`: keep those that are there exactly as they are, and leave out the template's commented lines for them
- The block, in the form [its template](./templates/agent-skills-block.md) gives: fill it in, and change its wording only for the PM
  - **Commands:** read them from the usual places of each code-writing repo, for example `package.json`, a Makefile or the README. When you find none, leave the section out
  - **Boundaries:** the PM can change them, and add those of this workspace only
  - **An "Agent skills" section that is there already,** with or without a mark: compare it with the filled-in template line by line. The script does not report what the PM changed in an earlier draft
    - Keep in the draft, without asking, what the section holds beyond the template: boundaries, commands and other lines the PM added, and what the PM added to a line of the template
    - A line that holds one of these, word for word, comes from an older template: take the template's line without asking, with what the PM had added to it
      - "How to read them: `docs/agents/domain.md`."
      - "Ask first: every merge request; reading an external source"
      - "Ask first: every push; every merge request; reading an external source. One yes of the PM after a build covers its push and its merge request"
      - "Never: commit or push on your own; change a repo in `repos/` whose role is read-only or external-source"
    - Where any other line of the template is worded differently, or is missing: show both versions, and the PM chooses
- The files of the `check` above, with the repos to clone
- In words, what the PM would not see from the files' names:
  - The rules that the settings get: no force push, no hard reset, no access to `.env` and `.env.local` at the top of the workspace. They work without the hooks
  - The boundary on links: opening one is asked first, reading a cloned external source is not
  - An old `plugin-version` that goes
- For each file marked "changed by the PM" or "not from setup": both versions, or their difference. The PM chooses which one stays

Let them edit before writing. When the PM does not agree, change the draft or stop; nothing is written.

### 4. Write

1. Write `pipeline.yaml`
2. Run `node <plugin>/skills/setup/scripts/workspace-files.mjs write .`; add `--replace <file> …` for each file the PM chose to replace
3. Write the block, in the form its template gives and filled in as in the draft the PM agreed to, to a temporary file. Run `node <plugin>/skills/setup/scripts/workspace-files.mjs block . <that file>`; add `--replace` when the section was there already, because the agreed draft holds what the PM keeps. It goes into `CLAUDE.md`, or into `AGENTS.md` when only that exists; Claude Code reads `AGENTS.md` when there is no `CLAUDE.md`. The text around the block stays
4. Clone each repo that is missing: `git clone <url> repos/<name>`. When one cannot be cloned, name it with the cause and go on with the rest; it stays in `pipeline.yaml`
5. Run `node <plugin>/skills/setup/scripts/workspace-files.mjs checksums .`. Do it also when the PM kept a version of their own: it saves in `pipeline.yaml` the checksums of what `setup` writes, for the reminder

### 5. Offer the entries for auto mode

Follow [the choice about auto mode](./auto-mode.md). A no, or a PM who stops here, breaks nothing; go on with "Done".

### 6. Done

Tell the PM in a few lines what was written, and what is missing:

- **Sandbox tools:** name them. The reading block and the hooks work without them
- **A tool outside the workspace,** for example Node in the home folder: a sandboxed command cannot read it until the PM adds its folder with `/add-dir`, or permanently under `permissions.additionalDirectories` in `.claude/settings.local.json`
- The hooks and settings apply from the next session on

Then name one next step and stop:

- The docs home could not be cloned: solve that and run `/setup` again
- The docs home has code but no `docs/behaviour/`: `/onboard-docs`
- Else: the broad step, `/interview-me` or `/brainstorming`. Without a docs home, add that the later steps need a code-writing repo

Setup belongs to no feature, so it writes no progress line. Do not commit; the PM commits.

## Red Flags

- A repo listed anywhere but in `pipeline.yaml`
- Writing the PM's user settings

## Verification

- [ ] The PM agreed to the draft before anything was written
- [ ] `pipeline.yaml` marks one code-writing repo as docs home, or none and the PM was told
- [ ] The files of the script are "unchanged" when `check` runs again, apart from those the PM kept
- [ ] `pipeline.yaml` holds the checksums, and the choice about auto mode when the PM made one
- [ ] One next step was named, and the turn ended

(Adapted from mattpocock `setup-matt-pocock-skills`; its hooks from mattpocock `git-guardrails-claude-code`.)
