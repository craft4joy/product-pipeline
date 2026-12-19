# user-docs

## What it does

Writes the documentation for the people who use or support a feature, one document per audience of your profile. It reads only the finished spec, the glossary and, when there is one, the interaction spec, and organises the result by task: what the reader wants to do, the steps, what they will see, the limits. Where a screenshot, an exact label or a path is missing it leaves a visible placeholder for you to fill in. Later it patches the documents when the spec changes, and never overwrites passages you completed.

## When to use it

- The spec is finished and people other than the team need to know how the feature works
- The spec was regenerated and an existing document may be behind it
- To see what is open in a document, ask `/ask-matt <ID>`; to mark a document ready, `/user-docs status <ID>`
- Not for reasons or internal history: those stay in the decision records

## Common questions

**Can I hand the document to a customer straight away?**
No. Complete every placeholder and strip the trace comments first. The document is a draft until you say it is ready.

**What if the spec does not say how something behaves?**
The skill does not guess. The gap appears in its report, and you can file it as a decision ticket.

**What happens on a frozen feature?**
Any write asks the one frozen question first; the document then states the date it was true as of.

## It's working if

- Every task in the document traces to a rule or scenario of the spec, and nothing is described that the spec does not hold
- The header's `Spec as of:` equals the spec's `Generated` timestamp
- Every placeholder in the text is also in the closing list
- The run ends with one line naming the next step

## The practice behind it

Docs as code: the documents live next to the records they come from and are regenerated and patched from them, instead of being written by hand once. See "Practices used" in the README (Write the Docs, [Docs as Code](https://www.writethedocs.org/guide/docs-as-code/)).
