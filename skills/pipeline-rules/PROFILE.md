# Profile

`pipeline.yaml` at the repo root. One team's instance of the pipeline. Skills read keys and markers from it; no skill carries a state name, gate question or target type of its own.

## Keys

| Key | Meaning | Default |
|---|---|---|
| `downstream` | ordered states after `finished`; any number, also none | `[delivery, approval, released]` |
| `tracking-from` | state from which a decision ticket filed in it is due for the changelog entry | `review` |
| `build-state` | downstream state in which the feature is built | `delivery` |
| `truth-handover` | on entering this state the spec is frozen | `released` |
| `gates` | map of state name → a question, one entry per state | none |
| `target-types` | map of type → `route`, optional `values` | none |
| `grilling` | `frontier` or `one-at-a-time` | `frontier` |
| `deferred-outcome` | where a decision ticket goes that fails its gate | `new idea` |
| `issue-tracker` | `local`, `github`, `gitlab`, `jira`, `other` | `local` |
| `publish` | `spec-issue: on/off`, `wiki: on/off`; which wiki (Confluence or other) is in `docs/agents/publish.md` | both off |
| `baseline` | `use: on/off`, `kept-current-by: spec / team / build` | off |
| `write-code` | `off`, or a map (below) | `off` |
| `git` | `commits: by-hand / allowed` | `by-hand` |
| `user-docs` | `audiences`: map of audience → `who`, `needs`, `roles`, `tone`, `language`, `internal-notes`, `reasons` | `end-user`, `internal` |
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

grilling: frontier
deferred-outcome: new idea

issue-tracker: local
publish: { spec-issue: off, wiki: off }
baseline: { use: off, kept-current-by: spec }

write-code: off
git: { commits: by-hand }

user-docs:
  audiences:
    end-user: { language: en, internal-notes: off }
    internal: { language: en, internal-notes: on, reasons: on }

# pipeline-version: "<x.y.z>"   # written by setup: installed plugin version
```

## Gates

- `gates`: state name → a question, one entry per state; no `any` key, a gate for every state is written once per state
- The gate applies to a decision ticket whose `State:` line holds a state that has a gate
- Grilling asks it per ticket (`../grill-with-docs/SKILL.md`, "Triage by the gate"); the agent suggests, the PM decides and has the last word
- A ticket that fails is ruled out of scope, goes to `deferred-outcome`, or is not done
- Filing never asks a gate; the ticket records no gate result

## Target types

- `route: tagged-backlog`: a specific idea stays in the backlog, tagged with its target
- `route: existing-feature`: a specific idea becomes a decision ticket on that feature's map; when the feature is frozen it becomes a new idea linked to it
- `values`: optional fixed list; without it any value is accepted

## write-code

```yaml
write-code:
  branch: feature branch only
  push: ask                      # ask / never / always
  merge-request: never           # never / ask
  repo: repos/<name>             # the code checkout
  run: { test: "<command>", start: "<command>" }
```

- `off`: no pipeline skill writes code or commits
- A map: the write-code skills (`implement`, `implement-spec`, `tdd`, `code-review`, `pr`, `diagnosing-bugs`, `codebase-design`, `improve-codebase-architecture`) may run in `build-state`, inside `repo`; they need the `product-pipeline-write-code` plugin installed
- One named exception to the phase rule: `auto-build` may run its spec half (`to-spec`, `check`, `spec-test plan`) while the feature is in `specification`; `write-code` on and the plugin are still needed, and its build half runs in `build-state`
- `repo`: path of the code checkout the write-code skills work in, relative to this folder (e.g. `repos/<name>`, git-ignored) or absolute inside this folder
- `repo` may not point outside the workspace folder: setup refuses such a path, and the scope boundary never carves it out

## git

- `commits: by-hand` (default): no pipeline skill stages, commits or pushes; a skill ends by naming the files it changed. A commit the PM asks for in so many words is run as asked
- `commits: allowed`: a skill may commit its own files when it finishes, never push
- With `write-code` on, the write-code skills commit on the feature branch whatever this key says; `push` and `merge-request` there follow the `write-code` map
- The hard stop for risky git commands and env files is not here but in the plugin's guards (`hooks/block-dangerous-git.sh`, `hook-templates/protect-secrets.sh`)

## user-docs

- `audiences`: one document per audience and feature, written by `user-docs`
- `language`: the language of that audience's document
- `internal-notes: on`: an internal audience; its document holds known gaps, workarounds and what to tell a customer
- `reasons: on`: a rule may carry its reason; only together with `internal-notes: on`
- `who`, `needs`, `roles`, `tone` and the built-in values of `end-user` and `internal`: `../user-docs/AUDIENCES.md`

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
