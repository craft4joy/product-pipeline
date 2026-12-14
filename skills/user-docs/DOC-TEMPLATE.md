# Document template

`features/<band>/<ID>/user-docs/<audience>.md`. One per audience ([AUDIENCES.md](AUDIENCES.md)). Written by `user-docs`; completed by the PM where a placeholder asks for it.

## Rules for every section

- Written for a reader who has only the product in front of them: what they do, what they see
- Organised by task; a rule appears inside the task it matters for, never as a list of rules
- Behaviour from the spec only; a section the spec does not fill is left out, heading included
- Glossary terms exactly as `GLOSSARY.md` defines them
- Numbers and limits written out, as the spec writes them: "after 14 days"
- Bullets and numbered steps over prose; a table for cases
- Examples use invented names and values, and say so where a value is not from the spec

## Template

````markdown
# <feature title, in the reader's words>

Audience: <audience name>
Language: <language>
Spec as of: <the spec's Generated timestamp, copied exactly>
Status: draft

<!-- only while the feature is before `finished`: -->
> Draft: the feature is still being specified; this document can change.
<!-- only when created on a frozen feature: -->
> True as of <frozen date>.
<!-- only for an internal audience: -->
> Internal: not to be handed outside the team.

## Overview

- **What it is for**: <from the spec's Goal, Solution; one or two bullets>
- **Who can use it** (only when the spec has a Permissions section; otherwise the line is left out):

| Role | Can | Cannot |
|---|---|---|
| <role> | <actions> | <actions> |

## Tasks

### <What the reader wants to do, e.g. "Change a plan mid-month">
<!-- from: D-23, D-24 -->

**Before you start**

- <prerequisite: role, state, setting>

**Steps**

1. Go to [PATH: where plans are changed]
2. Select [LABEL: button that starts a plan change]
3. <step in the reader's words>

[SCREENSHOT: the plan change dialog with the new plan selected]

**What you will see**

- <observable result, from a behaviour rule or an acceptance scenario>

| If | Then |
|---|---|
| <case> | <result> |

**Limits**

- <what this task cannot do, a boundary, a waiting time>

<!-- only for an internal audience: -->
**Internal notes**

- Known gap: <from the spec's Known gaps>
- Workaround: <only when the spec holds one; else [TO COMPLETE: workaround for <gap>]>
- Tell them: <wording for the person asking, in the glossary's term for them, that promises nothing the spec does not hold>
- Reason: <only with `reasons: on`; in plain words>

## What it does not do

- **<Excluded thing, in the reader's words>**: <what to do instead, when the spec names it>

## Questions

**<Question, as the reader would ask it>**
<!-- from: D-23 -->

- <answer, from the spec>

## Terms

- **<Term>**: <definition, as in the glossary>

## To complete before publishing

- [ ] SCREENSHOT: the plan change dialog with the new plan selected (Tasks › Change a plan mid-month)
- [ ] LABEL: button that starts a plan change (Tasks › Change a plan mid-month)
- [ ] PATH: where plans are changed (Tasks › Change a plan mid-month)
````

## Per section

| Section | Source in the spec | Rule |
|---|---|---|
| Header | spec header; profile | four field lines, in this order; `Spec as of:` as `../to-spec/SPEC-TEMPLATE.md`, "Spec timestamp", says |
| Overview | Goal › Solution; Permissions | the problem is not retold; only the rows of the audience's `roles` for an external audience, every row for an internal one |
| Tasks | User stories, Behaviour rules, Flows, Acceptance scenarios | one task per thing the reader wants to do; ordered as a reader meets them: set up, daily use, change, undo; a flow becomes numbered steps |
| What it does not do | Out of Scope | only entries a reader would look for; the entry's kind (not done, deferred) is not shown to an external audience, and nothing is promised for later |
| Questions | Acceptance scenarios, cases of rules; internal audience: also the internal sources of [SKILL.md](SKILL.md) | questions people are likely to ask: the edge, the error, the empty case; a question a task already answers is not repeated |
| Terms | Glossary terms used | only the terms this document uses; definition copied |
| To complete before publishing | the placeholders in the text | every placeholder once, with the place it sits; the section is removed when the list is empty |

- An internal document names, under each task's trace comment, who performs it: `Performed by: <role, in the glossary's term>`
- Fixed template text never overrides the glossary: where a template literal uses a word the product's glossary lists under `_Avoid_`, the glossary's term is written instead

## Per audience

| Part | External audience | Internal audience |
|---|---|---|
| "Internal" line under the header | no | yes |
| Tasks | those the audience's `roles` can perform | all, each naming the role that performs it |
| Internal notes | no | yes |
| Reasons | no | only with `reasons: on` |
| What it does not do | the excluded thing, and what to do instead | plus the spec's reason, and the wording for the person asking |
| Questions | from the spec | plus those from review remarks and collected items |
| Trace comments | kept as comments; the visible text holds no internal id | same |

## Placeholders

Visible in the rendered document, in capitals, so that none is published by accident.

| Placeholder | For |
|---|---|
| `[SCREENSHOT: <what it shows>]` | a screen that helps the reader; never taken from the spec |
| `[LABEL: <what the control does>]` | an exact UI label neither the interaction spec nor the glossary gives |
| `[PATH: <where it leads>]` | a navigation path the interaction spec does not give |
| `[TO COMPLETE: <what is missing>]` | anything else only the PM can supply: a workaround, a contact, a link |

- With an interaction spec: `LABEL` and `PATH` are filled from it, quoted exactly; only `SCREENSHOT` and `TO COMPLETE` remain
- A placeholder never stands for behaviour: missing behaviour is a question for the report, not a gap in the document
- The PM completes a placeholder by replacing it in the text and ticking or deleting its line in the closing list
- Open placeholder: any of the four patterns still in the text

## Trace comment

`<!-- from: D-23, D-24 -->`, on the line below a task heading or a question.

- The decision ids of the behaviour rules and acceptance scenarios the passage rests on
- Read by Update to find the passages a change touches; never shown in the rendered document
- A copy handed out as raw text: the PM strips the comments first; say so in the report for an external audience

## Superseded note

Added to a task of a frozen feature's document, below its heading, when a later feature changes it:

```markdown
> This has changed: see [Change a plan mid-month](../../F-20/user-docs/end-user.md#change-a-plan-mid-month).
<!-- superseded by: F-20 -->
```

- One note per task; a second later feature replaces the note
- The link points to the same audience's document of the later feature
- A task the later feature removes: `> This is no longer available.` with the same comment
