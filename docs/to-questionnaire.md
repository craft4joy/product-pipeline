# to-questionnaire

## What it does

Turns a decision you cannot settle alone into a Markdown questionnaire for one person who holds the missing knowledge. You get a document with the purpose, the context, questions ordered most-important-first, each with an answer stub, and a closing catch-all.

## When to use it

- Only someone else knows the fact or can make the decision, and they will answer async or in a meeting
- A decision ticket or a tech-documentation open question waits for an answer from outside the session
- Use `grill-with-docs` instead when you can answer the questions yourself

## Common questions

**Where is the questionnaire saved?**
In the `material/` folder of the feature in play, as `to-questionnaire-<slug>.md`. With no feature in play it is written in the current directory.

**What does it ask me?**
Only about the send: who the recipient is and what you need back. The questions in the document aim at the gap between what they know and what you need.

**What happens with the answers?**
Tell the skill when it went out and when the answers are back: it records `Sent:` and `Answered:` in the file and links the decision ticket. `/collect <ID> answers` reads them and files what is new as decision tickets with `Origin: questionnaire`; for open tech-documentation questions, `documentation answer` records them.

## It's working if

- The file is in the feature's `material/` and no template tag or placeholder is left in it
- Every item you named as needed has its own question
- The last line says to send the document and gives its path

## The practice behind it

Local name: Fewer, better questions. Established name: Human-in-the-loop for high-risk actions, as in OpenAI, [A practical guide to building agents](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf): ask the human only what only they can answer, once, and in a form that costs them little. The skill is adapted from Matt Pocock's `to-questionnaire` skill.
