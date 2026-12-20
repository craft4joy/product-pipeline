# Layout

```
CLAUDE.md                       rules for every session; setup adds its `## Agent skills` block
.claude/                        workspace settings and the hooks setup writes (`hooks/`: git guard, secrets guard); installed plugins supply the skills only
repos/                          optional: code checkouts, git-ignored
opencode.jsonc                  OpenCode config: plugin entries
pipeline.yaml                   the profile
GLOSSARY.md                     terms only; at the docs home (`PROFILE.md`, "Docs")
GLOSSARY-MAP.md                 only with several contexts: product parts, or one per code repo
glossary/<context>/GLOSSARY.md  one per context of the map; for multi-repo <context> is the repo name
repos.txt                       code repos: name, clone URL, branch; cloned by scripts/pull-repos.sh
.mcp.json                       MCP servers, e.g. atlassian; secrets as ${VAR} only
.env.example                    only with Atlassian: secret names; the filled copy stays out of git
scripts/                        install-deps.sh, pull-repos.sh; start.sh only with Atlassian
ideas/open/NNNN-<slug>.md       one file per idea
ideas/closed/NNNN-<slug>.md     one file per idea
.out-of-scope/<concept>.md      declined concepts, with prior requests
rules/<topic>.md                product rules across features, each with reason and sources; at the docs home
rules/spec.md                   optional: the team's own spec rules, see ../to-spec/SPEC-RULES.md
tech-documentation/<product>/             optional: shipped behaviour, every fact with its source; with `tech-documentation.home: code-repo` it is `docs/tech-documentation/` in the code repo instead
features/<band>/<ID>/            band from State: open/ before the truth-handover state, closed/ from it on
  <ID>-spec.md                  generated; never edited by hand
  <ID>-interaction.md           generated with the spec, only when the map requires it; several pages: <ID>-interaction-<page>.md
  CHANGELOG.md                  generated entries
  map.md                        index: State, Destination, Notes, Decisions so far, Not yet specified
  reasons.md                    one entry per decision with a PM-given reason: title, reason, status, topics, targets, link
  out-of-scope.md               every exclusion of this feature, with its reason
  tickets/<band>/NN-<slug>.md   decision tickets
  implementation-ticket/<band>/NN-<slug>.md  implementation tickets, only with the local issue tracker
  tests/test-plan.md            from the spec alone
  tests/test-run-N.md           verdict per test, never overwritten
  user-docs/<audience>.md       user documentation, one per audience of the profile; written from the spec, completed by the PM
  prototypes/
  material/                     briefs, research findings, questionnaires, handoffs, review files, check run records, collect log, catch-up snapshots
docs/                           with `docs.home: code-repo`: in the `write-code.repo` checkout, not here; see "Permanent and temporary"
docs/agents/                    setup output, only the files the profile uses: issue-tracker.md, domain.md always; triage-labels.md with an issue tracker other than local; publish.md with `publish.wiki: on`
```

## Permanent and temporary

- Permanent: what outlives a feature and describes the product as it is. The product spec or tech-documentation, the product rules (`rules/`), the glossary, the coding standards, the concept. Its home is `docs.home` of the profile (`PROFILE.md`, "Docs"): `docs/` of the code repo or the workspace; whoever `docs.kept-current-by` names keeps it current
- Temporary: the feature's own records and renderings. Feature specs, interaction specs, decision tickets and implementation tickets, maps, reasons and out-of-scope lists of a feature, test plans and runs, material. They are the means to a change and go stale on purpose once the feature is frozen
- `rules/` stays one folder, at the docs home with the glossary and the tech-documentation (`PROFILE.md`, "Docs", paths at the docs home): rules on changing the pipeline are product rules where the product is the pipeline

## Rules of the layout

- Nothing else at the top of a feature folder; anything unlisted goes to `material/`
- Links inside these files are relative
- No feature in play: nothing is written into a feature folder. `research` saves where the workspace keeps such notes; a handoff goes to the temporary directory of the OS
- Formats and their owners:

| File | Format | Owner skill |
|---|---|---|
| `map.md`, decision ticket | `../wayfinder/MAP-FORMAT.md`, `../wayfinder/TICKET-FORMAT.md` | `wayfinder` |
| `reasons.md`, feature `out-of-scope.md`, `rules/` | `../domain-modeling/REASONS-FORMAT.md`, `OUT-OF-SCOPE-FORMAT.md`, `RULE-FORMAT.md` | `domain-modeling` |
| `GLOSSARY.md` | `../domain-modeling/GLOSSARY-FORMAT.md` | `domain-modeling` |
| idea, `.out-of-scope/` | `../triage/IDEA-FORMAT.md`, `../triage/OUT-OF-SCOPE.md` | `triage` |
| spec, interaction spec, `CHANGELOG.md` | `../to-spec/SPEC-TEMPLATE.md`, `../to-spec/INTERACTION-TEMPLATE.md`, rules for both in `../to-spec/SPEC-RULES.md`, `CHANGELOG-RULES.md` here | `to-spec` |
| catch-up of a feature | `../wayfinder/CATCH-UP.md` | `wayfinder` |
| implementation ticket | `../to-tickets/SKILL.md` | `to-tickets` |
| test plan, test run | `../spec-test/TEST-PLAN-FORMAT.md`, `TEST-RUN-FORMAT.md` | `spec-test` |
| review file | `../spec-review/REVIEW-FILE-FORMAT.md` | `spec-review` |
| check run record | `../check/RUN-RECORD.md` | `check` |
| collect log | `../collect/COLLECT-LOG-FORMAT.md` | `collect` |
| tech-documentation files, evidence tags, `sources.md` | `../documentation/DOCUMENTATION-FORMAT.md` | `documentation` |
| user documentation | `../user-docs/DOC-TEMPLATE.md`, `../user-docs/AUDIENCES.md` | `user-docs` |
| filing a finding as a decision ticket | `../wayfinder/FILING.md` | `wayfinder` |

## Band moves

The one rule for every move between `open/` and `closed/`, of a feature folder, a decision ticket, an implementation ticket or an idea. Skills name their band table and link here; none restates the steps.

- Bands:
  - Feature: `open/` for every state before the profile's `truth-handover` state; `closed/` for the `truth-handover` state itself. The whole folder `features/open/<ID>/` moves to `features/closed/<ID>/` and back
  - Decision ticket: `tickets/open/` for `open`, `claimed`; `tickets/closed/` for `resolved`, `out-of-scope`
  - Implementation ticket (local tracker): `implementation-ticket/open/` for `open`, `claimed`; `implementation-ticket/closed/` for `done`
  - Idea: `ideas/open/` for `needs-triage`, `needs-info`, `ready`; `ideas/closed/` for `selected`, `wontfix`, `already-exists`, `merged`
- A write that crosses a band moves the file or folder in the same operation as the write. A write inside a band, and a claim, does not move it. Moving back to an earlier state inside the same band does not move it
- A band folder is created when its first entry arrives and removed when its last entry leaves; the mover removes the empty ones (`tickets/open/`, `implementation-ticket/open/`, the old feature folder) and any flat leftover, a file directly in `tickets/` or `implementation-ticket/` without a band folder, in the same operation
- On a move, in the same operation, recompute:
  - every inbound relative link pointing into the moved file or tree, the map's Decisions so far line included
  - every outbound relative link of the moved files, for the new location
  - the correct relative path from linking file to target file, never a textual prefix swap
- After the move, `python3 ../ask-matt/scripts/status.py links [<ID>]` from the repo root lists what could not be rewritten: links that do not resolve, empty band folders, flat leftovers. The script reads and reports, it never writes; the mover shows the list and fixes what is not frozen
- Fix-on-next-touch: an entry reported as a band mismatch moves to its derived band, links recomputed, before other work on it
- A link that points into a frozen feature now in `closed/` uses the `closed/` path; the frozen feature is not edited to repair it, and a link that cannot resolve is dropped from the file that holds it, not mended in the frozen one
