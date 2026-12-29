# Four kinds of points

Applies to both ways of the broad step, the capability map, the module sessions, the spec generation for what the test engineer finds, the AI review, the checks against the spec, the creating of missing tests, the plan step and a round of changes after the build, and nowhere else: the running build decides open points itself.

Sort every open point by whether something already answers it, and by how much a different answer would be noticed. Each step does this for its own kind of question: the interview for the problem and the intent, `idea-refine` for the solution, a module session for the overall behaviour.

| Kind | When | What the PM sees | Example |
|---|---|---|---|
| **Assumptions** | A constitution entry, the docs tree or an earlier result answers it | Stated, so that the PM can correct it | One list instead of two, because of the core principle "One source, never a second one kept by hand" |
| **AI's call** | Nothing answers it, but hardly anyone would notice a different answer | Only its mark in the step's file | An empty backlog is reported in one line |
| **Calls that matter most** | You have a clear favourite, but a different answer would be noticed in use, something is deleted or closed, or it differs from what the PM once said | A short list with the step's result | Naming an idea is the PM's yes to moving it |
| **Questions** | It clearly changes the result or its daily use, more than one answer makes sense, and you have no clear favourite | Asked one at a time, each with your suggestion | Whether "ok" starts the next step |

## Sorting

- By quality, not by number: there is no smallest and no largest number of questions or of calls shown. A step without a question goes straight to its result, and still asks for the PM's agreement to it
- A clear favourite is a call and never a question, also when it differs from what the PM decided in this feature
- **In doubt the PM sees more:** a call you are not sure is small goes into "Calls that matter most"; a favourite you are not sure of becomes a question
- What the PM already decided in this feature is neither an assumption nor a question
- How the product works today is not such a point: when the docs tree does not say it, "Before exploring, read these" in [the domain rules](domain.md) says whether to ask the PM or to read the code

## Always the PM's

- **What the PM wants**, in `interview-me` and in `brainstorming` while the problem is being settled, is never your call: something answers it already, or you ask, with your guess, also when you are sure of it
- **The choice of the direction** in `idea-refine` and `brainstorming`: show the directions with your recommendation and wait for the choice, also when you have a clear favourite
- **A deviation from a constitution entry** needs the PM's agreement, also when you have a clear favourite
- **The approvals stay:** intent, one-pager or design doc, capability map, each module, spec and plan. So does a yes that is asked for elsewhere, for example before an idea is deleted, and a choice that a step always offers

## Show and mark

- Both kinds of calls end with ` — AI's call` in the step's file
- `Calls that matter most` is a short list in the message that shows the step's result. Each says what was decided and what follows from it, so that the PM can judge it without opening the file. It differs from a decision of the PM: it names that decision and what replaces it
- A kind without a point is left out, without a line that says so
- One question at a time; only the spec generation, the AI review and the checks against the spec, also for existing behaviours, send all of their questions in one message. The question whether a statement should be a constitution entry, and the one about a decision that goes against a new entry, can stand next to one

## The PM answers

- The PM corrects a call, listed or not: the PM's decision replaces it in the file, without the mark
- The PM says nothing about a call: it stands with the PM's agreement to the result, and keeps its mark
- "You decide" as the answer to a question: take your suggestion and mark it as your call, with these exceptions:
  - About what the PM wants: ask again with two concrete answers to choose from
  - About the choice of the direction: it takes your recommendation
  - About a constitution entry: it confirms nothing
  - About what an existing behaviour is expected to do, while missing tests are made: it confirms nothing
