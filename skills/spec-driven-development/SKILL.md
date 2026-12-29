---
name: spec-driven-development
description: Capability map and module sessions of a feature. Use when a feature's broad-step result (one-pager, design doc, or `constitution-check.md` of a constitution alignment) is in its feature folder and no capability map exists yet, or when the next module of an approved capability map is due.
argument-hint: "[feature ID, for example F-14]"
---

# Spec-Driven Development

## Overview

Write a structured specification before writing any code. The spec is the shared source of truth between you and the human engineer — it defines what we're building, why, and how we'll know it's done. Code without a spec is guessing.

## When to Use

- A feature's broad-step result is saved and it has no capability map yet: Phase 0
- The capability map is approved and a module has no module file yet: Phase 1 for the next module in build order
- A decision changes while the feature is open: Phase 1 again for that module, or a new module; after the build: "In a round of changes"

**When NOT to use:** before the broad step (use `interview-me` and `idea-refine`, or `brainstorming`; a constitution alignment needs none), or to write the spec itself (use `spec-generate`).

## In the Product Pipeline

This skill runs after the broad step and before `spec-generate`. It runs Phase 0 once per feature and Phase 1 once per module; planning, tasks and implementation happen in the pipeline or with the devs.

- **Setup:** The code repos and the docs home should have been provided to you. If not, tell the PM to run `/setup`. Then stop.
- **Feature:** follow [which feature](../../references/which-feature.md).
- **Input:** the broad-step result in the feature folder (`one-pager.md`, `design.md`, or for a constitution alignment `constitution-check.md`), and the module files already written, as [the session context](../../references/session-context.md) says.
- **A constitution alignment:** the feature folder holds `constitution-check.md`. Read, before Phase 0 and before each module session, [the constitution alignment](../../references/constitution-alignment.md): it says how it starts, what the PM chooses in its module sessions, and how it ends when nothing is left.
- **Before suggesting or asking anything:** Use the glossary's terms, and respect the docs tree and the constitution (see [the domain rules](../../references/domain.md)).
- **Terms:** load the `domain-modeling` skill now, and use it whenever you argue a term with the PM.
- **What to ask:** sort every open point as [the four kinds](../../references/four-kinds.md) say.
- **Constitution:** when the PM says something general about the product or how it is made, follow [entries on the spot](../../references/entries-on-the-spot.md).
- **Spec template:** content that a spec template of the constitution asks for is an open point like every other, such as "every feature with a form has a section on data protection". Settle it in the session of the module it applies to; what applies to the whole feature, in the session of the last module. Its condition does not apply to this feature: ask nothing about it. Take the content from the PM or from what is known, never invent it.
- **Out of scope:** Read the out-of-scope list first and suggest nothing that stands on it. What the capability map or a module session leaves out goes into it, as [the out-of-scope rules](../../references/out-of-scope.md) say.
- **While writing:** follow [the spec rules](../../references/spec-rules.md) and [refer-by-name](../../references/refer-by-name.md).
- **At the end of each phase:** hand off as [the hand-off rules](../../references/hand-off.md) say.

## The Gated Workflow

In the pipeline this skill has two gated phases. Do not advance to the next phase until the current one is validated.

```
CAPABILITY MAP ──→ MODULE SESSION (one per module) ──→ spec-generate
      │                     │
      ▼                     ▼
    Human                 Human
   approves              confirms
```

### Phase 0: Scope Check

In the pipeline every feature gets a capability map, also a small one: a feature with one capability gets a map with one module, so every later step finds the same files.

**Detection.** Decompose before specifying when a single requirement bundles several independently testable capabilities:

- The requirement names distinct capabilities with their own consumers or data (e.g. identity, billing, notifications, reporting)
- Acceptance criteria cluster into groups that could ship and be verified separately
- One capability could be cut or replaced without rewriting the others' requirements

**Propose a capability map before writing any spec.** Small and reviewable — a module table plus a build order, not a project plan:

```markdown
# Capability Map: [Initiative Name]

| Module id | Responsibility | Depends on |
|---|---|---|
| identity | Accounts, sessions, SSO | — |
| billing | Plans, invoices, payments | identity |
| notifications | Email and webhook fan-out | identity |
| reporting | Usage dashboards | billing, notifications |

Build order: identity → billing, notifications → reporting
```

- **Each module names the capability or capabilities of the docs tree it changes**, or says that it adds a new one or changes no behaviour. The match is not always 1:1.

- **Stable module ids.** Kebab-case, chosen once, never renamed mid-initiative. Specs, plans, and downstream commands select work by these ids instead of guessing which spec is active.
- **Dependency direction, no cycles.** Arrows point one way. If two modules each need the other, they are one module.
- **Interfaces live at the boundary.** The map records that `billing` depends on `identity`; the contract between them belongs in the provider module's spec (see `api-and-interface-design` for designing it).

**The map is gated like every phase.** The human reviews module boundaries, dependency direction, and build order before any module spec is written. Getting the map wrong is expensive; reviewing ten lines is not.

Show the calls that matter most with the map.

**Then one module session after the other.** Save the map as `capability-map.md` in the feature folder; each module's decisions go into `modules/<module-id>.md` in the same folder. The map, not filename guessing, is the index of what exists. After saving the map, hand off: summarize it, ask whether the PM agrees, and name the first module as what you start then. Stop and wait. The PM's agreement approves the map and starts that module in this session.

### Phase 1: Module session

One module at a time, in the map's build order. Start with your assumptions and the first question; do not list what you read. Sort the open points into the four kinds, then ask the PM the questions one at a time, each with your suggested answer, until the module's behaviour is concrete. No question is left: go straight to the module file, show your assumptions with the summary, and still ask for the PM's agreement.

The list below shows only the form: your assumptions are about behaviour, and a constitution entry, the docs tree or an earlier result answers each one. What the PM already decided in this feature is not an assumption.

**Surface assumptions immediately.** Before writing any spec content, list what you're assuming:

```
ASSUMPTIONS I'M MAKING:
1. This is a web application (not native mobile)
2. Authentication uses session-based cookies (not JWT)
3. The database is PostgreSQL (based on existing Prisma schema)
4. We're targeting modern browsers only (no IE11)
→ Correct me now or I'll proceed with these.
```

Don't silently fill in ambiguous requirements. The spec's entire purpose is to surface misunderstandings *before* code gets written — assumptions are the most dangerous form of misunderstanding.

**Write the module file**, `modules/<module-id>.md`:

```markdown
# Module: [module name]

Changes: [the docs-tree capability or capabilities, "new: <name>", or "no behaviour"]

## Decisions
- [What was decided] — Reason: [why, if given] · Added value: [what it brings, if given]

## Acceptance criteria
- [Specific, testable condition]

## Open questions
- [What stays unresolved, for the PM]
```

- **A decision** is the PM's answer, with its reason and/or added value when the PM gave one; never guessed. What you settle yourself is a decision too, and ends with ` — AI's call`.
- **An exception:** a decision the PM keeps although it goes against a constitution entry ends with ` · Exception: <entry name>: <why>`.
- **A module that changes no behaviour**, for example only a colour or a coding standard, says `Changes: no behaviour`. It has decisions and acceptance criteria like every other.
- **Behavioural edge cases** a user can notice (empty input, duplicate submit, permission denied) are decisions like any other. Technical edge cases (concurrency, moving old data, failure modes, performance) stay out; they belong to the planning, in the pipeline or with the devs.
- **Behaviour only:** what the product does, in the product glossary's terms; no implementation details.

**Reframe instructions as success criteria.** When receiving vague requirements, translate them into concrete conditions:

```
REQUIREMENT: "Make the dashboard faster"

REFRAMED SUCCESS CRITERIA:
- Dashboard LCP < 2.5s on 4G connection
- Initial data load completes in < 500ms
- No layout shift during load (CLS < 0.1)
→ Are these the right targets?
```

This lets you loop, retry, and problem-solve toward a clear goal rather than guessing what "faster" means.

**Self-review the module file.** Once it is saved, run [the self-review](../../references/self-review.md) on it and fix what it finds in the module file.

**Stop after writing the module file (CRITICAL).** Once it is saved and self-reviewed:

1. Summarize it with the calls that matter most, name the new entries of the out-of-scope list, so that the PM can defer one at once, and list any Open Questions.
2. Hand off: append the progress line. Ask in your own words whether the PM agrees, and name the module you start then; after the last module, show the first choices of "Choices" in [the hand-off rules](../../references/hand-off.md) instead, unless nothing is left of a constitution alignment.
3. **STOP YOUR TURN IMMEDIATELY.** Do NOT start the next module or `spec-generate` in this turn.

Then the PM answers:

- **The PM agrees:** the module is confirmed. Start the next module in this session, without a command. After the last module, start `spec-generate` only for a number: the number is also the PM's agreement to the last module, and 2 runs `spec-ai-review` after it. An agreement without a number confirms the module and starts nothing; show the choices again.
- **The PM asks for a change:** make it in the module file, summarize, and ask again.

The PM can also start the next module in a new session.

## In a round of changes

For a change after the build, as [changes after the build](../../references/changes-after-the-build.md) says. Where this differs from Phase 1, this counts:

- Settle only the points the round leaves open; a large change gets a full session or a module of its own. Say whether it is large; the PM can decide otherwise
- Save each answer at once as a `Settled:` line in `wanted-changes.md`, not in the module file. This is the exception to saving a decision in the module file
- The sessions follow each other: no summary to agree to, no stop, no progress line. The PM's one yes covers all of them
- After the PM's yes the answers go into the module files: reopen the module a change touches, or write a new one and add its row to `capability-map.md`. Then run the self-review

## Keeping the Spec Alive

The spec is generated, never edited by hand. A change while the feature is open (review, delivery) goes into a module file as a new or changed decision, or into a new module; then `spec-generate` runs again and makes a new version.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The spec will slow us down" | A 15-minute spec prevents hours of rework. Waterfall in 15 minutes beats debugging in 15 hours. |
| "Requirements will change anyway" | That's why the spec is a living document. An outdated spec is still better than no spec. |
| "The user knows what they want" | Even clear requests have implicit assumptions. The spec surfaces those assumptions. |
| "This idea is good, I'll fold it into the current spec" | Mid-build scope growth is how V1 slips. Put it into the out-of-scope list; the PM can defer it — captured without expanding the current cycle. |
| "The spec is generated, I'll just fix this line in it" | The spec is never edited by hand. Change the decision in the module file and generate the spec again. |
| "It's one big feature; splitting it is overhead" | If acceptance criteria cluster into independently testable groups, a monolithic spec forces every downstream task to reason over the whole contract. A ten-line capability map is the cheap alternative. |
| "I'll decompose during planning" | Planning slices tasks within a spec. By then the oversized artifact already exists — module boundaries and dependency direction must be decided before the spec is written, not after. |

## Red Flags

- Skipping the spec because "it's obvious what to build"
- Writing a module file and starting the next module before the PM agreed, or starting `spec-generate` without a number from the PM
- One spec whose requirements span several independently testable capabilities

## Verification

Before handing off, confirm:

- [ ] Phase 0: every module names the docs-tree capability or capabilities it changes, or the new one it adds, or says that it changes no behaviour
- [ ] Phase 0: the PM approved the capability map before any module session
- [ ] Phase 1: every decision has the reason and/or added value the PM gave, and none that was guessed
- [ ] Phase 1: behavioural edge cases are decisions; no technical edge case is in the module file
- [ ] Phase 1: acceptance criteria are specific and testable
- [ ] Phase 1: no question was asked that the docs tree, the constitution or the earlier files already answer
- [ ] Phase 1: what the spec template asks for is a decision or an open question, wherever its condition applies
- [ ] The progress line is appended, the next step is named, and the turn ended
- [ ] Every module file traces to a module id in the approved map

(Adapted from agent-skills `spec-driven-development`.)
