---
name: setup-product-pipeline
description: "Configure this folder for the product pipeline: walk every profile setting one at a time with the user, set up its issue tracker (local, GitHub, GitLab, Jira or other), wiki (Confluence or other), the Atlassian MCP server when needed, code repos with a pull script, triage label vocabulary, and glossary layout (single, multi-context or one glossary per repo); then write the scripts the answers need and install missing dependencies. Run once before first use of the other pipeline skills; re-run to change any setting; `/setup-product-pipeline check` re-runs only the dependency, repo and access checks; `/setup-product-pipeline upgrade` applies pending migrations."
disable-model-invocation: true
argument-hint: "[setup | check | upgrade]"
---

# Setup Product Pipeline

Scaffold the per-repo configuration that the pipeline skills assume:

- **Profile**: `pipeline.yaml`, this team's instance of the pipeline (keys and defaults: `../pipeline-rules/PROFILE.md`)
- **Issue tracker**: where ideas arrive, where the spec issue and the implementation tickets live (local markdown by default)
- **Wiki**: where the spec page is copied to, when one is used
- **Triage labels**: the strings used for the idea states
- **Domain docs**: where `GLOSSARY.md`, `rules/` and `baseline/` live, and the consumer rules for reading them

This is a prompt-driven skill, not a deterministic script. Explore, walk every setting with the user one at a time, confirm the full draft, then write. Nothing is written before the user confirms.

## Process

**Mode first.** The argument names the mode: `check` → [`/setup-product-pipeline check`](#setup-product-pipeline-check) below; `upgrade` → [`/setup-product-pipeline upgrade`](#setup-product-pipeline-upgrade) below; anything else (or nothing) → the setup walk, steps 1–5. The three modes are offered beside each other: setup, check, upgrade.

### 1. Explore

Look at the current repo to understand its starting state. Read whatever exists; don't assume:

- `pipeline.yaml` at the repo root: does a profile exist? Then its values are the recommended answers of the walk.
- `git remote -v` and `.git/config`: is there a remote, and on which host?
- Atlassian: is an MCP server with `jira_*` or `confluence_*` tools available? Are `JIRA_URL` or `CONFLUENCE_URL` set in the environment (only whether they are set: `[ -n "$JIRA_URL" ]`; never print a value, never open an env file)?
- `AGENTS.md` and `CLAUDE.md` at the repo root: does either exist? Is there already an `## Agent skills` section in either?
- `GLOSSARY.md` and `GLOSSARY-MAP.md` at the repo root, `rules/`, `baseline/`
- `ideas/open/`, `ideas/closed/`, `features/`: is the pipeline already in use? Which ids do the feature folders carry?
- `docs/agents/`: does this skill's prior output already exist?
- `repos.txt`, `repos/`, `scripts/pull-repos.sh`: code repos listed or already cloned? They decide the recommendations of settings 3, 10, 17 and 21e.
- `scripts/install-deps.sh`, `DEPENDENCIES.md`, `scripts/start.sh`, `.env.example`: which already exist? When the pipeline is installed as a plugin, none of them is in this folder yet; step 4 writes the ones the answers need.
- Are the write-code skills installed (`implement`, `tdd`, ... available in this session)? This decides setting 21 and whether the `solo-builder` example profile is offered.
- `.mcp.json`: which MCP servers are configured? Is an `atlassian` entry there?
- `./scripts/install-deps.sh --check`: what is missing on this machine right now? (Skip while the script does not exist yet.)
- `.claude/settings.json` and `.claude/hooks/` of the workspace: are the git and secrets hooks present? Step 4 writes or refreshes them. `command -v jq` and `command -v python3`: both are checked here for the hook warning of step 4.
- Example profiles: [profiles/](profiles/) in this skill folder (`default`, `minimal`, `tracked-delivery`, and `solo-builder` only when the write-code skills are installed). Each states in its header for whom it is and which outside accounts it needs.
- [Bounded contexts](https://martinfowler.com/bliki/BoundedContext.html), in the DDD sense. Almost every repo has just one.

### 2. Walk every setting, one at a time

Summarise in a few lines what exploration found and what is missing. Then walk the settings below, in this order, **one setting per question**: no batching, no setting written silently. The user answers, then the next setting comes.

Every question has the same shape:

> **<n>/<total> · `<key>`**: <one line: what it controls>
> Options: <the values, one line each when they branch>
> Recommended: **<value>** (<where it comes from: current profile / example profile / detected / default>)

- The user accepts the recommendation in a word ("yes", "ok"), or names another value
- Recommended answer, first that exists: the existing `pipeline.yaml`'s value, else the chosen example profile's, else what exploration detected (a git remote, an Atlassian MCP server), else the default of `../pipeline-rules/PROFILE.md`
- `<total>` counts only the settings that apply; recount when an answer switches settings on or off, and say so
- A setting that does not apply is skipped without a question; the right column names when. Say in one line which ones were skipped and why when the walk ends
- When an answer needs something only a human can do (a token, a login, granting access): call the Skill tool with "wizard", continue when the access check passes
- The user may go back to any earlier setting at any time; settings depending on it are asked again

**0. Starting point.** Asked only when example profiles were found and no `pipeline.yaml` exists: "start from `<name>`, or from the defaults?" One line per example profile, from its header: for whom it is and which outside accounts it needs (a GitHub account and `gh`, a wiki, none); leave out `solo-builder` when the write-code skills are not installed. Its values become the recommendations of the walk; every setting is still asked. An example profile is a preset, not a complete file: the walk adds the settings it omits (`write-code.repo`, `user-docs`, `pipeline-version`). Example data is never recommended and never written: the `target-types`, `gates` and `wiki` entries of `tracked-delivery`, its `issue-tracker: other`, and the command strings of `solo-builder` are shown as examples; the question for each starts from the default or from what exploration detected.

| # | Setting | Asked | Notes |
|---|---|---|---|
| 1 | `feature-word` | always | what a unit of work is called in this team |
| 2 | `id-pattern` | always | how feature ids look; existing `features/` folders decide the recommendation |
| 3 | code repos | always | see **Code repos** below; none is a valid answer |
| 4 | `downstream` | always | ordered states after `finished`; none is fine. Explainer: up to `finished` the feature states are fixed (`specification, review, finished`; the idea states `idea, backlog, selected` are not feature states); what happens after is the team's (`../pipeline-rules/LIFECYCLE.md`) |
| 5 | `tracking-from` | always | from which state a resolved decision ticket is due in the changelog; options: the fixed states and the ones from 4 |
| 6 | `build-state` | only with downstream states | the downstream state in which the feature is built; options: the states from 4 |
| 7 | `truth-handover` | always | on entering this state the spec is frozen and the code becomes the source of truth; options: `finished` and the states from 4. Without downstream states: `finished`, shown and confirmed |
| 8 | `gates` | only with downstream states | "From which state on should a change meet a gate? Name the state and the question." One entry per state, no `any`; default none (`../pipeline-rules/PROFILE.md`, "Gates") |
| 9 | `deferred-outcome` | only when a gate exists | where a decision ticket goes that fails its gate |
| 10 | `target-types` | always | "can an idea be specific to something: a customer, a product part, a plan tier, an existing feature?" None is a valid answer. With two or more code repos from 3: recommend a type `repo`, `route: tagged-backlog`, `values` = the repo names, so decisions and ideas can be cut by repo |
| 10a | per target type: `route`, then `values` | per type named in 10 | `route`: `tagged-backlog` or `existing-feature`; `values`: a fixed list, or any |
| 12 | `issue-tracker` | always | see **Issue tracker** below |
| 13 | triage labels | only with a tracker other than `local` | see **Triage labels** below |
| 14 | `publish.spec-issue` | only with a tracker other than `local` | one issue per feature kept in step with the generated spec; recommended **on** |
| 15 | `publish.wiki` | always | see **Wiki** below |
| 16 | Atlassian access | only with Jira (12) or Confluence (15) | see **Atlassian access** below |
| 17 | glossary layout | always | see **Glossary layout** below |
| 18 | `baseline.use` | always | docs of what the product does today, every fact with its source; recommended **off** to start, `/baseline create` can come later |
| 19 | `baseline.kept-current-by` | only with `baseline.use: on` | `spec` (facts fold in at each truth handover) or `docs` (whoever 19b names keeps it current) |
| 19a | `docs.home`, and with `baseline.use: on` `baseline.home` | only with a code repo from 3 | "Where does permanent knowledge live: `docs/` in the code repo, or this workspace?" `code-repo` or `workspace`; recommended `code-repo` with `write-code` on, else `workspace`. `baseline.home` is written only when the PM picks a different place for the baseline. Nothing is moved (`../pipeline-rules/PROFILE.md`, "Docs") |
| 19b | `docs.kept-current-by` | always | "Who keeps permanent knowledge current: the builder (in the build step) or the PM?" `builder` or `pm`; recommended `builder` with `write-code` on, else `pm` |
| 20 | `user-docs.audiences`, one question per audience | always | for each audience in the recommended profile: keep / change / drop, showing `language`, `internal-notes`, `reasons` (`../user-docs/AUDIENCES.md`); then "add another audience?", repeated until no |
| 21 | `write-code` | always | `off` (recommended unless the team wants the pipeline to build) or `on`. Without the write-code plugin installed, recommend `off` and say how to install it; `on` is still possible, with a warning that `/implement`, `/tdd` and the other build skills are missing |
| 21b | `write-code.branch` | only with `write-code` on | `feature branch only`; shown and confirmed, no other value |
| 21d | `write-code.merge-request` | only with `write-code` on | `never` (recommended), `ask` or `allow`; step 4 writes it into the permissions |
| 21e | `write-code.repo` | only with `write-code` on | the code checkout to build in: one of the repos from 3 (`repos/<name>`, recommended) or an absolute path inside the workspace folder. A repo not in 3 yet is added to it. A path outside the workspace folder, or one escaping it with `..`, is refused and asked again: the pipeline builds only inside the folder it is opened on |
| 21f | `write-code.run.test` | only with `write-code` on | the team's test command, read from the build files in `write-code.repo` when it is cloned, and confirmed; `none` when the code repo has no automated tests (the build then runs without a test step; `../pipeline-rules/PROFILE.md`, "write-code") |
| 21g | `write-code.run.start` | only with `write-code` on | the team's start command, read the same way, and confirmed |
| 22 | `git.commits` | always | `by-hand` (recommended: no skill stages, commits or pushes) or `allowed` |

Dependencies, cloning and secrets are not settings: they follow from the answers and run in step 4, after the user confirmed the draft.

#### Code repos

> Explainer: The code repos the pipeline reads: to check a spec against what is built, to find cross-effects, to write the baseline, and, with `write-code` on, to build in. They are cloned into `repos/` (git-ignored); no skill writes there except the write-code skills inside `write-code.repo`.

- Recommendation: the repos already in `repos.txt`, else the checkouts found in `repos/`, else none
- One repo per question: its name under `repos/` (a slash groups, e.g. `backend/billing-service`), its clone URL, its branch when not the default. Then "another repo?", repeated until no
- One line per repo: what it is (e.g. "billing service, owns invoices and plans"); read its README when it is cloned already, and recommend the line from it
- Recorded in `repos.txt` ([template](./repos.txt)); `scripts/pull-repos.sh` ([template](./pull-repos.sh)) clones and updates them. Both written only when at least one repo is named

#### Issue tracker

> Explainer: The "issue tracker" is where ideas arrive from other people, where the spec issue is kept in step, and where implementation tickets live. All spec work (map, decision tickets, reasons, the spec itself) stays in files whatever you pick; decision tickets are never in the tracker. Pick the place where the people who file ideas and build the feature actually work.

Recommendation: local markdown; GitHub when a `git remote` points at GitHub; GitLab when one points at GitLab (`gitlab.com` or a self-hosted host); Jira when an Atlassian MCP server (`jira_*` tools) is available or `JIRA_URL` is set. Options:

- **Local markdown** (`local`): ideas are files in `ideas/open/` and `ideas/closed/`, implementation tickets are files in `features/<band>/<ID>/implementation-ticket/<band>/` (good for solo work or repos without a remote)
- **GitHub** (`github`): issues live in the repo's GitHub Issues (uses the `gh` CLI)
- **GitLab** (`gitlab`): issues live in the repo's GitLab Issues (uses the [`glab`](https://gitlab.com/gitlab-org/cli) CLI)
- **Jira** (`jira`): issues live in a Jira project (Atlassian Cloud, Server or Data Center), through an Atlassian MCP server or the REST API
- **Other** (`other`): any other tracker. Ask the user to describe the workflow: how an issue is created, read, commented, labelled, closed, linked as child and as blocker, and through which tool. The skill records it as prose; [issue-tracker-other-example.md](./issue-tracker-other-example.md) shows the shape

Follow-up questions, one at a time, only for the choice made:

- GitHub / GitLab: needs a reachable repo. No `git remote` points at that host → get the repo URL, wire it up (`git init` if needed, `git remote add origin <url>`). Done when `gh repo view` / `glab repo view` prints the project from inside this directory; if it can't, stop and tell the user what's missing
- Jira, each its own question: the site address; the project key; the issue type for ideas; the issue type of the spec issue (recommended `Epic`); the issue type of implementation tickets (recommended `Story`); required fields beyond summary and description, if any; the done states. Access: setting 16
- Other: the workflow, heading by heading of the example file

#### Triage labels

> Do you want to keep the default triage labels? (recommended: **yes**)

The defaults are the idea states of `../triage/IDEA-FORMAT.md`, each label string equal to its name. On **yes**, write them as-is. Only if the user says no, usually because their tracker already uses other names, collect the overrides, one state per question, so `triage` applies existing labels instead of creating duplicates.

#### Wiki

`publish.wiki`: one wiki page per feature kept in step with the generated spec. Options:

- **off** (recommended without a wiki in use)
- **Confluence**: recommended when an Atlassian MCP server (`confluence_*` tools) is available, `CONFLUENCE_URL` is set, or the tracker is Jira. Follow-up questions, one at a time: the site address; the space key; the parent page of all spec pages; where the changelog goes (recommended: a child page per feature). Access: setting 16
- **Other wiki**: ask for the workflow in prose, one heading of [publish.md](./publish.md) per question: where pages live, how one is created and its body replaced, how comments are read, where the changelog goes

Both Confluence and other write `publish.wiki: on`; which wiki it is lives in `docs/agents/publish.md`.

#### Atlassian access

How the skills reach Jira and Confluence. Each its own question:

1. **Through**: the Atlassian MCP server (recommended: the skills call `jira_*` / `confluence_*` tools) or the REST API with `curl`
2. **Deployment**: Cloud (recommended; account email + API token) or Server / Data Center (personal access token)
3. MCP only: the server is added to `.mcp.json` from [mcp-atlassian.json](./mcp-atlassian.json), merged next to any servers already there. Server / Data Center: replace the username and token pairs with `JIRA_PERSONAL_TOKEN` / `CONFLUENCE_PERSONAL_TOKEN`, each `${...}` from the environment, and make sure both names are in `.env.example`
4. Site addresses (`JIRA_URL`, `CONFLUENCE_URL`) are asked here and go into the docs files, never into `.mcp.json` as literals: the user enters them with the secrets (step 4)

Already working (an Atlassian MCP server is connected in this session and reading the project or parent page succeeds): say so, skip 1–3.

#### Glossary layout

Where terms live (`../domain-modeling/GLOSSARY-FORMAT.md`). Options:

- **single-context**: one `GLOSSARY.md` at the root. Recommended with zero or one code repo and one language across the product
- **multi-context**: a root `GLOSSARY-MAP.md` pointing to one `glossary/<context>/GLOSSARY.md` per product part with its own language. Recommended when exploration found several [bounded contexts](https://martinfowler.com/bliki/BoundedContext.html) that are not repos
- **multi-repo**: a root `GLOSSARY-MAP.md` with one context per code repo from setting 3, each with its glossary at `glossary/<repo>/GLOSSARY.md`; the root `GLOSSARY.md` keeps the terms shared across repos. Recommended with two or more code repos. Only offered when setting 3 named two or more

Multi-repo follow-ups, one question each:

- Per repo: does it carry its own glossary (`GLOSSARY.md`, a `CONTEXT.md` when it is a glossary of domain terms and not an agent context file, a `docs/` glossary)? Look first when it is cloned, and recommend what was found. Found: listed in the map as the repo's read-only source; terms the pipeline settles still go to `glossary/<repo>/GLOSSARY.md`
- Relationships: how the repos talk to each other (calls, events, shared types). Recommend from the READMEs and, when cloned, from the code; one relationship per line, confirmed as a whole
- Repos that share one language (e.g. a service and its client): one context for both? Recommended **no** unless the user says they use the same terms

Multi-context follow-ups: the contexts, one per question (name, one line), then the relationships as above.

### 3. Confirm and edit

Show the user a draft of:

- `pipeline.yaml`, every key written out, also those left at their default; `pipeline-version` is written with the installed `product-pipeline` plugin version and is not asked as a setting
- The `## Agent skills` block to add to whichever of `CLAUDE.md` / `AGENTS.md` is being edited (see step 4 for selection rules)
- The contents of `docs/agents/issue-tracker.md`, `docs/agents/domain.md`, `docs/agents/triage-labels.md` (the last only when setting 13 was asked), and `docs/agents/publish.md` (only with `publish.wiki: on`)
- `repos.txt` (only with code repos), the `.mcp.json` entry (only with the Atlassian MCP server), `GLOSSARY-MAP.md` (only with multi-context or multi-repo)
- The scripts step 4 will write: `scripts/install-deps.sh` + `DEPENDENCIES.md` always; `scripts/start.sh` + `.env.example` only with Jira or Confluence
- What step 4 will run: clone the repos, write or refresh the two hooks in `.claude/`, install the missing dependencies; and what the user does by hand: secrets, only with Atlassian
- One line: the settings skipped, and why

Let them edit before writing. A change to one setting goes back to that setting's question; settings depending on it are asked again.

### 4. Write

**Pick the file to edit:**

- If `CLAUDE.md` exists, edit it.
- Else if `AGENTS.md` exists, edit it.
- If neither exists, ask the user which one to create; don't pick for them.

Never create `AGENTS.md` when `CLAUDE.md` already exists (or vice versa); always edit the one that's already there.

If the chosen file is a symlink, edit the file it points to.

If an `## Agent skills` block already exists in the chosen file, update its contents in-place rather than appending a duplicate. Don't overwrite user edits to the surrounding sections.

The block:

```markdown
## Agent skills

### Profile

[one-line summary: downstream states and the three markers]. See `pipeline.yaml`.

### Issue tracker

[one-line summary of where ideas, the spec issue and implementation tickets are tracked]. See `docs/agents/issue-tracker.md`.

### Triage labels

[one-line summary of the label vocabulary]. See `docs/agents/triage-labels.md`.

### Domain docs

[one-line summary of layout: "single-context", "multi-context" or "multi-repo"]. See `docs/agents/domain.md` and `GLOSSARY.md`. [Multi-context or multi-repo only: name `GLOSSARY-MAP.md` as well.]

### Code repos

[one line: how many repos, where]. Listed in `repos.txt`, cloned into `repos/` by `./scripts/pull-repos.sh`; read-only for the pipeline.
```

Include the `### Triage labels` sub-block, and write `docs/agents/triage-labels.md`, only when setting 13 was asked. Then create each configured label the tracker lacks: `gh label create` / `glab label create`; Jira creates a label the first time it is applied, nothing to do.

Then write `pipeline.yaml`, and the docs files using the seed templates in this skill folder as a starting point:

- [issue-tracker-local.md](./issue-tracker-local.md): local-markdown issue tracker
- [issue-tracker-github.md](./issue-tracker-github.md): GitHub issue tracker
- [issue-tracker-gitlab.md](./issue-tracker-gitlab.md): GitLab issue tracker
- [issue-tracker-jira.md](./issue-tracker-jira.md): Jira issue tracker; every `<…>` filled from the follow-up answers
- [issue-tracker-other-example.md](./issue-tracker-other-example.md): the shape for any other tracker; write the file from the user's description, with the same headings
- [triage-labels.md](./triage-labels.md): label mapping (only when setting 13 was asked)
- [domain.md](./domain.md): domain doc consumer rules + layout
- [publish-confluence.md](./publish-confluence.md): the wiki workflow for Confluence (`publish.wiki: on`, Confluence chosen), written as `docs/agents/publish.md`; every `<…>` filled from the follow-up answers
- [publish.md](./publish.md): the wiki workflow for any other wiki (`publish.wiki: on`), filled from the user's description

Then, only for what the answers need:

- **Scripts**: write `scripts/install-deps.sh` from [install-deps.sh](./install-deps.sh) and `DEPENDENCIES.md` from [DEPENDENCIES.md](./DEPENDENCIES.md); mark the script executable. Create them only when missing; never replace a file the user already has
- **Atlassian files**: only when the issue tracker is Jira or the wiki is Confluence, write `scripts/start.sh` from [start.sh](./start.sh) and `.env.example` from [env.example](./env.example); mark the script executable, and make sure the local env file (`.env.local`) is git-ignored. Cloud: keep the `ATLASSIAN_USERNAME` / `ATLASSIAN_TOKEN` block; Server / Data Center: keep `JIRA_PERSONAL_TOKEN` / `CONFLUENCE_PERSONAL_TOKEN`. GitHub, GitLab and local need neither file: they use `gh auth login` / `glab auth login` or the machine's own git credentials
- **Code repos**: `repos.txt` from the answers of setting 3; `scripts/pull-repos.sh` copied from [pull-repos.sh](./pull-repos.sh), made executable. Add the `### Code repos` sub-block above. Ask once: "clone them now?" (recommended **yes**), then run `./scripts/pull-repos.sh`; a failed clone is reported with its URL, the rest goes on
- **Glossary map**: multi-context or multi-repo → write `GLOSSARY-MAP.md` in the format of `../domain-modeling/GLOSSARY-FORMAT.md`: one line per context with its glossary path, for multi-repo also the repo folder and the repo's own glossary when there is one; then the relationships. Create `glossary/<context>/` folders only; each `GLOSSARY.md` is written by `domain-modeling` with its first term
- **Atlassian MCP server**: merge the `atlassian` entry into `.mcp.json` (create the file when missing; never replace another server). Make sure `.env.example` names every variable the entry uses
- **Dependencies**: run `./scripts/install-deps.sh --check`. Missing items → list them, ask once: "install them now?" (recommended **yes**), then run `./scripts/install-deps.sh`; report what failed with its manual install line from `DEPENDENCIES.md`
- **Secrets**: only when the Atlassian files were written. Needed when the Atlassian MCP server's `${...}` variables (or, with REST access, the variables named in `docs/agents/issue-tracker.md` / `publish.md`) are empty in this session. The agent never opens, creates or edits an env file (the guard blocks it). Tell the user, step by step:
  1. copy `.env.example` to the local env file named in `scripts/start.sh`
  2. fill in the variables, with where each comes from (offer `wizard` for creating an API token)
  3. quit this session and start again with `source ./scripts/start.sh claude` (or `code` for VS Code)
  4. then run `/setup-product-pipeline check`

  With GitHub, GitLab or local: say no secret setup is needed; the CLI login or local git credentials are enough.

- **Hooks**: written into the workspace `.claude/` (project scope), where the user can edit them. The plugin ships no active hook (D-08). Two hooks, no generic hook step; the folder boundary of idea 0058 is not written
  - Git guard: call the Skill tool with `git-guardrails-claude-code`, this plugin's verbatim copy; it never calls upstream (D-09). Answer its scope question "this project only" and its customization question "no change"; the user edits `.claude/hooks/block-dangerous-git.sh` later. It blocks every `git push`, hard resets, forced cleans, `branch -D`, `checkout .` and `restore .`; no profile key governs push
  - Secrets guard: copy [the template](../../hook-templates/protect-secrets.sh) to `.claude/hooks/protect-secrets.sh`, mark it executable, and merge a `PreToolUse` entry into `.claude/settings.json` with the matcher named in the template header and the command `"$CLAUDE_PROJECT_DIR"/.claude/hooks/protect-secrets.sh`. Merge into the existing `hooks.PreToolUse`; never replace other settings or hooks
  - Safety is a block for the agent (exit 2, `deny`). A choice that belongs to the PM is asked as a question, never blocked silently
  - Run again to refresh: a hook file that is missing is written. A hook file that exists and differs from the plugin's current copy is the user's: show the difference, ask once "replace with the new version, or keep yours?" (recommended **keep** when the user changed it, **replace** when only the plugin's older text differs), and replace only on a yes. A settings entry that already exists is not added twice
  - Warn when `jq` or `python3` is missing, naming what fails: the git guard needs `jq`, and without it blocks nothing; the secrets guard needs `jq` or `python3`, and with neither it passes everything. Offer `./scripts/install-deps.sh`
- **Merge-request permissions**: only with `write-code` on. Merge `write-code.merge-request` into `.claude/settings.json` for the merge-request commands (`gh pr create`, `glab mr create`): `never` is `permissions.deny`, `ask` is `permissions.ask`, `allow` is `permissions.allow`, each as `Bash(gh pr create:*)` and `Bash(glab mr create:*)`. Remove the same two entries from the other two lists so a changed answer replaces the old one. For auto mode add one prose rule to `autoMode` in the same file: `soft_deny` for `never` and `ask` ("Never open a pull or merge request without the user's yes"), `allow` for `allow`; replace the rule this step wrote earlier, keep every other entry. Never replace other settings
- **Pipeline version**: write `pipeline-version:` into `pipeline.yaml` with the installed `product-pipeline` plugin version (read it from the plugin's `package.json`); a fresh setup records it and offers no migration

Check the written docs: run `python3 ../pipeline-rules/scripts/compare_copies.py docs-agents --root <repo root>`. Done when it prints no difference (an unused file, a missing one, or a file drifted from its template: fix it).

Check the profile: run the status script of the `ask-matt` skill (`../ask-matt/scripts/status.py status --root <repo root>`, with `python3`). Then `python3 ../ask-matt/scripts/status.py profile --root <repo root>`: it checks marker order, every key against the Keys table, placeholders, the tracker's remote and keys no step performs. Done when it prints `Profile: all checks passed`; a failed check is fixed or named to the user, never skipped.

### 5. Done

Tell the user the setup is complete. Mention they can edit `pipeline.yaml` and `docs/agents/*.md` directly later, or re-run this skill: it walks every setting again with the current values as recommended answers. Changing `downstream` or a marker while features are in flight: say which features sit in a state that would disappear, and leave the decision to the user. Point to `/ask-matt` for what to do next. When step 4 left secrets to the user: the access checks are still open; say so as the last line.

## `/setup-product-pipeline check`

No questions, no settings; for after a restart, a new machine, or when something stopped working. Reports one line per check, fixes nothing without asking:

- Dependencies: `./scripts/install-deps.sh --check`; missing → offer to install
- Merge-request permissions: with `write-code` on, the two commands sit in the list `write-code.merge-request` names and in no other. Wrong or missing → offer step 4's write
- Hooks: `.claude/hooks/block-dangerous-git.sh` and `protect-secrets.sh` exist, are executable and are wired in `.claude/settings.json`; `jq` for the git guard and `jq` or `python3` for the secrets guard are present. Missing → offer step 4's hook writing
- Code repos: every line of `repos.txt` cloned under `repos/`; missing → offer `./scripts/pull-repos.sh`
- Secrets: only when Jira or Confluence is configured (the tracker or wiki in `pipeline.yaml`, or an `atlassian` entry in `.mcp.json`): every variable the Atlassian access needs is set in this session (only whether it is set), and `scripts/start.sh` + `.env.example` are present. GitHub, GitLab and local: say no env file is needed
- Docs: `python3 ../pipeline-rules/scripts/compare_copies.py docs-agents --root <repo root>`; every line it prints is a generated `docs/agents/` file that drifted from its template or is unused or missing; offer to rewrite it from the template
- Access: Jira → read the project of `docs/agents/issue-tracker.md`; Confluence → read the parent page of `docs/agents/publish.md`; GitHub / GitLab → `gh repo view` / `glab repo view`. Fails → say which and what is missing
- Migrations: every migration in the plugin's `migrations/` folder open under `pipeline-version` (see PROFILE.md), named by file; none open → report the workspace as up to date

## `/setup-product-pipeline upgrade`

Applies pending migrations to this workspace. No settings are asked.

1. Read `pipeline.yaml`: `pipeline-version` is the plugin version the workspace was last migrated to; a workspace without it reads as oldest, so every migration is open. Done when the workspace version (or its absence) is known.
2. List the plugin's `migrations/<plugin-version>-<slug>.md` files above it, ascending by version. Show every open migration with what it does (its title and "What changed" section). Write nothing before the user answers. Done when the list is shown and no file has been written.
3. User declines → stop; nothing is written. Done when the run has stopped with the workspace untouched.
4. User confirms → apply the open migrations in order: the migration's script. Every step detects its own done-state, so a second run changes nothing. Then write the installed plugin version to `pipeline-version` in `pipeline.yaml`. Done when every open migration is applied (or no-op'd) and `pipeline-version` holds the installed version.
5. Nothing open → report the workspace as up to date; change nothing. Done when the report is printed and no file changed.
