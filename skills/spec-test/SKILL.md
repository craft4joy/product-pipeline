---
name: spec-test
description: "Checks finished code against the tests of its spec or of the docs tree, and shows only the gaps. Use when the PM asks to check what devs built for a feature, to check a capability or the whole product against the code, which behaviours have no test, or for the missing tests."
argument-hint: "[feature ID, for example F-14] [branch, or a capability of the feature] | [capability of the product] | missing tests [capability]"
---

# Spec Test

## Overview

Says whether the finished product does what its spec says, so that nobody has to test by hand what an AI can judge by reading the code.

Start only when the PM asks for it, by the command or in their own words. The PM's start is the yes to reading the code.

## Rules

- The code repos and the docs home should have been provided to you. If not, tell the PM to run `/setup`. Then stop
- For a feature, follow [which feature](../../references/which-feature.md); inputs as [the session context](../../references/session-context.md) says
- Use the glossary's terms, and respect the docs tree and the constitution (see [the domain rules](../../references/domain.md)).
- **What to ask:** sort every open point as [the four kinds](../../references/four-kinds.md) say.
- **Constitution:** when the PM says something general about the product or how it is made, follow [entries on the spot](../../references/entries-on-the-spot.md).
- While writing: follow [refer-by-name](../../references/refer-by-name.md)
- The check only reads: it changes no code and writes nothing to the devs, so it also works for a repo you may not change. Only the missing tests, and what the PM corrects, are written, on a branch of their own
- At the end of the check of a feature: hand off as [the hand-off rules](../../references/hand-off.md) say

## What to check

- **Nothing named:** ask what to check, and name the open features whose spec is approved, a capability of the product, and the missing tests
- **A feature that devs built:** "The build of a dev team"
- **A feature with a `Repo:` line in its `build.md`:** the pipeline builds it, and that build checks itself. Say so, name the feature's next step, stop
- **A released feature:** its tests lie next to the docs tree. Say so, and do "Existing tests again" for the behaviours it changed, by the IDs in its `change.md`
- **A capability of the product, or the whole product:** "Existing tests again" in [tests for existing behaviours](../../references/missing-tests.md)
- **Which behaviours have no test:** `node <plugin>/scripts/tests.ts count <docs tree>`, and show its numbers. Nothing more
- **The missing tests,** of all or of named capabilities: [tests for existing behaviours](../../references/missing-tests.md), from "Before anything is made" on

## The build of a dev team

`<feature>` is the feature folder, `<docs tree>` the folder `docs/behaviour` in the docs home.

1. **What it needs**
   - The feature has no spec yet: say so, name `/spec-generate`. Stop
   - The last line of `progress.md` is `spec generated`, `spec reviewed` or `open questions ignored`, and the PM's words do not say that devs have the spec or built something: name what comes first, the plan step or handing the spec to the devs, and this check once the devs have delivered. Ask whether they have delivered already, and stop; after a yes go on here
   - The code is not in the workspace: say so, name `/setup`. Stop
   - No `tests.md` in the feature folder: make it first, as "Step 5: The tests" in [the spec generation](../spec-generate/SKILL.md) says
2. **The code:** `node <plugin>/scripts/spec-check.ts code <repo folder> [<branch>]` for each code repo the feature is built in. Without a branch it takes the newest state of the one that features are merged into. It prints the folder of a copy; read only there
   - A branch that is not there: the command names what there is; pass that on, and stop, also when only one of several repos lacks it
   - Look in the copies for two or three of the added, changed or removed behaviours: a new one is there, a changed one does the new thing, a removed one is gone. They hold nothing of the feature: say so in one line, ask for the right one, and stop
3. **Start:** `node <plugin>/scripts/check-costs.ts start <workspace> "check of a build" --feature <ID>`, as [what checking costs](../../references/check-costs.md) says
4. **The tests:** `node <plugin>/scripts/spec-check.ts todo <feature> <docs tree>`. It leaves out what was as expected last time. `Nothing to check.`: say so, name "check everything" as the way to check all again, and stop without a progress line
   - Only some of it, for example what the devs delivered so far: `--only "<capabilities or behaviour IDs>"`. A name that is not there: it lists what there is; pass that on, and stop
   - "Check everything": `--all`
5. **The verdicts,** as "Giving verdicts" in [the check against the spec](../../references/spec-check.md) says
6. **Save:** `node <plugin>/scripts/spec-check.ts save <feature> <docs tree> <draft>… --state "<repo>, <branch>, <commit>"`, with the same `--only` or `--all`; several repos stand in one `--state`, with `; ` between them. It names problems: give them back to the checker they come from, once; settle what is left yourself, from the code
   - An idea in the feature folder has a line `Waiting test:`, and that test is still left out of the runs in the copy: a gap for the devs. Save it for that behaviour's test as `partly`, with "switch the waiting test on again" as the suggestion
7. **The result:** `node <plugin>/scripts/spec-check.ts open <feature> <docs tree>`
8. **End:** `check-costs.ts end` with the gaps as `--changed`. Remove the copies
9. **The message,** as "What the PM reads" in [the check against the spec](../../references/spec-check.md) says, and the progress line `build checked, <n> points open, <m> with the devs`, with the two numbers `open` printed. Then stop

The PM's answer, also in a new session: "The PM decides" in [the check against the spec](../../references/spec-check.md).

## Verification

- [ ] Every test that was due has a verdict, and `save` printed no problem
- [ ] No repo changed, nothing was written to the devs, and the copies are gone
- [ ] The message holds no test ID, file name or place in the code
- [ ] The progress line holds both numbers, and the turn ended
