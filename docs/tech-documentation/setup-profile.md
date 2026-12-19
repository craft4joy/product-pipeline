# Setup and profile

`pipeline.yaml` is one team's instance of the pipeline; setup writes it by walking every setting with the user. No skill carries a state name, gate question or target type of its own.

## Profile keys

- `downstream`: ordered states after `finished`, any number also none; default `[delivery, approval, released]` [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:9`
- `tracking-from` (default `review`; the state from which a decision ticket filed in it is due for the changelog entry) [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:10`
- `build-state` (default `delivery`) and `truth-handover` (default `released`): with `tracking-from`, the three markers on the states [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:10`
- `gates`: map of state name → a question, one entry per state, default none [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:13`
- `target-types`: map of type → `route` (+ optional `values`), default none [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:14`
- `grilling`: `frontier` (default) or `one-at-a-time` [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:15`
- `deferred-outcome`: where a decision ticket that fails its gate goes, default `new idea` [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:16`
- `issue-tracker`: `local` (default), `github`, `gitlab`, `jira`, `other` [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:17`
- `publish`: `spec-issue` and `wiki` on/off, both off by default, the wiki itself in docs/agents/publish.md [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:18`
- `tech-documentation`: `use` on/off (default off) + `kept-current-by: spec/team/build` [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:19`
- `write-code`: `off` (default) or a map [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:20`
- `git.commits`: `by-hand` (default) or `allowed` [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:21`
- `user-docs.audiences`: map of audience → who/needs/roles/tone/language/internal-notes/reasons, defaults `end-user` and `internal` [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:22`
- `feature-word` (default `feature`) [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:23`
- `id-pattern` (default `F-{n}`) [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:24`
- `pipeline-version`: the `product-pipeline` plugin version the workspace was last migrated to [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:25`
- Setup writes it on a fresh setup, `upgrade` rewrites it [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:25`
- A workspace without it reads as oldest, and a migration is open while above it [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:25`
- Reading: `pipeline.yaml` is read once per session before the first dependent step [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:107`
- An absent key takes its default [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:108`
- A marker naming an unknown state is an error — say so and stop [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:109`
- Tracker details live in docs/agents/issue-tracker.md, wiki details in docs/agents/publish.md [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:110`
- Target routes: `tagged-backlog` (specific idea stays in the backlog, tagged) and `existing-feature` (decision ticket on that feature's map; a new linked idea when frozen) [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:69`
- `values` is an optional fixed list [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:70`
- `write-code` map: `default-order` (spec-first/build-first, overridable per feature), `branch: feature branch only`, `push: ask/never/always`, `merge-request: never/ask` [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:76`
- `write-code` map: `repo` (relative or absolute checkout), `run: {test, start}` commands [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:76`
- `write-code`, one named exception to the phase rule: `auto-build` may run its spec half (`to-spec`, `check`, `spec-test plan`) while the feature is in `specification` [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:86`
- Write-code on and the plugin are still needed, and its build half runs in `build-state` [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:86`
- `internal-notes: on` audiences hold known gaps, workarounds and what to tell a customer [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:101`
- `reasons: on` (only with internal-notes) lets a rule carry its reason [code] `product-pipeline/skills/pipeline-rules/PROFILE.md:102`

## Setup

- Setup is prompt-driven, not a script: it explores first (existing profile, remotes, Atlassian, agents files, ideas/features, repos, example profiles shipped in the skill folder) [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:18`
- Setup walks every applicable setting one question at a time and confirms a full draft; nothing is written before confirmation [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:18`
- Argument hint: `[setup | check | upgrade]` [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:5`
- Each setting question shows its key, one line on what it controls, options [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:50`
- A recommended answer (existing profile → example profile → detected → PROFILE.md default) [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:55`
- A skipped setting is skipped without a question and named at the end [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:57`
- Human-only needs during the walk (token, login, access) go through the `wizard` skill, then the walk continues when the access check passes [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:58`
- `pipeline.yaml` is written with every key spelled out, also those left at their default [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:173`
- `pipeline-version` (installed plugin version, read from the plugin's `package.json`) is among them but never asked [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:251`
- The `## Agent skills` block goes into `CLAUDE.md` if it exists, else `AGENTS.md`, else the user picks; never both, an existing block is updated in place [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:193`
- Docs files are written from seed templates in the setup skill folder with every `<…>` filled from the answers [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:242-243`
- scripts/install-deps.sh is created only when missing, never replacing a user's file [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:242-243`
- Clones, dependency installs and secret steps run in the write step [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:242-243`
- When Atlassian files were written and needed variables are empty, secrets are entered by the user only: the agent never opens or creates an env file (the guard blocks it) [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:243`
- The user copies `.env.example`, fills it (wizard offered for tokens), restarts, then runs `check` — with GitHub, GitLab or local no secret setup is needed [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:243`
- After writing, setup runs `ask-matt`'s `status.py status` and is done when it prints no profile note [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:253`
- Changing `downstream`/a marker with features in flight names the affected features and leaves the decision to the user [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:257`
- Setting 8 asks `gates` only with downstream states ("From which state on should a change meet a gate? Name the state and the question"), one entry per state, default none [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:72`
- Setting 9 asks `deferred-outcome` only when a gate exists [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:73`
- Setting 21e asks `write-code.repo` as a checkout from `repos/<name>` or an absolute path inside the workspace folder [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:91`
- Refuses a path outside it or escaping with `..` and asks again [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:91`
- Setting 23 offers the git and secrets guards of the plugin only when the pipeline is not installed as a plugin and the Claude settings file lacks one of them [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:95`

## Modes: check and upgrade

- `/setup-product-pipeline check`: no questions, no settings; one line per check (dependencies, code repos cloned, secrets present where needed, access reads) [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:261`
- `/setup-product-pipeline check` fixes nothing without asking [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:261`
- `check` also names every open migration by file; none open → the workspace is up to date [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:267`
- No `pipeline-version` reads as oldest [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:273`
- `/setup-product-pipeline upgrade`: no settings asked [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:271`
- Lists the open plugin migrations ascending with what each does, writes nothing before the user's yes, declines stop with nothing written [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:274`
- On yes, `upgrade` applies the migrations in order (a named script, else its steps; every step detects its done-state so a second run changes nothing) [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:276`
- Writes the installed version to `pipeline-version` [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:276`
- Nothing open → up to date, nothing changes [code] `product-pipeline/skills/setup-product-pipeline/SKILL.md:277`

## Example profiles

- `default.yaml`: downstream delivery/approval/released, markers review/delivery/released, no gates, local tracker, publish off [code] `product-pipeline/skills/setup-product-pipeline/profiles/default.yaml:5`
- `default.yaml`: tech-documentation off, write-code off, git by-hand [code] `product-pipeline/skills/setup-product-pipeline/profiles/default.yaml:5`
- `minimal.yaml`: one person, no downstream phase [code] `product-pipeline/skills/setup-product-pipeline/profiles/minimal.yaml:4` `product-pipeline/skills/setup-product-pipeline/profiles/minimal.yaml:10`
- `downstream: []` with all markers at `finished`, no gates, `grilling: one-at-a-time` [code] `product-pipeline/skills/setup-product-pipeline/profiles/minimal.yaml:14`
- `solo-builder.yaml`: one person who specifies and builds — downstream `[build, released]`, github tracker, spec-issue publishing, tech-documentation on kept by build [code] `product-pipeline/skills/setup-product-pipeline/profiles/solo-builder.yaml:3`
- `solo-builder.yaml`: write-code on (spec-first, feature branch only, push ask, merge-request ask, run test `npm test` / start `npm run dev`) [code] `product-pipeline/skills/setup-product-pipeline/profiles/solo-builder.yaml:3`
- `tracked-delivery.yaml`: larger team [code] `product-pipeline/skills/setup-product-pipeline/profiles/tracked-delivery.yaml:5`
- `tracked-delivery.yaml`: five downstream states to `closed`, a gate "Must this happen right now?" on `rollout` and `monitoring` [code] `product-pipeline/skills/setup-product-pipeline/profiles/tracked-delivery.yaml:11-13`
- `tracked-delivery.yaml`: customer/product-part/feature target types, tech-documentation on kept by spec [code] `product-pipeline/skills/setup-product-pipeline/profiles/tracked-delivery.yaml:11-13`
