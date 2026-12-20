---
name: setup-product-pipeline
description: "Configure this folder for the product pipeline: writes pipeline.yaml (the team's profile) and docs/agents/ after a fixed set of questions. Run once before first use of the other pipeline skills; re-run to change a setting; `check` re-runs the dependency, repo and access checks; `upgrade` applies pending migrations."
disable-model-invocation: true
argument-hint: "[setup | check | upgrade]"
---

# Setup Product Pipeline

Writes the per-workspace configuration the pipeline skills assume: `pipeline.yaml` (keys and defaults: `../pipeline-rules/PROFILE.md`), the tracker and wiki workflow files, the domain-docs layout, the code-repo list, and the git and secrets hooks. A prompt-driven skill: explore, ask the fixed questions, confirm one draft, then write. Nothing is written before the user confirms.

Mode first. The argument names it: `check` → [check](#setup-product-pipeline-check); `upgrade` → [upgrade](#setup-product-pipeline-upgrade); anything else → steps 1 to 5.

Relative paths (`../ask-matt/...`) are from this skill's folder; `--root <workspace>` names the workspace. "The workspace" is the folder this runs in; "a code repo" is a clone under `repos/`.

## 1. Explore

Read what exists; assume nothing. Each result feeds one question.

- `pipeline.yaml`: exists means a re-run, and its values are the recommendations
- `git remote -v`: which host (feeds question 6)
- An MCP server with `jira_*` or `confluence_*` tools listed in this session; `JIRA_URL` / `CONFLUENCE_URL` set (test with `[ -n "$JIRA_URL" ]`; never print a value, never open an env file)
- `AGENTS.md`, `CLAUDE.md` and an existing `## Agent skills` section in either
- `docs/agents/`, `repos.txt`, `repos/`, `scripts/`, `.gitignore`, `.mcp.json`, `.claude/settings.json`, `.claude/hooks/`
- Write-code available: a skill named `implement` or `product-pipeline-write-code:implement` is listed in this session. It decides question 10 and whether `solo-builder` is offered
- `./scripts/install-deps.sh --check`, when the script exists
- Example profiles: [profiles/](profiles/), each header says for whom and which accounts it needs. They all follow the key order and quoting of [profiles/default.yaml](profiles/default.yaml), the one template of `pipeline.yaml`

Summarise in a few lines what was found and what is missing.

## 2. Ask: 12 questions, always 12

Shape, one question per message:

> **<n>/12 · <name>** (`<keys>`): Why: <one line: what it controls>
> Options: <values>
> Recommended: **<value>** (<source: current `pipeline.yaml` / profile / detected / default>)

- The total is always 12. A question that does not apply is said in one line with its reason and counts as answered
- Recommended value, first that exists: the current `pipeline.yaml`, the starting profile of question 1, what exploration detected, the default of `../pipeline-rules/PROFILE.md`
- The user answers "yes", or names another value, or goes back to any earlier question; questions that depend on it are asked again
- **"accept all"** at any question takes the recommended value of this and every remaining question. It still asks what no profile can hold: a clone URL, a site address, a project key, the test command. The draft shows everything taken
- An answer that needs something only a human can do (a token, a login): call the Skill tool with `wizard`, continue when the access check passes

| # | Question | Keys | Why, and notes |
|---|---|---|---|
| 1 | Starting point | none | A profile is a preset. Asked only without `pipeline.yaml`: "start from `<name>` or the defaults?", one line per example profile from its header; leave out `solo-builder` without write-code. Its example data (target types, gates, wiki, commands, repo path) is never taken as an answer |
| 2 | Names | `feature-word`, `id-pattern` | The words and ids every file and message uses. Default `feature`, `F-{n}` |
| 3 | Code repos | `repos.txt` | Checks specs against what is built. Per repo: name under `repos/`, clone URL, branch if not the default, one line of what it is. None is valid. Recommend the repos in `repos.txt`, else the checkouts in `repos/` |
| 4 | Lifecycle | `downstream`, `tracking-from`, `build-state`, `truth-handover` | The team's states after `finished` (up to `finished` the states are fixed: `specification`, `review`, `finished`; `../pipeline-rules/LIFECYCLE.md`). Show the four values together and confirm or change. With no downstream state `build-state` is skipped and `truth-handover` is `finished` |
| 5 | Review and scope | `peer-review`, `gates`, `deferred-outcome`, `target-types` | `peer-review`: a human second reader before `finished`. `gates`: from which state a change must meet a question (needs a downstream state; none is valid; `deferred-outcome` only with a gate). `target-types`: whether an idea can be about a customer, a part or a repo, each with `route` and `values`. With two or more repos recommend a type `repo` |
| 6 | Issue tracker | `issue-tracker`, `publish.spec-issue` | Where ideas arrive and implementation tickets live; decision tickets are always files. Recommend `local`; `github` / `gitlab` when the remote points there; `jira` when Atlassian tools are listed. Options: `local`, `github`, `gitlab`, `jira`, `other`. Follow-ups, labels and `publish.spec-issue` (one issue per feature kept in step with the generated spec; recommended on for a remote tracker): [ATLASSIAN-AND-WIKI.md](ATLASSIAN-AND-WIKI.md) |
| 7 | Wiki | `publish.wiki` | A page per feature copied from the spec, for readers outside the repo. `off` (recommended without a wiki in use), Confluence or other: [ATLASSIAN-AND-WIKI.md](ATLASSIAN-AND-WIKI.md) |
| 8 | Docs and tech-documentation | `docs.home`, `docs.kept-current-by`, `tech-documentation.use`, `tech-documentation.kept-current-by`, `tech-documentation.home` | Where permanent knowledge lives and who keeps it current. `docs.home` `code-repo` or `workspace` (`code-repo` needs a code repo from question 3, else `workspace`; recommend `code-repo` with write-code on and a repo named); `kept-current-by` `builder` or `pm` (recommend `builder` with write-code on); `tech-documentation.use` (docs of what the product does today; recommend `off` to start); `tech-documentation.kept-current-by` `spec` or `docs`, only with the tech-documentation on; `tech-documentation.home` only when it differs from `docs.home`. Nothing is moved |
| 9 | User docs | `user-docs.audiences` | Who the user documents are for. Per audience in the profile: keep, change or drop, showing `language`, `internal-notes` (`../user-docs/AUDIENCES.md`); then "another audience?" until no |
| 10 | Build | `write-code` | `off` unless the team wants the pipeline to build; without write-code available recommend `off` and say how to install the plugin. On: `branch` is `feature branch only` (shown, not asked); `merge-request` `never` (recommended), `ask` or `allow`; `repo` one of the repos of question 3 or an absolute path inside the workspace (outside it, or with `..`, is refused); `run.test` and `run.start` read from the repo's build files and confirmed, `none` when it has no tests |
| 11 | Commits | `git.commits` | Who commits: `by-hand` (recommended: no skill stages, commits or pushes) or `allowed` |
| 12 | Glossary layout | layout | Where terms live (`../domain-modeling/GLOSSARY-FORMAT.md`). The upstream default `single-context` (one `GLOSSARY.md`) is taken without asking unless there are two or more repos (offer `multi-repo`: a `GLOSSARY-MAP.md` with a context per repo) or exploration found several bounded contexts (offer `multi-context`). Map follow-ups, one each: per repo, its own glossary if any; the relationships between contexts, confirmed as a whole |

Dependencies, cloning and secrets are not questions: they follow from the answers and run in step 4.

## 3. Confirm

Show one draft. Every file and every action carries a one-line reason:

| Written | Why |
|---|---|
| `pipeline.yaml`, every key written out in the order and quoting of `profiles/default.yaml`, `pipeline-version` last | your profile; the skills read it |
| `## Agent skills` block in `CLAUDE.md` or `AGENTS.md` | tells every skill where the profile and docs are |
| `docs/agents/issue-tracker.md`, `domain.md`; `triage-labels.md` and `publish.md` only when asked | how the tracker, the domain docs, labels and wiki are used |
| `repos.txt`, `scripts/pull-repos.sh` (with code repos) | what to clone and how |
| `GLOSSARY-MAP.md` (multi-context, multi-repo) | where each context's glossary lives |
| `.gitignore` entry `repos/` (and `.env.local` with Atlassian) | clones and secrets stay out of the workspace's git |
| `scripts/install-deps.sh`, `DEPENDENCIES.md` | check and install what the answers need |
| `.claude/hooks/` and `.claude/settings.json` entries | git and secrets guards you can edit |
| Atlassian files | [ATLASSIAN-AND-WIKI.md](ATLASSIAN-AND-WIKI.md) |

Also show what step 4 will run, what the user does by hand (secrets), and which questions did not apply. Let them edit; a changed answer goes back to its question.

Existing files, one rule: identical to what would be written, skip; different, show the diff and write only on a yes. Scripts are copied once: written when missing, never replaced.

## 4. Write

**Agent skills block.** Edit `CLAUDE.md` if it exists, else `AGENTS.md`; neither exists: ask which to create. Never create the second one. A symlink: edit the file it points to. An existing `## Agent skills` block is updated in place; other sections stay as they are.

```markdown
## Agent skills

### Profile

[one line: downstream states and the three markers]. See `pipeline.yaml`.

### Issue tracker

[one line: where ideas, the spec issue and implementation tickets are tracked]. See `docs/agents/issue-tracker.md`.

### Triage labels

[one line: the label vocabulary]. See `docs/agents/triage-labels.md`.

### Domain docs

[one line: "single-context", "multi-context" or "multi-repo"]. See `docs/agents/domain.md`; the glossary, rules and tech-documentation are at the docs home (`pipeline.yaml`, `docs.home`). [Multi-context and multi-repo only: and `GLOSSARY-MAP.md`.]

### Code repos

[one line: how many repos, where]. Listed in `repos.txt`, cloned into `repos/` by `./scripts/pull-repos.sh`; read-only for the pipeline.
```

`### Triage labels` is included only when `triage-labels.md` is written; `### Code repos` only with code repos.

**Files**, from the templates in this folder:

- `pipeline.yaml`; `pipeline-version` is the installed `product-pipeline` plugin version (`package.json` at the plugin root, the folder above `skills/`). Never lower an existing one
- `docs/agents/issue-tracker.md` from the tracker's template: [local](./issue-tracker-local.md), [github](./issue-tracker-github.md), [gitlab](./issue-tracker-gitlab.md), [jira](./issue-tracker-jira.md), [other](./issue-tracker-other-example.md) (write from the user's description); `domain.md` from [domain.md](./domain.md)
- `.gitignore`: add `repos/` (create the file when missing; one line per entry, none twice)
- Code repos: `repos.txt` ([template](./repos.txt)) and `scripts/pull-repos.sh` ([template](./pull-repos.sh), executable). Ask once "clone them now?" (recommended **yes**), run `./scripts/pull-repos.sh`; a failed clone is reported with its URL, the rest goes on
- Glossary map: `GLOSSARY-MAP.md` in the format of `../domain-modeling/GLOSSARY-FORMAT.md`: one line per context with its glossary path, for multi-repo also the repo folder and the repo's own glossary; then the relationships. Create `glossary/<context>/` folders only; `domain-modeling` writes each `GLOSSARY.md` with its first term
- Dependencies: write `scripts/install-deps.sh` ([template](./install-deps.sh), executable) and `DEPENDENCIES.md` ([template](./DEPENDENCIES.md)), then run `./scripts/install-deps.sh --check`. Missing items: list them, ask once "install them now?" (recommended **yes**), run it; report failures with their manual line from `DEPENDENCIES.md`
- Jira, Confluence or other wiki: the files and the secrets handover of [ATLASSIAN-AND-WIKI.md](ATLASSIAN-AND-WIKI.md)
- **Hooks**, written into the workspace `.claude/` (project scope), where the user edits them. The plugin ships none; no profile key governs them
  - Git guard: call the Skill tool with `git-guardrails-claude-code`, this plugin's verbatim copy; it never calls upstream. Answer its scope question "this project only" and its customization question "no change". It blocks every `git push`, hard resets, forced cleans, `branch -D`, `checkout .` and `restore .`
  - Secrets guard: copy [the template](../../hook-templates/protect-secrets.sh) to `.claude/hooks/protect-secrets.sh`, executable, and merge a `PreToolUse` entry into `.claude/settings.json` with the matcher named in the template header and the command `"$CLAUDE_PROJECT_DIR"/.claude/hooks/protect-secrets.sh`. Merge into the existing `hooks.PreToolUse`; never replace other settings or hooks
  - Re-run: a missing hook file is written. One that exists and differs from the plugin's copy is the user's: show the difference, ask "replace with the new version, or keep yours?" (recommended **keep** when the user changed it, **replace** when only the plugin's older text differs). A settings entry that exists is not added twice
  - Warn when `jq` or `python3` is missing, naming what fails: the git guard needs `jq` and without it blocks nothing; the secrets guard needs `jq` or `python3` and with neither passes everything. Offer `./scripts/install-deps.sh`
- **Merge-request permissions**, only with `write-code` on: merge `write-code.merge-request` into `.claude/settings.json` for `Bash(gh pr create:*)` and `Bash(glab mr create:*)`: `never` is `permissions.deny`, `ask` is `permissions.ask`, `allow` is `permissions.allow`. Remove the same two entries from the other two lists so a changed answer replaces the old one. Write no `autoMode` there; remove the rule an earlier run wrote there, keep every other entry
- **Auto-mode rule**, only with `write-code` on, as its own step after the permissions: offer one prose rule for the user's `~/.claude/settings.json` under `autoMode`: `soft_deny` for `never` and `ask` ("Never open a pull or merge request without the user's yes"), `allow` for `allow`. Say why in one line: auto mode reads `autoMode` only from user or managed settings, never from the project file. Write it only after the PM's explicit yes (recommended **yes**); replace the rule this step wrote earlier, keep every other entry. On no, write nothing

**Checks.** Docs: `python3 ../pipeline-rules/scripts/compare_copies.py docs-agents --root <workspace>`; done when it prints no difference (fix an unused, missing or drifted file). Profile: `python3 ../ask-matt/scripts/status.py profile --root <workspace>`; done when it prints `Profile: all checks passed`. A failed check is fixed or named to the user, never skipped.

## 5. Done

Say the setup is complete and what was written. The user can edit `pipeline.yaml` and `docs/agents/*.md` directly, or re-run this skill (current values are the recommendations). Changing `downstream` or a marker while features are in flight: name the features whose state would disappear and leave the decision to the user. With secrets left to the user, say the access checks are still open.

Last line: run `python3 ../ask-matt/scripts/status.py next --root <workspace>` and print its line unchanged.

## `/setup-product-pipeline check`

No questions; for after a restart, a new machine, or when something stopped working. One line per check; fixes nothing without asking.

- Dependencies: `./scripts/install-deps.sh --check`; missing: offer to install
- Merge-request permissions (write-code on): the two commands sit in the list `write-code.merge-request` names and in no other; wrong: offer the write above
- Hooks: both files exist, are executable and are wired in `.claude/settings.json`; `jq` / `python3` present. Missing: offer the hook step
- Code repos: every line of `repos.txt` is cloned under `repos/`; missing: offer `./scripts/pull-repos.sh`
- Docs: `compare_copies.py docs-agents` as above; offer to rewrite a drifted file from its template
- Access: Jira, read the project of `docs/agents/issue-tracker.md`; Confluence, read the parent page of `docs/agents/publish.md`; GitHub / GitLab, `gh repo view` / `glab repo view`. With Jira or Confluence also: every variable of the Atlassian access is set in this session (set or not, never the value), and `scripts/start.sh` and `.env.example` exist
- Migrations: every migration in the plugin's `migrations/` above `pipeline-version`, by file name; none: report the workspace as up to date

## `/setup-product-pipeline upgrade`

Applies pending migrations. No questions.

1. Read `pipeline-version` in `pipeline.yaml`; a workspace without it reads as oldest, so every migration is open. Done when the version (or its absence) is known
2. List the plugin's `migrations/<version>-<slug>.md` files above it, ascending, each with its title and "What changed". Write nothing before the user answers. Done when the list is shown and no file is written
3. Declined: stop, nothing written
4. Confirmed: apply each open migration's script in order (each detects its own done-state, so a second run changes nothing), then write the installed plugin version to `pipeline-version`. Done when every open migration is applied or a no-op and `pipeline-version` holds the installed version
5. Nothing open: report the workspace as up to date; change nothing
