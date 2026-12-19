---
name: to-spec
description: "Regenerate a feature's spec, its interaction spec when the map requires one, and its changelog entry when due, from the records: no interview, just synthesis of what is already decided. Use when the user wants the spec written or refreshed after decisions changed."
disable-model-invocation: true
argument-hint: '[F-12]'
---

This skill takes a feature's records and produces its spec. Do NOT interview the user; just synthesize what is on record. The conversation is not a source: something said but not recorded is not in the spec. The one exception: a changelog line the rules require and the records lack (step 6).

Invoked with a feature id: `/to-spec F-12`; any text after the id is not a source and is not read as a decision. No id: [../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md), "Which feature is meant". An id with no folder `features/<band>/<ID>/` → name the id, say nothing was written, stop.

```mermaid
flowchart LR
    R["records"] --> F{"frozen?"}
    F -->|"yes, no yes to the frozen question"| X["stop"]
    F -->|"no, or yes"| S["spec, and interaction spec when required,<br/>regenerated in full"]
    S --> Q{"changelog due?"}
    Q -->|yes| C["changelog entry"]
    Q -->|no| K
    C --> K["check quality, findings filed"]
    K --> N["next step"]
```

## Process

1. **Check the feature.** Read the profile ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md)) and the map.
   - No map → say that `/wayfinder` charts one, and stop
   - `Frozen:` line, frozen header on the spec and on every required interaction spec file → ask the one frozen question ([../wayfinder/STATE.md](../wayfinder/STATE.md), "The frozen rule"); no yes → stop; yes → regenerate and record the override; the changelog follows step 5 as for any run
   - `Frozen:` line, frozen header missing on the spec or on a required interaction spec file → the one last run: regenerate with the frozen header, write no changelog entry
   - `Spec weight:` and `Interaction spec:` decide what is written: [SPEC-RULES.md](SPEC-RULES.md), "Spec weight" and "Interaction spec"

2. **Keep the previous files.** Read the `Generated` stamp of the previous spec and keep the previous text of the spec and of each interaction spec file. They are compared in step 6, never used as a source. No previous spec → no stamp.

3. **Read the records.** These are the only sources:
   - `map.md`: Destination and header lines; not Notes
   - `reasons.md`: the active entries; a superseded entry is read only to name what a decision replaced
   - Decision tickets with `Status: resolved`: the Answer parts with an active decision id, and the `### Facts` bullets
     - Which id is active: "Superseding" in [../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md) and "Header lines" in [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md)
     - A fact with a later `Corrects <NN>:` bullet is read in its newest form
     - A no-reason marker bullet tells a marked decision from an unmarked one; it is never rendered ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Facts")
   - Decision tickets with `Status: out-of-scope`: only an Answer part with an active decision id (a known gap, tagged `· known gap`)
   - `out-of-scope.md`: every entry
   - `GLOSSARY.md`, and the rule files of the decisions' topics, found as [../domain-modeling/CONTEXT-LOOKUP.md](../domain-modeling/CONTEXT-LOOKUP.md) finds them; its other tiers are not sources here
   - `rules/spec.md`, when the repo has it: read on every run (SPEC-RULES.md, "Team rules")
   - Not sources: open or claimed decision tickets (only counted for the header line), Not yet specified, `material/`, the map's Notes, the previous spec
   - Then test the weight: a decision that touches the always-`full` list of SPEC-RULES.md, "Spec weight", and a map saying `light` → write `full`, name the cause in one line

4. **Write the spec** to `features/<band>/<ID>/<ID>-spec.md`, by [SPEC-TEMPLATE.md](SPEC-TEMPLATE.md), [SPEC-RULES.md](SPEC-RULES.md) and the team's `rules/spec.md`. Regenerate the whole file; a section is never patched.
   - The `Generated` stamp: SPEC-TEMPLATE.md, "Spec timestamp"
   - Decisions become Behaviour rules; facts appear under Assumptions only
   - Open or claimed decision tickets → the header line `Built from N of M decisions` (SPEC-RULES.md)
   - **Interaction spec**, when the map says `Interaction spec: required` and the weight is `full`: one file, or one file per page, `features/<band>/<ID>/<ID>-interaction.md`, by [INTERACTION-TEMPLATE.md](INTERACTION-TEMPLATE.md), in this run
   - A file the map no longer calls for is deleted
   - Check what was written: each file exists, its first lines hold the header and the stamp, and no file the map does not call for is left. A failure stops the run and the report names it

5. **Write the changelog entry**, when due: [../pipeline-rules/CHANGELOG-RULES.md](../pipeline-rules/CHANGELOG-RULES.md) says when, which candidates and how. One entry per run, compared against the files kept in step 2.
   - Create `CHANGELOG.md` lazily, with the heading `# Changelog — <ID>`
   - A line the rules require is not on record → ask the PM for exactly what is missing; this is the one question the skill asks
   - Check what was written: the entry heading holds the spec's stamp and every candidate has its line. A failure stops the run and the report names it

6. **Check the result.** Run `check quality <ID>` through the Skill tool, in a fresh read-only sub-agent ([../check/SKILL.md](../check/SKILL.md), "Fresh reader"). It files its findings as decision tickets; the run stops there ([../pipeline-rules/FINDINGS.md](../pipeline-rules/FINDINGS.md)). Decisions with no `reasons.md` entry and no marker are rendered and named in the report.

7. **Present.** Show the spec, the interaction spec, the changelog entry and the filed decision tickets by number and title. Name the weight cause of step 3 here. A change wanted is a decision ticket: `/wayfinder <ID>` files it, `/grill-with-docs <ID>` resolves it.

## Next step

End with the next step: [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step". A stop ends with it too.
