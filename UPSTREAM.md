# Upstream

Upstream: https://github.com/mattpocock/skills
Synced commit: dc4eb4d7e5e8c7a6720fb10d7823984ad11b49bf
Synced on: 2026-12-18
Last checked: 2026-12-18

- Skills are copied in, not installed; nothing here depends on the upstream plugin
- All skills live in `skills/<name>/`; the `core/` and `write-code/` prefixes in the table only group them
- **verbatim**: the folder equals upstream at the synced commit, see "Verbatim rule"
- **adapted**: started from upstream's text and changed; the changes are listed so a later upstream change can be ported on purpose
- The check runs in the maintainer workspace, on demand only. It never applies anything on its own

## Verbatim rule

- A verbatim folder is byte-equal to upstream at the synced commit, including `agents/openai.yaml`
- The repo's wording rule and vocabulary scan do not apply to verbatim folders
- A verbatim skill that needs any change becomes adapted, with a row below

## Skills

| Skill | Upstream path | Kind | Changes |
|---|---|---|---|
| core/grilling | skills/productivity/grilling | adapted | added an `argument-hint` to the frontmatter (F-08); reply rules and the labelled suggestion line added (F-02); upstream's "Word each question so yes accepts your recommended answer" and its rounds sentence restored (F-11) |
| core/research | skills/engineering/research | adapted | added an `argument-hint` to the frontmatter (F-08); otherwise byte-equal |
| core/prototype | skills/engineering/prototype | adapted | added an `argument-hint` to the frontmatter (F-08); otherwise byte-equal |
| core/to-questionnaire | skills/productivity/to-questionnaire | adapted | added an `argument-hint` to the frontmatter (F-08); otherwise byte-equal |
| core/handoff | skills/productivity/handoff | verbatim | |
| core/wait-what | skills/productivity/wait-what | verbatim | |
| core/retro | skills/engineering/retro | adapted | added an `argument-hint` to the frontmatter (F-08); otherwise byte-equal |
| core/writing-for-agents | skills/productivity/writing-for-agents | adapted | added the `## Argument hint` section to `SKILL-MECHANICS.md` (F-08), which also accepts a question form (F-11); added the "Use when" and no-`disable-model-invocation` lines to the invocation section (F-11); otherwise byte-equal |
| core/wizard | skills/engineering/wizard | adapted | added an `argument-hint` to the frontmatter (F-08); otherwise byte-equal |
| write-code/implement | skills/engineering/implement | adapted | added an `argument-hint` to the frontmatter (F-08); otherwise byte-equal |
| write-code/implement-spec | skills/engineering/implement-spec | adapted | the setup skill it points to is `/setup-product-pipeline`; step 7 settles `code-review`'s findings by the shared findings policy (`pipeline-rules/FINDINGS.md`), with one full retry; added an `argument-hint` to the frontmatter (F-08); added the line `Invoked with a feature id: /implement-spec F-12.` (F-08); step 8 links the band move to `pipeline-rules/LAYOUT.md`; otherwise byte-equal |
| write-code/tdd | skills/engineering/tdd | adapted | added an `argument-hint` to the frontmatter (F-08); otherwise byte-equal at `dc4eb4d` (mock drift anti-pattern taken from `5bcbaba`) |
| write-code/pr | skills/engineering/pr | verbatim | |
| write-code/diagnosing-bugs | skills/engineering/diagnosing-bugs | adapted | added an `argument-hint` to the frontmatter (F-08); otherwise byte-equal |
| write-code/codebase-design | skills/engineering/codebase-design | verbatim | |
| write-code/improve-codebase-architecture | skills/engineering/improve-codebase-architecture | adapted | added an `argument-hint` to the frontmatter (F-08); otherwise byte-equal |
| core/triage | skills/engineering/triage | adapted | subject is ideas in `ideas/` instead of tracker issues, imported from and written back to a tracker when one is set; states `ready`, `selected`, `already-exists`, `merged` replace `ready-for-agent` / `ready-for-human`; fixed per-idea order (context lookup, verify the claim, already exists, duplicate, prior rejection, scope and targets); added capture, polish, rank, select, link, re-scope; the band move is linked to `pipeline-rules/LAYOUT.md`; dropped PR handling, agent briefs, bug reproduction; `OUT-OF-SCOPE.md` with product examples and idea numbers; `AGENT-BRIEF.md` not taken; added an `argument-hint` to the frontmatter (F-08) |
| core/wayfinder | skills/engineering/wayfinder | adapted | map and decision tickets are local files in the feature folder, never in the tracker (labels, child issues, assignee claims, native blocking, research branch dropped); destination is always a feature ready for `to-spec`; added start from a selected idea, filing items as decision tickets, filing by other skills (`FILING.md`), state changes with truth handover and the one frozen question (`STATE.md`, which also owns the band, freeze, one-per-session and resolved-newer-than-spec rules; band moves are in `pipeline-rules/LAYOUT.md`); the one-per-session rule binds `wayfinder` only, a grilling session resolves a frontier; out of scope goes to `out-of-scope.md`; templates moved to `MAP-FORMAT.md`, `TICKET-FORMAT.md`; added catch-up (`CATCH-UP.md`): snapshot, adoption of an outside spec as taken-over decision tickets, `collect --all` and `spec-test run` filed as decision tickets; map header lines `Spec weight:`, `Interaction spec:`; `Rank:` and `Taken over:` lines in the decision ticket format; the `State:` line has two writers, `wayfinder` and `auto-build`'s build move, with one shared rule in `STATE.md`; decision tickets carry `State:` and an optional `Requested by:` (F-10); added an `argument-hint` to the frontmatter (F-08); upstream's research and prototype use-when, task purpose and "agent answering its own questions" restored, the "Decisions so far" heading sentence taken from `8497ce4` (F-11); upstream's tracker-template hunks of `8497ce4` skipped (no wayfinding operations here) |
| core/domain-modeling | skills/engineering/domain-modeling | adapted | ADR parts (`ADR-FORMAT.md`, `docs/adr`) replaced by: Answer in the decision ticket plus one `reasons.md` entry per decision, for every decision; facts kept apart under `### Facts`, with a source and without an entry; multi-repo glossary layout (`GLOSSARY-MAP.md` per code repo, shared root glossary, where a term goes; `glossary/<context>/` instead of upstream's in-code paths); added context lookup, product rules with contradiction handling, feature `out-of-scope.md`, update every home a fact touches; glossary sections unchanged |
| core/grill-with-docs | skills/engineering/grill-with-docs | adapted | upstream's one line kept as the first line; added feature id / decision ticket numbers argument, gate triage, the frozen question, context lookup before each round of questions, the done rule excepting the `prototype` and `task` decision tickets left open for `/wayfinder`, facts looked up, one outcome per item, fold-back into the map, nudge to `/to-spec`; interaction questions when the map requires an interaction spec, with a prototype offer; taken-over decision tickets of a catch-up; added an `argument-hint` to the frontmatter (F-08) |
| core/to-spec | skills/engineering/to-spec | adapted | source is the records, not the conversation; regenerates in full; seams step and publish-to-tracker step dropped; added the frozen question, consistency check, changelog entry; template moved to `SPEC-TEMPLATE.md` as a behaviour spec; rules moved from the template to `SPEC-RULES.md` (ranking, functional boundary, language, spec weight, team rules in `rules/spec.md`); second generated file, the interaction spec (`INTERACTION-TEMPLATE.md`); light spec; a decision without a reasons entry is rendered and reported; added an `argument-hint` to the frontmatter (F-08) |
| core/to-tickets | skills/engineering/to-tickets | adapted | input is the generated spec, feature at `finished` or later, asking the frozen question first; asks before cutting while decision tickets are open; vocabulary from `GLOSSARY.md` and `reasons.md`, code exploration optional; each implementation ticket names its decision ids and carries the covering test-plan cases; published per the profile's issue tracker; `ready-for-agent` label dropped; vertical-slice rules, quiz step and wide-refactor exception kept; reads the interaction spec; each implementation ticket names the interaction spec parts it delivers; added an `argument-hint` to the frontmatter (F-08) |
| core/ask-matt | skills/engineering/ask-matt | adapted | main flow and side flows rewritten for this pipeline; new Status section backed by `scripts/status.py`; write-code skills in one conditional section; codebase health dropped; `PHASE-BOUNDARIES.md` with this pipeline's examples; user-docs step, catch-up and team spec rules as side flows; the `auto-build` run and its build move named in the main flow and the write-code section; added an `argument-hint` to the frontmatter (F-08); the status says when `baseline.use: on` finds no baseline in its home, and reads the baseline from `baseline.home` / `docs.home` (F-11) |
| core/setup-product-pipeline | skills/engineering/setup-matt-pocock-skills | adapted | writes `pipeline.yaml`, offers example profiles; added sections for downstream and markers, target types, publish, baseline, write-code (with a `none` test command); default tracker local; tracker templates lose wayfinding operations, gain ideas, spec issue, implementation tickets; labels are the idea states; `domain.md` points at rules, reasons, baseline; new other-tracker example and `publish.md`; Jira tracker template and Confluence wiki template; every profile setting asked one at a time instead of upstream's sections; code repos with `repos.txt` and a pull script, Atlassian MCP server, dependency install, `check` mode; glossary layouts single / multi-context / multi-repo; calls `wizard`; section on git and guards (hooks; dependency note says python3 replaces jq for the hooks); scaffolds `scripts/install-deps.sh` + `DEPENDENCIES.md`, and `scripts/start.sh` + `.env.example` only with Jira or Confluence; write-code setting adapts to whether the write-code plugin is installed; example profiles carry a for-whom and accounts header; symlink rule taken from `dc4eb4d`, its glossary clause adapted (a repo's `CONTEXT.md` counts only when it is a glossary of domain terms); upstream's legacy `CONTEXT.md` / `CONTEXT-MAP.md` rename dropped on purpose (F-11): the pipeline's glossary has only ever been `GLOSSARY.md`, so there is no legacy name to migrate; `pull-repos.sh` clones in full, no `--depth 1`, so a recorded baseline commit stays reachable (F-11); asks `docs.home` and `docs.kept-current-by`, and `baseline.kept-current-by` as `spec` or `docs` (F-11) |
| write-code/code-review | skills/engineering/code-review | adapted | spec axis reads the feature's generated spec and test-plan cases; a spec deviation is settled by the shared findings policy (`pipeline-rules/FINDINGS.md`): fix when the spec is right and the fix is certain, else a decision ticket with origin `build`; added an `argument-hint` to the frontmatter (F-08); on a frozen feature it asks the frozen question first; otherwise byte-equal |

## Own skills, no upstream counterpart

`pipeline-rules`, `check`, `spec-review`, `collect`, `spec-test`, `publish`, `user-docs`, `baseline`, `auto-build`

## Looked at upstream, not taken

| Upstream skill | Reason |
|---|---|
| `productivity/teach` | multi-session learning with its own mission and lesson store: no pipeline step invokes it, it fails the one-job rule, and it is a second knowledge store against core rule 1 |
| `productivity/grill-me` | one line that calls `grilling`; `/grilling` can be started directly, so it adds nothing here |
| `in-progress/`: loop-me, claude-handoff, chief-of-staff, software-factory, perfect-docs, writing-beats, writing-fragments, writing-shape, setup-ts-deep-modules | outside a product pipeline, bound to one harness, or unfinished upstream; two ideas were taken: a lint pass over the knowledge (in `check`) and "one home per fact, checks that keep docs true" (in `baseline`) |
| `misc/`: git-guardrails-claude-code, setup-pre-commit, migrate-to-shoehorn, scaffold-exercises | frozen upstream, or personal tooling |
| Upstream commits `26fa27a` (AGENTS.md as instructions file), `7dd7987` (README pinned install) | repo meta, touch no copied skill; skipped when moving Synced to `dc4eb4d` |
| Upstream's decision records in `docs/adr`, deleted when reversed | here every decision keeps its entry in the feature's `reasons.md`, superseded ones included |
| Decision tickets and the map inside the issue tracker | spec work stays in files; the tracker is inbox for ideas, home of implementation tickets and copy of the spec |
