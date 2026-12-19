---
name: publish
description: Keep the outward copy of a feature's spec in step - one spec issue in the issue tracker, optionally a wiki page - after the spec was regenerated. Use when the PM asks to publish or update the spec copy for people outside the repo, or after `to-spec` regenerated a spec and the profile has publishing on.
disable-model-invocation: true
argument-hint: '[F-12]'
---

# Publish

The outward copy of a feature. The generated file `features/<band>/<ID>/<ID>-spec.md` stays the home, together with the feature's interaction spec files when it has them (`../to-spec/INTERACTION-TEMPLATE.md`); the spec issue and the wiki page are copies for people who do not read the repo.

- One of the outward writers (`../pipeline-rules/SKILL.md`); the only skill that writes the spec outside the repo
- Push only: never reads decisions, comments or states back from the issue tracker; that is `collect`
- Run after every `to-spec` regeneration; `/publish F-12`. No id given: [../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md), "Which feature is meant"; unattended, a step that needs the PM's yes stops and reports ("Unattended runs", same file)

## 1. Preconditions

Read the profile (`../pipeline-rules/PROFILE.md`). Each line that fails: say which, and stop; the stop still ends with the next-step line (step 6).

- `publish.spec-issue` or `publish.wiki` is `on`; both `off` → nothing to publish, `/setup-product-pipeline` switches it on
- `publish.spec-issue: on` needs an `issue-tracker` other than `local` and `docs/agents/issue-tracker.md`
- `publish.wiki: on` needs `docs/agents/publish.md`, the prose workflow for the wiki
- Access works: read the spec issue, or list one issue, through the workflow file. No access → name the missing piece; call the Skill tool with "wizard" when a human has to provide it
- `publish.repo-url` is set; not set → say so, ask the PM for the base URL and tell them to add it to the profile (the skill never writes the profile, and never derives the URL from `origin`) (`../pipeline-rules/PROFILE.md`), and stop. Without it the Home link and the rewritten links cannot be built
- `features/<band>/<ID>/<ID>-spec.md` exists
- The spec is not behind its records ([../wayfinder/STATE.md](../wayfinder/STATE.md), "Rules owned here", "Resolved newer than the spec"); otherwise say "the spec is behind its records, run `/to-spec <ID>` first" and ask whether to publish anyway; publish only on a yes. That yes answers the ask of step 3 too, which is then not repeated
- Every interaction spec file carries the same `Generated` string as the spec; one that differs, or one the map calls for and that is missing → the same message, and stop

## 2. Compose

Nothing is written to the spec file.

- **Interaction spec**: published with the spec, never alone: each file in full, without the first line above, below the spec in the same body, in the order of the map's `Interaction spec:` line
- **Body**: the spec file in full, changed only by the link rewrite below, under one first line added only in the copy:
  `Home of this spec: <publish.repo-url>/features/<band>/<ID>/<ID>-spec.md. This copy is replaced on every change; comment here, edit there.`
- **Title**: `Spec <ID>: <feature title>`, from the map's first line
- **Comment**: the newest entry of `features/<band>/<ID>/CHANGELOG.md`, verbatim, when it is newer than the map's `Last published:` date (read it in this step, before step 5 replaces it); the last comment on the copy whose first line is the marker line of step 4 is the cross-check, and a mismatch is reported and the map's date wins No new entry (see `../pipeline-rules/CHANGELOG-RULES.md` for when one is written) → no comment
- Relative links in the body (spec and interaction spec files): rewritten to links under `publish.repo-url`, so they resolve from the copy; nothing else in the body changes
- A frozen feature (map has `Frozen:`): the one frozen question first, [../wayfinder/STATE.md](../wayfinder/STATE.md), "The frozen rule"; the one last publish with the spec's "true as of" header is part of the handover

## 3. Show old → new, ask

Read the current copy and compare it with the composed body.

- First run: "creates spec issue `<title>`", plus the section headings of the spec
- Later runs: per changed section, one line old → new; the changelog entry that will be posted
- Copy equals the composed body → say "already in step" and stop
- The copy was edited outside (it differs from the composed body in a passage the spec file has not changed since the map's `Last published:` date, by `git log`; no `Last published:` line → every difference counts, and the report says the base is missing) → show the foreign edit; it will be overwritten; offer to take it to `collect` first
- Ask once: publish, or not. No write before the yes; "and publish" in the request is not that yes, it comes after this summary

## 4. Write

Operations by their names in `docs/agents/issue-tracker.md` → "Spec issue".

**Spec issue** (`publish.spec-issue: on`)

- Map has no `Spec issue:` header line → create the issue, then add `Spec issue: <id or URL>` to the map's header lines; created once per feature, never a second one
- Map has the line → replace the body of that issue
- Labels, parent links and state of the issue: as the workflow file says; nothing beyond it

**Wiki page** (`publish.wiki: on`)

- Follow `docs/agents/publish.md` step by step: where the page lives, how it is created, how its body is replaced
- Map has no `Wiki page:` header line → create the page, then add `Wiki page: <id or URL>` to the map
- Replace the page body with the same composed body; the changelog goes where the workflow says (a child page, a section, or not at all)
- Where the workflow gives the interaction spec a page of its own, it goes there instead of into the body, replaced in the same run

## 5. Check what was written

Read each copy back and compare it with the composed body, ignoring the tracker's own storage format; check the map's `Spec issue:` / `Wiki page:` line where this run added one. A difference or a missing line: stop and report which copy and what differs; no report of success. Then write the map's `Last published: <system date> · <Generated string of the spec>` line (replace the one there); only after the check passed. Then post the composed comment (see Compose), first line `> *Changelog entry, generated from the feature's records.*`; wiki: where the workflow says.

## 6. Report

- What was written, with links; what was skipped and the reason
- A write that failed halfway: say what is in which state; the next run compares again, so re-running is safe
- Last line, the next step: [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step"

## Never

- Anything else from the feature folder: map, decision tickets, `reasons.md`, `out-of-scope.md`, tests, material stay in the repo
- A spec edited to fit the copy; the copy follows the file
- Publishing unasked from another skill: other skills end with "run `/publish <ID>`" when the profile has it on
