# Knowledge lint

Across the whole repo: do the records still agree with each other.

Read: every `features/*/*/map.md`, `reasons.md`, `out-of-scope.md` and `tickets/<band>/`; `rules/` and `GLOSSARY.md` at the docs home ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "Docs"), the glossary with its Retired terms (and `GLOSSARY-MAP.md` with every glossary it lists); `ideas/open/`, `ideas/closed/`; `tech-documentation/` when the profile uses one. `<band>`: [../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md); a file named here that does not exist (`GLOSSARY-MAP.md` exists only with several contexts) is skipped. Formats: `../wayfinder/`, `../domain-modeling/`, `../triage/IDEA-FORMAT.md`.

## Groups

### contradiction

| Between | Finding when |
|---|---|
| Two active decisions | they state opposite behaviour for the same thing, and neither entry has `supersedes` or `Deviates:` for the other |
| An active decision and a product rule | the decision goes against the rule without a `Deviates:` line |
| A product rule and the tech-documentation | the rule states what the shipped behaviour does not do |

- Candidates: active entries sharing a topic (`../domain-modeling/CONTEXT-LOOKUP.md` → Finding entries); read the decision ticket's Answer before calling a contradiction

### orphan

| Orphan | Found by |
|---|---|
| `reasons.md` entry without a decision ticket | its `source:` names no existing file, or the Answer has no heading with that id |
| Decision ticket resolved without entry and without a no-reason marker | `Status: resolved`, an id in the Answer, no such id in `reasons.md`, and no `- D-{n}: no reason recorded — …` marker bullet for that id under `### Facts` (a marked id is complete without an entry: no finding) |
| Resolved decision ticket missing from the map | no line under Decisions so far |
| Idea `selected` without feature | `Status: selected`, no `Picked up by:` and no feature's map lists the idea in `Ideas:`; or the feature folder named is missing |
| Idea related to a missing feature | `Related to:` names a feature id without a folder in `features/<band>/` |
| Map line pointing nowhere | a link, `Ideas:` or `Depends on:` target that does not exist |
| `out-of-scope.md` entry `deferred →` an idea that does not exist | link target missing |

### overtaken

| Claim | Found by |
|---|---|
| Rule whose source decisions are all superseded | every id under `Source:` is `superseded by` in its `reasons.md` |
| `Rule:` line pointing at a retired or missing section | follow the link; retired = the section is marked `(retired {date})` ([../domain-modeling/RULE-FORMAT.md](../domain-modeling/RULE-FORMAT.md)) |
| Glossary term no longer used | the term appears in no spec, decision ticket, rule or idea |
| Same term, two meanings, no cross-reference | two context glossaries define a term differently and neither names the other |
| Map out of step | a context in `GLOSSARY-MAP.md` names a repo missing from `repos.txt`, or a repo in `repos.txt` has no context (multi-repo) |

### format

| Record | Finding when |
|---|---|
| `reasons.md` heading | an `## D-{n}` heading lacks the status (`— active`, `— superseded by D-x`, `— superseded by F-ID D-x`), or the status is anything else; the optional `· core` follows the status |
| `reasons.md` topic `rounds` | a `topics:` list names `rounds` (the round entity is retired; use the topic of the thing decided) |
| Rule with no source link back | a `rules/<topic>.md` section's `Source:` names a decision whose entry has no `Rule:` line pointing at that section |
| Entry `Rule:` with no rule | an entry's `Rule:` link names a rules file or section that does not exist (a decision that only follows the rule is no `Source:`, so a section not listing it is no finding) |
| Rule section without bookkeeping | a section lacks `Reason:`, `Source:` or `Since:`; or a rule change (old to new) kept the old `Source:` and added no new id, or left `Since:` unchanged |
| `out-of-scope.md` kind | a `kind:` is anything but `not done` or `deferred → <idea>`; the `<idea>` must be a link target that exists (see the orphan group) |

- Formats: `../domain-modeling/REASONS-FORMAT.md`, `../domain-modeling/RULE-FORMAT.md`, `../domain-modeling/OUT-OF-SCOPE-FORMAT.md`
- Frozen features' records are read; a hit there goes to the list reported to the PM, marked frozen, unless the PM repairs it or states an exception per hit
- Repair: a decision ticket of `Type: task` per feature (heading status, topic, kind) or per rule file (bookkeeping); `core` marks and `targets:` are optional and are not findings

### copies

| Copy | Found by |
|---|---|
| Rule body restated in a skill | `python3 ../pipeline-rules/scripts/compare_copies.py restated`: the same rule sentence in the files of two skills; the one owner keeps the body, the other links to it |
| `ask-matt` out of step with the skills | `python3 ../pipeline-rules/scripts/compare_copies.py ask-matt`, run when a skill is added, renamed or removed (upstream rule: re-sync `ask-matt` when a skill changes) |
| `status.py` defaults against `PROFILE.md` | `python3 ../pipeline-rules/scripts/compare_copies.py profile-defaults` |
| Generated `docs/agents/` against its templates | `python3 ../pipeline-rules/scripts/compare_copies.py docs-agents --root <repo root>` |

- Each line the script prints is one finding; a restatement in a repo-wide lint goes to the list reported to the PM

### retired

| Retired | Found by |
|---|---|
| Retired term in a current record | a line of a map, decision ticket, `reasons.md`, `out-of-scope.md`, rule, idea or tech-documentation matches a row of Retired terms in the glossary |
| Ambiguous term in a current record | a line of a map, decision ticket, `reasons.md`, `out-of-scope.md`, rule, idea or tech-documentation uses a term that the glossary lists under Flagged ambiguities in its banned sense: the sense the glossary bans, as the glossary words it |

- Not a finding: frozen features' records; the legacy-ignore lines listed in Retired terms (`Round:`, `## Rounds`, `Gate: passed`, `Catch-up:`); changelog entries already written
- Repair: reword the line; a repair with nothing to decide is a decision ticket of `Type: task`

## Where a finding goes

| Finding | Goes to |
|---|---|
| About one feature | a decision ticket there |
| Contradiction between two features' decisions | a decision ticket on the feature with the newer entry, linking the other |
| Decision against a rule | a decision ticket on the decision's feature |
| Repo-wide: format hits in a frozen feature, rule against tech-documentation, overtaken rule, unused term, retired term, idea without feature, idea related to a missing feature | the list reported to the PM |
| About a frozen feature | the list reported to the PM, marked frozen |

- A repair with nothing to decide (a dead link, a missing map line) is a decision ticket of `Type: task`

## Report

- Per feature: findings and the decision tickets they became
- Then the repo-wide list: one line per finding, with the file and what the PM could do about it

## Completion criterion

Every row of every group was checked against every feature, rule file, glossary and idea; every finding names both sides by file and id.
