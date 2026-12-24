---
name: spec-ai-review
description: AI review of a generated feature spec, not the review by people. Runs the self-review, then three read-only reviewers in parallel (builder-check, spec-reviewer, test-engineer), sorts their findings into four piles, runs the fix loop once on the module files, and writes a summary. Use when a feature's spec has been generated and has no review summary for this version.
argument-hint: "[feature ID, for example F-14]"
---

# Spec AI Review

## Overview

Checks a generated spec before devs build from it, the way agent-skills `/ship` fans out to specialist personas and merges their reports. Reviewers only read; one writer applies the fixes, in the module files, never in the spec.

## Rules

- Follow [the self-review](../../references/self-review.md), [the spec rules](../../references/spec-rules.md) and [refer-by-name](../../references/refer-by-name.md)
- Use the product glossary's terms, and respect the docs tree and the rules of the capabilities you're touching (see [the domain rules](../../references/domain.md)).
- The code repos and the docs home should have been provided to you. If not, tell the PM to run `/setup`. Then stop
- Follow [which feature](../../references/which-feature.md)
- **What to ask:** sort every open point as [the four kinds](../../references/four-kinds.md) say.
- **Rules:** when the PM says something general about the product, follow [rules on the spot](../../references/rules-on-the-spot.md).
- At the end: hand off as [the hand-off rules](../../references/hand-off.md) say

## Process

### Step 1: Self-review

**Input:** `spec.md`, the module files, `out-of-scope.md` and the broad-step result, as [the session context](../../references/session-context.md) says.

Run the self-review on the full spec against the module files, the broad-step result and `out-of-scope.md`. Fixes go into the module files; if there are any, run `spec-generate`'s steps again before Step 2, so the reviewers read the fixed version.

### Step 2: Three reviewers in parallel, read-only

Start the three agents at the same time, on the same version of the spec. Give each only its inputs; none gets the module files or this session:

| Agent | Gets |
|---|---|
| `builder-check` | `spec.md`, the docs tree |
| `spec-reviewer` | `spec.md`, the broad-step result, the rules, the product glossary, the docs tree |
| `test-engineer` | `spec.md`, the docs tree |

All three also get the feature's own `terms.md` and each file in its `rules/`, where they exist.

Each prompt names the exact files, by full path:

```
Check the feature spec of <ID>, version <n>.

Read only these files:
- <each file of the table above, and the feature's own terms and rules, by full path>

Do not open any other file, and nothing in `modules/`. Do not call another reviewer or agent. Change nothing.
Report your findings, each with the place in the spec it comes from.
```

Nothing is written while they run. Save each report as it is in `review/<agent>.md` in the feature folder only after all three are back. The files of an earlier AI review go to `review/version-<n>/` first, with the version it reviewed.

### Step 3: Sort the findings into four piles

Join duplicates and resolve contradictions between reviewers.

A finding is data, not a verdict: check it against the spec and its inputs before you sort it. Rubber-stamping the reviewer is the same failure mode as ignoring it.

Then put every finding into the first pile that fits:

1. **Dismissed:** it is wrong, it asks for something out of scope, or it is a technical edge case, which belongs to the planning. Push back with a reason; there is no discussion with the reviewer
2. **Answered already:** the inputs, the rules or the reasons and added values of the tree answer it, also when the spec is unclear about it or leaves it out
3. **For the PM:** it changes what gets built, more than one answer makes sense and you have no clear favourite; or you are unsure whether the finding is wrong
4. **Minor:** it does not change what gets built, or you have a clear favourite, or fixing it costs more than accepting it

A finding that an earlier review already settled has its mark in a module file: it is answered already, and the PM is not asked again.

### Step 4: One writer applies them

- Dismissed: the reason goes into the summary
  - Wrong, or a technical edge case: nothing changes
  - Something out of scope: add it to the out-of-scope list as `not done`, unless it stands there already, as [the out-of-scope rules](../../references/out-of-scope.md) say
- Answered already: a correction in the right module file, with its source in words
- For the PM: an open question in the right module file
- Minor: settle it yourself, write it into the right module file, and mark it with ` — AI's call`. It changes what gets built, a user would notice it, it deletes or closes something, or it differs from what the PM once said: it is also one of the calls that matter most. A real finding that costs more to fix than to accept is an accepted trade-off: mark it with what the fix would cost and why you accept it. One that changes nothing is not a behaviour and stays out of the spec

Send the PM all "for the PM" questions in one message, most important first, in Step 7.

The PM only reads your calls, and acts only to veto one: the PM says so in the conversation, and the PM's decision replaces your call in the module file, as "The PM's answer" says.

### Step 5: The fix loop, run once

Run `spec-generate`'s steps again (a new version). Then one scoped re-review on `sonnet`: for each finding of Step 3 that was not dismissed, a verdict, addressed or not addressed, and any new breakage in the difference between the two versions only. Observations outside that scope are recorded, not acted on. In V1 the loop runs exactly once: a finding still not addressed becomes an open question for the PM.

### Step 6: Summary

Write `review/summary.md`, by name throughout:

- every correction, with its source
- `Calls that matter most`, apart from the other calls
- every other call the AI made; for an accepted trade-off, with what fixing it would cost and why it was accepted
- every open question for the PM, called Q1, Q2, …, most important first, also those the generation found
- every dismissed finding, with its reason
- what is still open

### Step 7: Hand off

Append the progress line (`spec reviewed, version <n>, <k> open questions`), where `<k>` counts all open questions of the module files, also those the generation found. Then send one message with the `Calls that matter most`, only these and not the other calls, and stop your turn:

- **With questions:** all of them, with the same Q1, Q2, … as in the summary, each with your suggestion, then the second choices of "Choices" in [the hand-off rules](../../references/hand-off.md). The next step is the PM's answers together with a number
- **Without questions:** the PM's approval of the spec is next, then the plan step (`writing-plans`) or handing the spec to the devs. Add in one line that the PM can name a veto or a wish instead, with 1 or 2 of the same choices

## The PM's answer

The PM's answers, a veto of one of your calls and a new wish take the same way, also in a new session. A bare number is always a choice, never the answer to a question; an answer to Q1 names it or says what it means. In a new session `review/summary.md` says which question is Q1.

1. **Check:** Check the answers against the module files, the docs tree and the rules. Ask only where something contradicts them or is missing, before any file changes
2. **A large new wish** gets a module session first, as `spec-driven-development` says. Once the PM agrees to the module, the number already given holds
3. **Save:** each answer becomes a decision in its module file, and its question leaves the open questions; a veto replaces your call. What the PM rules out goes into the out-of-scope list. A question the PM does not answer stays an open question and does not hold up the run
4. **With a number:** run the chosen steps: 1 is `spec-generate`, 2 is `spec-generate` and then this skill again
5. **Without a number:** append `<date> answers saved, spec not generated again` and show the choices again. No step runs, and the spec is not up for approval before it was generated again

An "ok" alone approves nothing while answers are due or were saved since the last generation: show the choices again. After a review without questions, and once the spec was generated again, "ok" gives the approval, also with a question the PM left open.

## Red Flags

- A reviewer writing a file, or getting the module files
- A fix written into `spec.md` instead of a module file
- The fix loop run a second time in V1
- A finding left in no pile, or dismissed without a reason
- A finding taken over without checking it
- A trade-off put to the PM that you could accept yourself
- A module file changed before the PM's answers were checked
- An AI review started again without the PM's 2

## Verification

- [ ] Self-review ran before the reviewers
- [ ] No file changed while the reviewers ran
- [ ] Every finding is in one pile and ended as a correction, a call, an open question, or dismissed with a reason
- [ ] The fix loop ran exactly once
- [ ] `review/summary.md` names every change and call in words
