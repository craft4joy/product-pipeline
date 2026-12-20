# Context lookup

Run before a question is put to the PM, per topic the question touches. The single definition; `grill-with-docs`, `to-spec`, `wayfinder`, `check` and `triage` all use this one.

## Order

Higher tiers first.

1. **Glossary** — `GLOSSARY.md` at the docs home ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "Docs"); with `GLOSSARY-MAP.md`, the glossary of every context the question touches, the shared one, each touched repo's own glossary, and the relationships between them ([GLOSSARY-FORMAT.md](./GLOSSARY-FORMAT.md), "Which glossary to read")
2. **Product rules** — `rules/README.md` at the docs home ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "Docs"), then every rule file whose topic matches
3. **This feature** — `map.md`, `reasons.md` (active entries), `out-of-scope.md`, open decision tickets, `material/`; plus the no-reason markers of resolved Answers (below)
4. **Its ideas** — the idea files in the map's `Ideas:` line: original wording, demand, targets
5. **Features it depends on** — active entries with a matching topic in the `reasons.md` of every feature in the map's `Depends on:` line; all of them
6. **Core, same targets** — `active · core` entries in other features whose targets overlap this feature's
7. **Topic precedents** — newest active entries with a matching topic from any other feature
8. **Tech-documentation** — `tech-documentation/` at the docs home ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "Docs"), when the profile uses one: what ships today

- Tiers 1, 2 and 8 are read at the docs home, never at the workspace root when the docs home is the code repo; a file absent there is skipped silently
- Tiers 6 and 7 together: at most 5 entries per topic; tier 6 (core, overlapping targets) comes first and is never cut by tier 7
- Neighbours are found by more than a topic's spelling: besides the topic match, an entry is offered when it shares a target with this feature, or when its title or reason shares at least two significant words with the question being put (grep the question's key words over `reasons.md` titles and reasons); such entries count toward the cap of their topic, or toward a cap of 5 in all when they have none
- A superseded or overtaken decision is shown with its status and its successor, never as active, and never offered as the recommended answer
  - Status is read from the entry heading (`superseded by D-x`) and, for a decision whose feature is frozen, from the `Supersedes:` headers of later features' decision tickets (`grep -rn "^Supersedes:" features/*/*/tickets/*/*.md`, claims qualified `F-01 D-02`); the frozen feature itself is not changed (`../wayfinder/STATE.md`, "The frozen rule")
  - A decision claimed by a `Supersedes:` line is superseded by that decision ticket's decision even where its own entry heading still says `active`
- Every feature counts, frozen or not; a reason can hold either way
- To read what an entry decided, follow its `source:` to the decision ticket's Answer
- A no-reason marker in a resolved Answer (marker per [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Facts") is on record for that decision's reason: the decision stands in that Answer, and its reason is not asked again; follow the marker's file to the Answer for what was decided

## Finding entries

```bash
# active entries on a topic, across features
grep -l "topics:.*billing" features/*/*/reasons.md
grep -h -B1 "topics:.*billing" features/*/*/reasons.md | grep "^## D-" | grep -v "superseded"

# core entries
grep -h "^## D-.*active · core" features/*/*/reasons.md

# features sharing a target
grep -l "^Targets:.*product-part: B" features/*/*/map.md

# decisions superseded from another feature (frozen ones carry no heading change)
grep -rn "^Supersedes:" features/*/*/tickets/*/*.md

# no-reason markers in resolved Answers (a marked id's reason is settled, entry or no entry)
grep -rn "no reason recorded" features/*/*/tickets/*/*.md
```

## What to do with what is found

| Found | Then |
|---|---|
| The question is already answered on record | do not ask it; show the answer with its source |
| A no-reason marker for the decision in question | the marker is the on-record answer for its reason: do not ask the reason again; show the decision from its Answer with the marker as source |
| A new decision with no marker on record | its reason is asked the first time, before moving on |
| A precedent on the same topic | make it the recommended answer and state its reason; a superseded one is shown with its successor instead |
| A rule that applies | recommend what the rule says; an answer against it follows RULE-FORMAT.md → contradiction |
| A fact in the tech-documentation that the PM's statement contradicts | surface it at once: "the tech-documentation says X; does this feature change that?" |
| A term used against the glossary | call it out and settle the term first |
| Nothing | ask the question open, still with a recommended answer |

A fact that none of the tiers holds is looked up (code, a `research` agent), never asked.
