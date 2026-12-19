# spec-review

## What it does

Lets a second PM review a feature's spec. You mark a passage, the skill shows what the records already answer, and you accept it or not. Only what is still open becomes a remark in your own review file and a decision ticket for the spec's owner.

## When to use it

- A second PM should read and comment on a feature's generated spec before development
- You want to see what became of your earlier remarks (`/spec-review F-12 status`)
- To check the spec against the records without a second person, use `check`

## Common questions

**What happens when I accept the answer the records give?**
The remark is dropped and nothing is written.

**Does it guess an answer when the records are silent?**
No. It says nothing is on record and files the remark as unanswered.

**Can I change a remark after it was written?**
No. The review file is append-only; a disagreement with an outcome is a new remark that points back to the old one.

**What if the feature is frozen?**
It asks the frozen question first. Without a yes, nothing is written and the remarks are only reported in the conversation.

## It's working if

- Every remark in your review file has the quoted passage, its heading path, a kind and a link to a decision ticket that exists
- A remark you accepted appears nowhere
- The last line names the next step

## The practice behind it

Peer review, in its established form code review. Source: Google, [The Standard of Code Review](https://google.github.io/eng-practices/review/reviewer/standard.html).
