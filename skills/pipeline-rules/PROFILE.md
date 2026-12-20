# Profile

`pipeline.yaml` at the workspace root. One team's instance of the pipeline. Skills read keys and markers from it; no skill carries a state name, gate question or target type of its own.

## Keys

| Key | Meaning | Default |
|---|---|---|
| `downstream` | ordered states after `finished`; any number, also none | `[delivery, approval, released]` |
| `tracking-from` | state from which a decision ticket filed in it is due for the changelog entry | `review` |
| `build-state` | downstream state in which the feature is built | `delivery` |
| `truth-handover` | on entering this state the spec is frozen | `released` |
| `gates` | map of state name → a question, one entry per state | none |
| `target-types` | map of type → `route`, optional `values` | none |
| `deferred-outcome` | where a decision ticket goes that fails its gate | `new idea` |
| `issue-tracker` | `local`, `github`, `gitlab`, `jira`, `other` | `local` |
| `publish` | `spec-issue: on/off`, `wiki: on/off`; `repo-url`: base URL of the code repo's files, where the spec and its links live (for example `https://github.com/acme/app/blob/main`); which wiki (Confluence or other) is in `docs/agents/publish.md` | both off, no `repo-url` |
| `peer-review` | `on/off`; `on`: a check before `finished` names the decisions no peer review has seen; `off`: no check, no reminder; sub-agent review is not peer review and stays available either way | `on` |
| `tech-documentation` | `use: on/off`; `kept-current-by: spec / docs`: `spec` folds each frozen feature's behaviour rules into it at the truth handover, `docs` leaves it to whoever `docs.kept-current-by` names; `home: code-repo / workspace`, default the value of `docs.home` | off, `spec` |
| `docs` | permanent knowledge: `home: code-repo / workspace`, `kept-current-by: builder / pm` | `home: workspace`, `kept-current-by: pm` |
| `write-code` | `off`, or a map (below) | `off` |
| `git` | `commits: by-hand / allowed` | `by-hand` |
| `user-docs` | `audiences`: map of audience → `language`, `internal-notes`, `roles` | `end-user`, `internal` |
| `feature-word` | what a unit of work is called in this team | `feature` |
| `id-pattern` | how feature ids look | `F-{n}` |
| `pipeline-version` | plugin version (`product-pipeline`) the workspace was last migrated to; a workspace without it reads as oldest. Setup writes it on a fresh setup; `/setup-product-pipeline upgrade` rewrites it. A migration in the plugin's `migrations/` folder is open while its version is above this one | installed plugin version (written by setup) |

## Default profile

```yaml
downstream: [delivery, approval, released]

tracking-from: review
build-state: delivery
truth-handover: released

gates: {}

target-types: {}

deferred-outcome: new idea

issue-tracker: local
publish: { spec-issue: off, wiki: off }
peer-review: on
tech-documentation: { use: off, kept-current-by: spec }
docs: { home: workspace, kept-current-by: pm }

write-code: off
git: { commits: by-hand }

user-docs:
  audiences:
    end-user: { language: en, internal-notes: off }
    internal: { language: en, internal-notes: on }

# pipeline-version: "<x.y.z>"   # written by setup: installed plugin version
```

## Peer review

- `peer-review: on`: a human second reader is part of the team's way. `status.py move` runs the check `no-peer-review` before `finished` and names the decisions settled since the newest `## <date>` heading in `material/review-*.md` (all of them when there is no review file); the fix is `/spec-review <ID>`. The check is a reminder like every other: the PM may move anyway, the override line records it ([../wayfinder/STATE.md](../wayfinder/STATE.md), step 5)
- `peer-review: off`: no check, no reminder, no nudge in `ask-matt`
- A sub-agent review is not peer review and does not depend on this key: `check` runs `cross-effects` and `quality` in a fresh read-only sub-agent in every profile, and any skill's result may be given to one the same way ([../check/SKILL.md](../check/SKILL.md), "Fresh reader"). Its findings are decision tickets through the normal path; it never counts as a peer review
- `publish`, `spec-review` and `collect` serve the profiles that need them and stay when a profile never uses them (D-06); they are untested until a real team profile runs them

## Docs

Permanent knowledge is what outlives a feature: the product spec or tech-documentation, product rules, the glossary, coding standards, the concept (`LAYOUT.md`, "Permanent and temporary"). `docs` says where it lives and who keeps it current.

- `docs.home: code-repo`: it lives in `docs/` of the `write-code.repo` checkout, next to the code it describes. `workspace`: it lives in the workspace, as `LAYOUT.md` lists it. `code-repo` needs `write-code.repo`; without one the value reads as `workspace`
- Paths at the docs home: with `code-repo` the glossary is `docs/GLOSSARY.md` (with `GLOSSARY-MAP.md` and `glossary/<context>/` beside it), the product rules are `docs/rules/`, the tech-documentation is `docs/tech-documentation/` and the coding standards `docs/CODING_STANDARDS.md`, all in the `write-code.repo` checkout; with `workspace` they are `GLOSSARY.md`, `rules/`, `tech-documentation/` at the workspace root. Every skill text that names `GLOSSARY.md`, `rules/` or `tech-documentation/` means the path at the docs home; features, ideas and `.out-of-scope/` stay in the workspace
- `docs.kept-current-by`, one named performer per value:
  - `builder`: the build step. The builder updates the permanent docs in the same change that alters the behaviour or the standard they describe
  - `pm`: the PM, by `/documentation update` and by editing the docs; nothing else touches them after the handover
- The build step with `docs.kept-current-by: builder` (`implement`, and each implementer of `implement-spec`): in the same change as the code it updates what the change makes untrue in the docs home (glossary, rules, tech-documentation, coding standards, concept), and says in its report which files it touched or that none needed it. Knowledge found while building (a root cause, a seam that does not exist) goes there too: the fitting file, else `CODING_STANDARDS.md` for a standard, else a note in the report. With `pm` the builder leaves the docs alone and reports what the PM must update. The move to the `truth-handover` state reminds when `docs/` of the code repo has no commit since the spec was generated (`docs-not-kept`), and when `CONCEPT.md` or `README.md` has none since the last release (`concept-readme-stale`; the last release is the latest `Frozen:` of another feature)
- Where write-code skills and the skills that read the domain (`tdd`, `diagnosing-bugs`, `improve-codebase-architecture`, `code-review`, `retro`, `pr`, `codebase-design`, `wait-what`, `grill-with-docs`) find `GLOSSARY.md` and `CODING_STANDARDS.md`: the docs home. With `docs.home: code-repo` that is `docs/` of the `write-code.repo` checkout; with `workspace` it is the workspace root. `GLOSSARY-MAP.md` at the root, when there is one, names the glossary of each context. A file that is not there is not an error: the skill goes on without it and says so
- `CODING_STANDARDS.md` has one writer: `retro` creates it the first time a judgement-call rule is added (`../retro/SKILL.md`); until then `code-review` uses the de-facto standards. The file starts with a pointer section to them: `../writing-for-agents/SKILL.md` for skill text, the validate pass for plugin changes, the core rules in `SKILL.md` here. It states the test runner and where tests live
- `tech-documentation.home` picks the tech-documentation's place on its own and defaults to `docs.home`. With `code-repo` the tech-documentation is `docs/tech-documentation/` in the `write-code.repo` checkout, with no product subfolder; with `workspace`, `tech-documentation/<product>/`. Changing the value does not move files; the move is a separate step
- `tech-documentation.kept-current-by: docs` means the performer of `docs.kept-current-by` keeps the tech-documentation current; `spec` means `fold` does, at the truth handover. The former values `build` and `team` are gone: `build` became `docs` with `docs.kept-current-by: builder`, `team` became `docs` with `pm` (migration `0.3.7-docs-keys`)
- `tech-documentation.use: on` with no tech-documentation in its home: `ask-matt`'s status line says so and names `/documentation create`; it never stays silent
- `rules/` holds product rules and the rules on changing the pipeline together; there is no second home for maintainer process (a pipeline workspace's product is the pipeline)

## Gates

- `gates`: state name → a question, one entry per state. A state with no entry has no gate. There is no catch-all key: a question that applies to several states is written once under each state
- The gate applies to a decision ticket whose `State:` line holds a state that has a gate
- Grilling asks it per decision ticket (`../grill-with-docs/SKILL.md`, "Triage by the gate"); the agent suggests, the PM decides and has the last word
- A decision ticket that fails is ruled out of scope, goes to `deferred-outcome`, or is not done
- Filing never asks a gate; the decision ticket records no gate result

## Target types

- `route: tagged-backlog`: a specific idea stays in the backlog, tagged with its target
- `route: existing-feature`: a specific idea becomes a decision ticket on that feature's map; when the feature is frozen it becomes a new idea linked to it
- `values`: optional fixed list; without it any value is accepted

## write-code

```yaml
write-code:
  branch: feature branch only
  merge-request: never           # never / ask / allow
  repo: repos/<name>             # the code checkout
  run: { test: "<command>", start: "<command>" }   # test: "none" when the code repo has no automated tests
```

- `off`: no pipeline skill writes code or commits (`git`, below, for the commit and merge-request rules)
- A map: the write-code skills (`implement`, `implement-spec`, `tdd`, `code-review`, `pr`, `diagnosing-bugs`, `codebase-design`, `improve-codebase-architecture`) may run in `build-state`, inside `repo`; they need the `product-pipeline-write-code` plugin installed
- `run.test`: the command that runs the code repo's tests; the build runs it before it reports. `none` means the repo has no automated tests: the build skips the test step and says so. `run.start`: the command that starts the app
- `repo`: path of the code repo (the code checkout) the write-code skills work in, relative to this folder (e.g. `repos/<name>`, git-ignored) or absolute inside this folder
- `repo` may not point outside the workspace folder: setup refuses such a path, and the scope boundary never carves it out

## git

The one statement of git behaviour for every skill that commits or opens a merge request: `implement`, `implement-spec`, `prototype`, `wizard`, `diagnosing-bugs`. Each links here and does not restate it.

- `git.commits: by-hand` (default): a skill stages and commits nothing; it ends by naming the files it changed. A commit the PM asks for in so many words is run as asked
- `git.commits: allowed`: a skill may commit its own files when it finishes
- With `write-code` on, the write-code skills (`implement`, `implement-spec`, `diagnosing-bugs`, `tdd`) commit their work whatever `git.commits` says, because building is their job; `write-code.branch: feature branch only` fixes where: on a feature branch (an integration branch with `implement-spec`), never on the default branch. A skill on the default branch makes a feature branch first
- `prototype` and `wizard` follow `git.commits` alone: a prototype goes to a throwaway branch and a wizard stays an uncommitted script unless the value is `allowed` or the PM asks
- Merge request (`gh pr create`, `glab mr create`): `write-code.merge-request` decides, `never` denies, `ask` asks the PM first, `allow` opens it. Every skill that would open one, `implement-spec`'s draft PR included, checks it first; a manual `/pr` is the PM's own act and follows the same permissions. Setup writes the value into the workspace's Claude permissions (`deny`, `ask`, `allow` on the merge-request commands) and into the auto-mode rules, so the command meets the rule without a skill having to remember it
- Every `git push` is blocked by the git guard and no profile key governs it: the PM pushes by hand, also before a draft PR
- The hard stop for risky git commands and env files is not here but in the hooks setup writes into the workspace `.claude/hooks/` (`block-dangerous-git.sh` from the upstream git guard, `protect-secrets.sh` from the plugin's template)

## user-docs

- `audiences`: one document per audience and feature, written by `user-docs`
- `language`: the language of that audience's document
- `internal-notes: on`: an internal audience; its document holds known gaps, workarounds and what to tell a customer
- `roles`: the roles of the spec's Permissions table the readers act in; default every role
- The built-in values of `end-user` and `internal`: `../user-docs/AUDIENCES.md`

## Limits

- The feature states up to `finished` are fixed: `specification`, `review`, `finished`. The idea states (`idea`, `backlog`, `selected`) belong to ideas only; no feature map holds them
- Skills and `status.py` name these three states and no downstream state; every downstream state comes from `downstream`
- The feature band is not a state name: `open/` before the `truth-handover` state, `closed/` from it
- `status.py` carries the defaults of this file in code; a key it does not read from `pipeline.yaml` takes that default

## Reading it

- Read `pipeline.yaml` once per session, before the first step that depends on it
- A key that is absent takes its default
- A marker naming a state that is not one of `specification`, `review`, `finished` or in `downstream` is an error: say so and stop
- Issue tracker details (commands, labels) are not here; they are in `docs/agents/issue-tracker.md`; wiki details in `docs/agents/publish.md`
