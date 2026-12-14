# Layout

```
CLAUDE.md                       rules for every session; setup adds its `## Agent skills` block
.claude/                        optional workspace defaults and settings; installed plugins supply the skills and guards
repos/                          optional: code checkouts, git-ignored
pipeline.yaml                   the profile
GLOSSARY.md                     terms only
GLOSSARY-MAP.md                 only with several contexts: product parts, or one per code repo
glossary/<context>/GLOSSARY.md  one per context of the map; for multi-repo <context> is the repo name
repos.txt                       code repos: name, clone URL, branch; cloned by scripts/pull-repos.sh
.mcp.json                       MCP servers, e.g. atlassian; secrets as ${VAR} only
.env.example                    only with Atlassian: secret names; the filled copy stays out of git
scripts/                        install-deps.sh, pull-repos.sh; start.sh only with Atlassian
ideas/NNNN-<slug>.md            one file per idea
.out-of-scope/<concept>.md      declined concepts, with prior requests
rules/<topic>.md                product rules across features, each with reason and sources
rules/spec.md                   optional: the team's own spec rules, see ../to-spec/SPEC-RULES.md
baseline/<product>/             optional: shipped behaviour, every fact with its source
features/<ID>/
  <ID>-spec.md                  generated; never edited by hand
  <ID>-interaction.md           generated with the spec, only when the map requires it; several pages: <ID>-interaction-<page>.md
  CHANGELOG.md                  generated entries
  map.md                        index: State, Destination, Notes, Decisions so far, Not yet specified
  reasons.md                    one entry per decision: title, reason, status, topics, targets, link
  out-of-scope.md               every exclusion of this feature, with its reason
  tickets/NN-<slug>.md          decision tickets
  issues/NN-<slug>.md           implementation tickets, only with the local issue tracker
  tests/test-plan.md            from the spec alone
  tests/test-run-N.md           verdict per test, never overwritten
  user-docs/<audience>.md       user documentation, one per audience of the profile; written from the spec, completed by the PM
  prototypes/
  material/                     briefs, research findings, questionnaires, handoffs, review files, check run records, collect log, catch-up snapshots
  .layout-version               one integer: the layout this folder was last brought up to, see `maintain`
docs/agents/                    setup output: issue-tracker.md, triage-labels.md, domain.md, publish.md
```

- Nothing else at the top of a feature folder; anything unlisted goes to `material/`
- Links inside these files are relative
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
| baseline files, evidence tags, `sources.md` | `../baseline/BASELINE-FORMAT.md` | `baseline` |
| user documentation | `../user-docs/DOC-TEMPLATE.md`, `../user-docs/AUDIENCES.md` | `user-docs` |
| filing a finding as a decision ticket | `../wayfinder/FILING.md` | `wayfinder` |
