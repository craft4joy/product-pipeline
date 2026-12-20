---
name: to-questionnaire
description: Turn a decision you can't fully answer into a questionnaire for someone else to fill in. Use when the user needs facts or a decision that only another person holds, or invokes it by name.
argument-hint: "What can't you answer alone?"
disable-model-invocation: true
---

Turn something the user can't answer alone into a **questionnaire**: a Markdown document they hand to one person to fill in async, or fill out together over a meeting. The recipient holds knowledge the user lacks; the questionnaire pulls it out of them.

**Grill the send, not the subject.** Interview the user only about the _send_, which they can always answer: who it goes to, and what they need back. The questions in the document then target the **gap** between what the recipient knows and what the user needs.


1. **Who is it going to?** Ask, in one exchange, the recipient's role, expertise, and relationship to the user. This fixes the questionnaire's tone and how much context it must carry. Done when you know who the recipient is and what they know that the user doesn't.

2. **What do you need back?** A feature is in play and a decision ticket waits on this: ask which one; its link goes in the document header. Ask, in one exchange, the specific decisions or facts the user can't resolve alone and needs from this person. Done when you have a concrete list of what the user must walk away able to do or decide.

3. **Write the questionnaire.** Draft questions aimed at the gap from steps 1–2, following the Document structure below. Write it to `to-questionnaire-<slug>.md` (slug from the topic, lowercase, words joined by `-`) and report the path. A feature is in play: `features/<band>/<ID>/material/`; which feature is meant: [../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md), "Which feature is meant". No feature in play: the current directory, never a feature folder ([../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md), "Rules of the layout"). A file of that name exists: pick a free name, never overwrite. Done when the file exists and every item the user named in step 2 is covered by a question.

4. **Check what you wrote.** Open the saved file and confirm: it exists and is not empty, it follows the template with no `<questionnaire-template>` or `<question-example>` tag and no `<...>` placeholder left, and each item from step 2 has a question. A check failing: repair the file and read it again; on a second failure, halt and tell the user the failed check and the file path. Never say the questionnaire is written before then.

## Document structure

Frame the document as a **discovery questionnaire**: the user lacks context, the recipient holds it. Order questions most-important-first, since async means you may only get one pass, and group them under `##` headings by theme once there are more than a handful. Write it using the template below.

<questionnaire-template>

# <Questionnaire title>

**Purpose:** why this questionnaire exists and the decision riding on it.

**From:** <the user>, **To:** <the recipient>, **How your answers will be used:** <where they go>

**Decision ticket:** <link to the decision ticket this serves, or `none`>

**Sent:** not yet

**Answered:** not yet

## Context

One paragraph orienting a recipient who wasn't in the user's head. Enough to answer well, not a page.

## How to answer

Deadline and rough effort. Partial answers and "I don't know" are useful: flag anything you're unsure of rather than skipping it.

## <Theme heading>

One `##` section per theme. Under each, its questions, most-important-first. Every question is one idea, never compound, with an answer stub directly beneath, and a one-line _why this matters_ only where the question could be misread or invite a throwaway answer.

<question-example>
### What load is the system expected to handle at launch?

_Why this matters: it decides whether we provision for burst traffic now or defer it._

>
</question-example>

## Anything else?

A closing catch-all: anything we didn't ask that we should know?

</questionnaire-template>

## Record the send and the answers

Invoked with a path to an existing questionnaire (several in the feature's `material/`: ask which), the date is the system date, or when the user says it was sent or came back:

- Sent: replace `not yet` after `Sent:` with the date and way; add `Consulted: <recipient>, <date>` to the Context of the linked decision ticket ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md))
- Answers back: the user pastes them under the questions, or says where they are; write them as the quoted answer stubs and replace `not yet` after `Answered:` with the date. The file is the record; `collect` reads it (`answers`) and files what is new, origin `questionnaire`
- Read the file back; a missing line is repaired, not reported as done

## Next step

Before the send is recorded, close with the static line allowed by [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step": "Next: send the document at <path> to the recipient, then tell me it went out; answers are recorded in it and `/collect <ID> answers` files them as decision tickets." With no feature in play (no `<ID>`) it is: "Next: send the document at <path>, then tell me it went out." After a recorded send or answer the line is: "Next: `/collect <ID> answers` once the answers are in."
