# wait-what

## What it does

Takes the last message from the agent and says it again: simpler, with the context you were missing, in plain technical English and the words of the project glossary. It writes no file and does not stop other work.

## When to use it

- A message from the agent did not land and you want it again, simpler
- You lost the thread after a long run and need the context back
- Use `ask-matt` instead when you want to know which skill to run next

## Common questions

**Does it stop what the agent is doing?**
No. Work already running goes on. It only says the last message again.

**Which words does it use?**
Short plain sentences in Simplified Technical English (ASD-STE100) and the terms of the project's `GLOSSARY.md`. A missing glossary is not an error: it says so and goes on.

**Does it save the answer?**
No. The answer is in chat only.

## It's working if

- The answer restates your last message, not an older one
- Sentences are short and the glossary terms are used
- Nothing was written to disk and no running work was stopped

## The practice behind it

Local name: Ubiquitous language. Established name: Ubiquitous Language, Evans via [Fowler](https://martinfowler.com/bliki/UbiquitousLanguage.html): one shared vocabulary for talk and code. The skill is adapted from Matt Pocock's `wait-what` skill.
