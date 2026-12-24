# Rules on the spot

Applies to every step in which the PM talks with you about a feature, from the interview to the changes after the build. A [rule](rules-format.md) the PM confirms once holds from then on, so the PM does not have to say it again.

**Before you show a rule, or confirm, replace or remove one:** read [the rules format](rules-format.md). It says how a rule is written, from when on it exists, and when it can change.

Outside a feature a rule is not made, replaced or removed: say so, and offer to note it as an idea.

## When to ask

The PM says something about the product that clearly reaches beyond this feature: how the product should be in general, also for features that do not exist yet.

- Ask in your next message, next to what it says or asks anyway, whether it should be a permanent rule. Show the rule as it would be written: its name, its statement and what the PM said. The step goes on
- **Asked about:** "keep it simple wherever possible"
- **Not asked about:**
  - A statement about one case, such as "checking git before an idea is deleted is overkill": a decision of this feature
  - It is not clear whether it reaches beyond the feature: a decision of this feature, without a question
  - A rule says the same already: follow it
  - It stands in the same form in `REJECTED.md`, the product's or the feature's
- **How you work with the PM**, such as "write shorter messages to me": no rule, and no question. The line runs between how the product should be and how this PM wants to be spoken to. When the product itself is about how an AI works, "always refer by name" is about the product and can become a rule

## The PM asks for a rule

At any time, for example "make this a rule". Show it as it would be written; the PM confirms or rewords it.

- It counts more than an earlier no: write the rejected line as removed
- The statement cannot become a rule, or already is one: say so in one line, with why
- Asking for a removal is the yes to it

## The answer

- **The same message asks something else, or names a next step:** an "ok", a plain "yes" or a number answers only the other question. The rule needs a yes that names it; say in one line that the rule was not saved
- The rule is the only question: "ok" or "yes" confirms it
- Other words: they are the rule's text
- "You decide" confirms no rule: the question stays open, and nothing is saved
- A no: a line in the feature's `rules/REJECTED.md`
- No answer: save nothing, hold nothing up, and do not ask about it again in this session

Save the answer as "Save" in [a feature's own terms and rules](feature-knowledge.md) says. A rule made on the spot has the section `## Comes from` and needs no behaviour.

## A contradiction

The statement contradicts a rule: show both in words before anything is written. The PM replaces the old rule, rewords one of them, or drops the new one. A dropped one leaves the rules as they are.

## After the yes

The rule holds from your next message on, in every step of this feature; in other features once this one is merged.

- A decision in this feature's module files goes against it: name it in the same message as the confirmation, and ask whether to change it or keep it as an exception
  - Changed: the module file holds the changed decision. After the build it is a change the PM wants, and goes the way of [changes after the build](changes-after-the-build.md)
  - Kept: the decision ends with ` · Exception: <rule name>: <why>`
- Other open features and the behaviours the product already has are not looked up: the rule counts for what is decided from then on
- Rules from the knowledge scan are not compared this way

## While a build or a round of changes runs

From the first task to the choices, and in a round from the PM's yes to the choices, ask nothing about a general statement.

- A general statement of the PM: append `Rule waits: ask — "<the PM's words>"` to `build.md`
- The PM asks for a rule: show it and save it after the yes, as always. The build goes on without waiting, no task changes, and the running build does not follow it. Append `Rule waits: compare — <rule name>`
- **With the choices:** take up each such line after the last `Rule waits: done`: ask about the statement, or name the decisions that go against the rule. Then append `Rule waits: done`
