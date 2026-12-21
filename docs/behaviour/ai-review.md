# AI review

Code: REV

Reviews a generated spec by AI before the PM approves it: a self-review, three reviewers in parallel, then one fix loop; not the review by humans.

### REV-1 Self-review first
The AI review starts with a self-review of the full spec against the module files and the broad-step result; fixes go into the module files and the spec is generated again before the reviewers read it.

### REV-2 Three reviewers in parallel
Three reviewers read the same version of the spec at the same time: the builder check (a builder who cannot ask the author, reporting only questions where a wrong guess would matter), a spec reviewer (correctness, readability, architecture, user perspective, knowledge), and a test engineer (testable acceptance criteria, behavioural edge cases).
Added value: gaps show before handover, read as a dev, a tester and a user would read the spec.

### REV-3 Reviewers only read
The reviewers change nothing and do not get the module files or the session; their reports are saved in the feature folder only after all three are back.

### REV-4 Three piles
Every finding is put into one pile: answered already (the inputs, the rules or the docs tree answer it), minor (a builder could settle it without changing what gets built), or for the PM (only the PM can answer it, and it changes what gets built); duplicates are joined and contradictions resolved first.

### REV-5 Fixed without the PM where possible
A finding answered already becomes a correction in the right module file, with its source in words; a minor one is settled, written into the module file and marked as the AI's call.
Added value: the PM sees only real questions.

### REV-6 Questions for the PM in one message
Every finding for the PM becomes an open question in the right module file, and the PM gets all of them in one message, most important first.

### REV-7 One fix loop
After the fixes the spec is generated again and re-reviewed once, only for the earlier findings and new breakage between the two versions; a finding still not addressed becomes an open question for the PM.
Reason: first see how costly the loop is in real use.

### REV-8 Summary of the review
The review ends with a summary, by name: every correction with its source, every call of the AI, every question for the PM, what was dismissed and why, and what is still open.
Added value: the PM can check the AI's calls.
