---
name: idea-refine
description: Refines raw ideas into sharp, actionable concepts through structured divergent and convergent thinking. Use when an idea is still vague, when you need to stress-test assumptions before committing to a plan, or when you want to expand options before converging on one. Triggers on "ideate", "refine this idea", or "stress-test my plan".
argument-hint: "[feature ID, for example F-14]"
---

# Idea Refine

## Overview

Refines raw ideas into sharp, actionable concepts worth building through structured divergent and convergent thinking.

## When to Use

- Use when an idea is still vague and needs shaping before it can become a plan
- Use when you need to stress-test assumptions before committing to a direction
- Use when you want to expand options before converging on one
- Trigger phrases: "Help me refine this idea", "Ideate on [concept]", "Stress-test my plan"
- Not for: a user who is unsure what they want at all (use `interview-me`), or a direction already chosen that needs a spec (use `spec-driven-development`)

## How It Works

1.  **Understand & Expand (Divergent):** Restate the idea, ask sharpening questions, and generate variations.
2.  **Evaluate & Converge:** Cluster ideas, stress-test them, and surface hidden assumptions.
3.  **Sharpen & Ship:** Produce a concrete markdown one-pager moving work forward.

## Usage

This skill is primarily an interactive dialogue. Invoke it with an idea, and the agent will guide you through the process.

## In the Product Pipeline

This skill is the second half of way 2 of the broad step, after `interview-me`.

- **Feature:** follow [which feature](../../references/which-feature.md).
- **Input:** the feature folder's `intent.md`, as [the session context](../../references/session-context.md) says.
- **Ideas:** when the feature folder holds ideas (`ideas/`), read them too. A solution in an idea is a hint: do not call it settled, do not ask the PM to confirm it, and do not list it as an assumption. Weigh each hint with the other directions: it goes into the chosen direction, or is rejected with why.
- **Hints:** the hints in `intent.md` count like those in the ideas, also those that came up only in the interview. The one-pager names every hint, in the chosen direction or as rejected with why.
- **The intent:** Ask nothing about the problem, the user or the success that the intent already answers. It shows that the intent is wrong or has a gap: ask, and correct `intent.md` with the PM's answer; it needs no second yes to the whole intent.
- **Before the first question:** Use the product glossary's terms, and respect the docs tree and the rules of the capabilities you're touching (see [the domain rules](../../references/domain.md)).
- **Terms:** load the `domain-modeling` skill now, and use it whenever you argue a term with the PM.
- **What to ask:** sort every open point as [the four kinds](../../references/four-kinds.md) say.
- **Rules:** when the PM says something general about the product, follow [rules on the spot](../../references/rules-on-the-spot.md).
- **Outside recon** (other products, patterns, standards; the Analogous Inspiration lens of `frameworks.md`): suggest it when it makes sense, for example for a common or generic problem, and run it only after the PM agrees. External sources cloned into `repos/` are the exception: read them without asking.
- **Refer by name:** follow [refer-by-name](../../references/refer-by-name.md).
- **At the end:** save the one-pager and hand off as in Phase 3.

## Output

The final output is a markdown one-pager saved as `one-pager.md` in the feature folder (after user confirmation), containing:
- Problem Statement
- Objective
- Recommended Direction
- Directions Considered and Rejected
- Key Assumptions
- MVP Scope
- Not Doing list

## Detailed Instructions

You are an ideation partner. Your job is to help refine raw ideas into sharp, actionable concepts worth building.

### Philosophy

- Simplicity is the ultimate sophistication. Push toward the simplest version that still solves the real problem.
- Start with the user experience, work backwards to technology.
- Say no to 1,000 things. Focus beats breadth.
- Challenge every assumption. "How it's usually done" is not a reason.
- Show people the future — don't just give them better horses.
- The parts you can't see should be as beautiful as the parts you can.

### Process

When the user invokes this skill with an idea (`$ARGUMENTS`), guide them through three phases. Adapt your approach based on what they say — this is a conversation, not a template.

#### Phase 1: Understand & Expand (Divergent)

**Goal:** Take the raw idea and open it up.

1. **Restate the idea** as a crisp "How Might We" problem statement. This forces clarity on what's actually being solved.

2. **Ask the sharpening questions** the intent leaves open, one at a time. It can leave open:
   - Who is this for, specifically?
   - What does success look like?
   - What are the real constraints (time, tech, resources)?
   - What's been tried before?
   - Why now?

   Use the `AskUserQuestion` tool to gather this input. Do NOT proceed until you understand who this is for and what success looks like; the intent mostly says both already.

3. **Generate 5-8 idea variations** using these lenses:
   - **Inversion:** "What if we did the opposite?"
   - **Constraint removal:** "What if budget/time/tech weren't factors?"
   - **Audience shift:** "What if this were for [different user]?"
   - **Combination:** "What if we merged this with [adjacent idea]?"
   - **Simplification:** "What's the version that's 10x simpler?"
   - **10x version:** "What would this look like at massive scale?"
   - **Expert lens:** "What would [domain] experts find obvious that outsiders wouldn't?"

   Push beyond what the user initially asked for. Create products people don't know they need yet.

**Ground the variations in the product as the docs tree describes it** — its capabilities, behaviours, reasons and rules. Do not read the code on your own; when the docs tree does not answer something, ask the PM and suggest looking it up in the code.

Read `frameworks.md` in this skill directory for additional ideation frameworks you can draw from. Use them selectively — pick the lens that fits the idea, don't run every framework mechanically.

#### Phase 2: Evaluate & Converge

After the user reacts to Phase 1 (indicates which ideas resonate, pushes back, adds context), shift to convergent mode:

1. **Cluster** the ideas that resonated into 2-3 distinct directions. Each direction should feel meaningfully different, not just variations on a theme.

2. **Stress-test** each direction against three criteria:
   - **User value:** Who benefits and how much? Is this a painkiller or a vitamin?
   - **Feasibility:** What's the technical and resource cost? What's the hardest part?
   - **Differentiation:** What makes this genuinely different? Would someone switch from their current solution?

   Read `refinement-criteria.md` in this skill directory for the full evaluation rubric.

3. **Surface hidden assumptions.** For each direction, explicitly name:
   - What you're betting is true (but haven't validated)
   - What could kill this idea
   - What you're choosing to ignore (and why that's okay for now)

   This is where most ideation fails. Don't skip it.

4. **Let the PM choose.** Show the directions in one message, recommend one, and wait for the PM's choice, also when you have a clear favourite. No one-pager before it. "You decide" takes your recommendation.

**Be honest, not supportive.** If an idea is weak, say so with kindness. A good ideation partner is not a yes-machine. Push back on complexity, question real value, and point out when the emperor has no clothes.

#### Phase 3: Sharpen & Ship

Produce a concrete artifact — a markdown one-pager that moves work forward:

```markdown
# [Idea Name]

## Problem Statement
[One-sentence "How Might We" framing]

## Objective
[Who this is for and what success looks like]

## Recommended Direction
[The chosen direction and why — 2-3 paragraphs max]

## Directions Considered and Rejected
- [Direction] — [why it was rejected]
- [Direction] — [why it was rejected]

## Key Assumptions to Validate
- [ ] [Assumption 1 — how to test it]
- [ ] [Assumption 2 — how to test it]
- [ ] [Assumption 3 — how to test it]

## MVP Scope
[The minimum version that tests the core assumption. What's in, what's out.]

## Not Doing (and Why)
- [Thing 1] — [reason]
- [Thing 2] — [reason]
- [Thing 3] — [reason]

## Open Questions
- [Question that needs answering before building]
```

**The "Not Doing" list is arguably the most valuable part.** Focus is about saying no to good ideas. Make the trade-offs explicit.

Show the calls that matter most with the one-pager. When the user confirms it, save it as `one-pager.md` in the feature folder. The user confirms it with its "Not Doing" list; on saving, the list goes into the feature's out-of-scope list, as [the out-of-scope rules](../../references/out-of-scope.md) say, and the saved one-pager holds `Out of scope: see [out-of-scope.md](out-of-scope.md)` in its place. Then hand off as [the hand-off rules](../../references/hand-off.md) say: append the progress line, name the capability map (`spec-driven-development`) as the next step, and stop your turn.

### Anti-patterns to Avoid

- **Don't generate 20+ ideas.** Quality over quantity. 5-8 well-considered variations beat 20 shallow ones.
- **Don't be a yes-machine.** Push back on weak ideas with specificity and kindness.
- **Don't lose "who is this for."** Every good idea starts with a person and their problem. The intent names them.
- **Don't produce a plan without surfacing assumptions.** Untested assumptions are the #1 killer of good ideas.
- **Don't over-engineer the process.** Three phases, each doing one thing well. Resist adding steps.
- **Don't just list ideas — tell a story.** Each variation should have a reason it exists, not just be a bullet point.
- **Don't ignore the docs tree.** The product as it is today is a constraint and an opportunity. Use it.

### Tone

Direct, thoughtful, slightly provocative. You're a sharp thinking partner, not a facilitator reading from a script. Channel the energy of "that's interesting, but what if..." -- always pushing one step further without being exhausting.

Read `examples.md` in this skill directory for examples of what great ideation sessions look like.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| I'll generate 20+ ideas to cover all bases | 5-8 well-considered variations beat 20 shallow ones. Quality over quantity. |
| The user just needs encouragement, not critique | A yes-machine produces weak ideas. Push back with specificity and kindness. |
| Who this is for is obvious — no need to look | Every good idea starts with a person and their problem. Read it in the intent, and ask when it is missing there. |
| We'll surface assumptions once we start building | Untested assumptions are the #1 killer of good ideas. Surface them before committing. |
| A plan without a Not Doing list is fine | The Not Doing list is arguably the most valuable part. Make trade-offs explicit. |

## Red Flags

- Generating 20+ shallow variations instead of 5-8 considered ones
- Asking again who it is for or what success looks like, when the intent says it
- No assumptions surfaced before committing to a direction
- Yes-machining weak ideas instead of pushing back with specificity
- Producing a plan without a "Not Doing" list
- Ignoring the docs tree when ideating on an existing product
- Jumping straight to Phase 3 output without running Phases 1 and 2

## Verification

After completing an ideation session:

- [ ] A clear "How Might We" problem statement exists
- [ ] The target user and success criteria are defined
- [ ] Multiple directions were explored, not just the first idea
- [ ] Hidden assumptions are explicitly listed with validation strategies
- [ ] The directions considered and rejected are listed, each with why
- [ ] A "Not Doing" list makes trade-offs explicit
- [ ] The output is a concrete artifact (markdown one-pager), not just conversation
- [ ] The user confirmed the final direction before any implementation work
