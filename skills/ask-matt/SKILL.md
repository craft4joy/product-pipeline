---
name: ask-matt
description: Router over the skills of the product pipeline, plus the derived status. Use when you ask which skill or flow fits your situation, or where a feature stands and what is still to do.
argument-hint: '[F-12 | status <target> | <what you''re trying to do>]'
disable-model-invocation: true
---

# Ask Matt

You don't remember every skill, so ask.

The profile keys named below (`build-state`, `write-code`, `deferred-outcome`, the defaults) are defined in [../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md).

Before stating what a skill does or recommending a step be skipped, read that skill's SKILL.md: the summaries here are for orientation only.

- `/ask-matt F-12`, or "what's next / what's open" for a feature → [Status](#status)
- `/ask-matt status`, optionally with a target ("status for customer Acme") → [Status](#status) of everything
- Anything else → find the flow or skill below and answer from it

A **flow** is a path through the skills. Most paths run along one **main flow**, and the **side flows** merge onto it. Everything else is standalone, or a vocabulary layer that runs underneath.

## Status

Derived from the files on every call; nothing is written, nothing is remembered.

1. Run `scripts/status.py` (in this skill's folder) with `python3`, giving the script's absolute path; `--root` defaults to the current directory, which should be the workspace root (pass `--root <absolute path>` otherwise):
   - `status.py F-12`: one feature
   - `status.py next [F-12]`: one line, the next skill and its argument (the line every skill ends with)
   - `status.py move F-12 <state>`: the checks of a state move, one reminder line per failed check with what it protects and how to proceed, and the count; run by [../wayfinder/STATE.md](../wayfinder/STATE.md) before every move
   - `status.py links [F-12]`: after a band move, the relative links that do not resolve, empty band folders and flat leftovers; read-only; run by [../wayfinder/STATE.md](../wayfinder/STATE.md) at the handover
   - `status.py profile`: the coherence checks of `pipeline.yaml` (marker order and a working build, keys against the Keys table, placeholders, tracker without a remote, a key no step performs, version bump through `scripts/release-check.py` when the repo has it); the same failures show as `Note:` lines in `status`
   - `status.py status`: every feature, the ideas and the backlog; `--target "customer: Acme"` cuts by target
   - `--json` when you need to compute on the result
2. Relay the blocks it prints, as printed (state and flags, Act now, Optional, Waiting, Not derivable from the files); a block appears only when it has content, so add none. No summarising sentence, no dropped line.
3. With an `issue-tracker` other than `local` and a feature at or past `build-state`: read the states of its implementation tickets through `docs/agents/issue-tracker.md`, read-only, and add one line. Not reachable → say so.
4. Offer the first Act now command. A skill with `disable-model-invocation` is typed by the PM; any other you may start once they agree.

Every rule behind a line lives in the script; change the rule there, never in the answer. What the files cannot tell is listed as such, never guessed.

## The main flow: idea → truth handover

The diagram shows the main path only; the numbered steps below also name `/spec-test`, `/collect`, `/publish` and `/user-docs`.

States, markers and who changes the state: `../pipeline-rules/LIFECYCLE.md`.

```mermaid
flowchart LR
    I["idea"] --> T["/triage"]
    T --> W["/wayfinder"]
    W --> G["/grill-with-docs"]
    G --> S["/to-spec"]
    S --> C["/check · /spec-review"]
    C -->|findings as decision tickets| G
    S --> F["finished"]
    F --> TT["/to-tickets"]
    TT --> D["downstream"]
    D -->|decision tickets| G
    D --> H["truth handover"]
```

1. **`/triage`** runs the idea backlog: capture, verify the claim, duplicate and already-exists checks, scope and targets, polish, rank, select. A selected idea starts a feature in `/wayfinder`.
2. **`/wayfinder`** charts the feature's **map**: destination first, then **decision tickets**. It is also where every later change enters, and writes the feature's state on the PM's word; `auto-build`'s build move is the other writer ([STATE.md](../wayfinder/STATE.md)).
3. **`/grill-with-docs`** works the **frontier**: context first, then a set of questions, each with a recommended answer. Answers land in the decision ticket, reasons in `reasons.md`, terms in `GLOSSARY.md`.
4. **`/to-spec`** generates the spec from the records, and the changelog entry when the changelog rules ask for one. Run it after decision tickets are resolved; the spec is never edited by hand. With `Interaction spec: required` on the map it writes the interaction spec in the same run; the rules for both are in `../to-spec/SPEC-RULES.md`.
5. **`/check`** (its kinds: `cross-effects`, `quality`, `lint`; the first two run in a fresh read-only sub-agent) and **`/spec-review`** (a peer's remarks, anchored in the spec; due before `finished` when the profile's `peer-review` is `on`, never reminded when `off`) file their findings as decision tickets; back to step 3, where they are resolved.
6. **`/spec-test plan`** writes the test plan from the spec alone. **`/to-tickets`** cuts the finished spec into implementation tickets with **blocking edges**, each carrying the test-plan cases that cover it.
7. **Downstream**, others build. **`/collect`** harvests review comments and decisions made while building; **`/spec-test run`** gives a verdict per test, **`/spec-test change`** for one change. Each deviation is settled one way: spec is right → fix the build; build is right → a decision ticket, a regenerated spec.
8. **`/publish`** keeps the outward copy (spec issue, wiki page) in step after each regeneration, when the profile switches it on.
9. **`/user-docs`** writes the documentation for the people who use or support the feature, one document per audience of the profile, from the spec alone: `create` from `finished` on, `update` after each regeneration, until the truth handover.
10. **Truth handover**: `/wayfinder` freezes the feature; when the fold condition holds ([../pipeline-rules/LIFECYCLE.md](../pipeline-rules/LIFECYCLE.md)), `/baseline fold` carries the spec's behaviour rules into the baseline. From here a wish for the feature is a new idea.

### Context hygiene

Keep steps 2–4 in **one unbroken context window** (don't compact or clear until after `/to-spec`) so the grilling and the spec build on the same thinking. Everything a later session needs is in the files, so `/clear` between them costs nothing.

The limit on this is the **[smart zone](https://www.aihero.dev/ai-coding-dictionary/smart-zone)**: the window (~150k tokens on state-of-the-art models) within which the model still reasons sharply. If a session approaches it mid-grilling, don't push on degraded; resolve the decision ticket in hand, then take the nearest phase boundary (see Phase boundaries).

## Side flows

A starting situation that generates work, then merges onto the main flow.

- **The spec fell behind what was built, or the feature was specified outside the pipeline** → `/wayfinder catch-up <ID>`: snapshot, decision tickets fed by `/collect --all` and by `/spec-test run`, then steps 3–4. Once per feature; never publishes.
- **A team's own rules for every spec** → `rules/spec.md` in the product repo, read by `/to-spec` and `/check quality`.
- **A change after the spec exists** (a request, a review remark, a correction) → `/wayfinder` files decision tickets; then steps 3–4. A decision ticket that fails its state's gate in grilling goes to the profile's `deferred-outcome`.
- **A question needs a runnable answer** → a decision ticket of type `prototype`, resolved through **`/prototype`**; the prototype is linked from the decision ticket. Throwaway is a constraint on how the code is written, not a promise to destroy it: the answer folds into the real code, and the prototype is kept as a primary source on a throwaway branch out of main, as [../prototype/SKILL.md](../prototype/SKILL.md) rule 6 says (the profile's `git` key decides whether it commits).
- **A fact is missing** → a decision ticket of type `research`; **`/research`** reads primary sources in the background and leaves a cited file in the feature's `material/`.
- **Only someone else knows** → **`/to-questionnaire`**; what comes back enters as decision tickets.
- **An idea names a feature in work** → `/triage` routes it by the target type's `route`: a decision ticket on that map, or, when the feature is frozen, an idea linked to it.
- **A foggy thought, not yet an idea** → **`/grilling`** (see Vocabulary underneath), then `/triage` to capture it.

## Around the flow

- **`/baseline`**: optional. What the product does today, every fact with its source: `create` once, `update` as repair, `answer` for open questions, `fold` at a truth handover when the fold condition holds.
- Changing the pipeline itself happens in its own repository, outside this plugin; open an idea there.
- **`/retro`**: look back over a session and propose improvements to the agent's environment; a finding worth acting on becomes an idea.

## Only with `write-code` on and the write-code plugin

The write-code skills (the separate `product-pipeline-write-code` plugin); they run in `build-state`, except `auto-build`'s spec half (`to-spec`, `check`, `spec-test plan`), which runs while the feature is still in `specification`. With `write-code: off`, or without that plugin installed, none of them is offered.

- **`/auto-build`** drives the whole chain in one run: its spec half, the move to build, then implementation tickets, implementation and the spec test; it reports one line per step and stops for a question for the PM.
- **`/implement`** per implementation ticket, `/clear`ing context between each one; **`/implement-spec`** for the whole spec in one run, as a **task graph** on one **integration branch**.
- Either way the code is built by driving **`/tdd`** at the boundaries the test-plan cases name, and closes out with **`/code-review`**, a two-axis review (Standards + Spec); each finding, a spec deviation included, is settled by [../pipeline-rules/FINDINGS.md](../pipeline-rules/FINDINGS.md).
- **`/pr`** shapes the description of a change; **`/diagnosing-bugs`** for the bug that resists a first glance; **`/improve-codebase-architecture`** surveys restructuring candidates.
- **`/setup-pre-commit`** adds commit-time checks (Husky, lint-staged, typecheck, tests) to the code repo.

## Vocabulary underneath

Model-invoked references that run *beneath* the other skills, each the single source of truth for its vocabulary. Reach for them directly when the **words**, not the process, are the problem; or let the skills above pull them in.

- **`/pipeline-rules`**: core rules, profile keys, lifecycle and its three markers, file layout, changelog rules.
- **`/domain-modeling`**: sharpen the *domain* language, record every decision with its reason, write a product rule; it owns the context lookup. It's the active discipline `/grill-with-docs` drives.
- **`/grilling`** is the interview primitive itself: numbered sets of questions, the frontier, facts are the agent's job and decisions are yours. Started on its own it writes no files; `/grill-with-docs` is the way in for a feature.
- **`/codebase-design`** (write-code skills): the deep-module vocabulary for a module's *shape*.

## Phase boundaries

A **phase** is a chunk of work inside a session: the triage, a round of grilling, the spec review. At the **boundary** between two of them you have five options, and picking between them is the fuzziest decision in this whole map:

- **Continue**: stay put. Costs nothing, loses nothing.
- **`/clear`**: empty the window, when nothing here matters to what's next.
- **`/handoff`** writes a portable markdown file. Narrow: only for a **new harness**, a **new directory**, a **colleague**, or forking a side task **mid-phase**. What it buys is portability.
- **Subagent**: send a tightly-scoped task to its own window and get a report back.
- **`/compact`** compresses this context and seeds a fresh session with it. The **default**, at the bottom of the tree rather than the first reach.

Read [PHASE-BOUNDARIES.md](PHASE-BOUNDARIES.md) for the ordered tree: the five questions, the reasoning behind each branch, and the primary-source cost that makes **Continue** the one to rule out first. Make the decision **at** a boundary; mid-phase, continue or split the rest into subagents.

## Standalone

Off the main flow entirely.

- **`/wizard`** is for the steps only a **human** can take: credentials, access, a third-party dashboard. It generates an interactive script that walks them through. Model-invoked; `/setup-product-pipeline` reaches for it.
- **`/git-guardrails-claude-code`** is the upstream git guard: blocks pushes, hard resets and forced cleans with a hook. Model-invoked; `/setup-product-pipeline` reaches for it.
- **`/wait-what`** is the corrective for a message that didn't land: the agent re-pitches what it just said in plain language, using the `GLOSSARY.md` vocabulary.
- **`/writing-for-agents`** is the reference for writing documents agents consume: skills, AGENTS.md, pointed-at docs.

## Precondition

**`/setup-product-pipeline`**: run once per repo to write the profile (`pipeline.yaml`), the issue tracker workflow, the label strings and the doc layout. Without it every skill works with the profile defaults ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md)) and local files; the skills that need the issue tracker or code access say so and stop.

## Next step

End as [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step", says. A status answer ends with the first Act now command (step 4 of Status). A routing answer ends with one line naming the skill to start and its argument; the answer is the result.
