# AI review

Code: REV

Reviews a generated spec by AI before the PM approves it: a self-review, three reviewers in parallel, then one fix loop; not the review by humans.

### REV-1 Self-review first
The AI review starts with a self-review of the full spec against the module files, the broad-step result and the out-of-scope list; fixes go into the module files and the spec is generated again before the reviewers read it. The reviewers read the out-of-scope list in the spec.

### REV-2 Two reviewers in parallel
Two reviewers read the same version of the spec at the same time: the builder check (a builder who cannot ask the author, reporting only questions where a wrong guess would matter) and a spec reviewer (correctness, readability, architecture, user perspective, knowledge). The test engineer is none of them: it has checked the spec already while writing its tests.
Added value: gaps show before the devs get the spec, read as a dev and a user would read the spec; the tester's gaps show when the tests are written.

### REV-3 Reviewers only read
The reviewers change nothing, call no other reviewer or agent, and get only the files named to them, never the module files or the session; when another check seems needed, they say so in their report. Their reports are saved in the feature folder only after both are back.

### REV-4 Four piles
Every finding is checked against the spec and its inputs, then put into the first pile that fits, in the order dismissed, answered already, for the PM, minor. The piles are: answered already (the inputs, the constitution or the docs tree answer it, also when the spec is unclear about it or leaves it out), minor (it does not change what gets built, or the AI has a clear favourite, or fixing it costs more than accepting it), for the PM (it changes what gets built, more than one answer makes sense and the AI has no clear favourite, or the AI is unsure whether it is wrong), or dismissed (it is wrong, or it asks for something out of scope). Duplicates are joined and contradictions resolved first.
Reason: a reviewer reports findings, not only questions, and a finding can be wrong.

### REV-5 Fixed without the PM where possible
A finding answered already becomes a correction in the right module file, with its source in words. A minor one is settled by the AI, also by accepting it as a trade-off, and is marked in the module file as the AI's call, so the next AI review does not ask about it again, even when a reviewer raises it. A minor one that changes what gets built, that a user would notice, that deletes or closes something, or that differs from what the PM once said is also shown under "Calls that matter most". An accepted trade-off that changes nothing is not a behaviour. A finding dismissed because it asks for something out of scope is added to the out-of-scope list as `not done`, unless the list already holds it; one dismissed because it is wrong, or because it is a technical edge case, changes nothing; technical edge cases belong to the planning. A dismissed one is not discussed with the reviewer. The PM only reads the AI's calls, and acts only to veto one: the PM says so in the conversation, and the PM's decision replaces the call in the module file.
Reason: it is faster, and the PM is not forced to answer many small things.
Added value: the PM sees only real questions, and it is just as safe, because the summary shows every call.
Follows: The PM is asked only what only the PM can answer

### REV-6 Questions for the PM in one message
Every finding for the PM becomes an open question in the right module file, and the PM gets all of them in one message, most important first.

### REV-7 One fix loop
After the fixes the spec is generated again and re-reviewed once, only for the earlier findings that were not dismissed and for new breakage between the two versions; a finding still not addressed becomes an open question for the PM.
Reason: first see how costly the loop is in real use.

### REV-8 Summary of the review
The review ends with a summary, by name: every correction with its source, every call of the AI (for an accepted trade-off, with what fixing it would cost and why it was accepted), every question for the PM, every dismissed finding with its reason, and what is still open. The calls that matter most stand apart from the other calls, in the summary and in the message.
Added value: the PM can check the AI's calls.

### REV-9 Answers and a choice in one message
After an AI review with questions, the PM answers them and gives a number in the same message: 1 generate again, 2 generate again + AI review, 3 go on without answers. 3 approves the spec; answers given together with it are saved and the spec is generated again first, as "The PM can go on without answering" says. The questions are called Q1, Q2 and so on, also in the saved summary of the review; a number alone is always a choice. A veto of a call of the AI and a new wish take the same way, also when the review had no questions. An answer that only rules something out takes the same way. A question the PM leaves unanswered stays an open question and does not hold up the run. Answers without a number are checked and saved in the module files in the same way; then the choices are offered again, and the spec is not up for approval before it was generated again.

### REV-10 Answers are checked before the run
Before the chosen steps run, the AI checks the PM's answers against the module files, the docs tree and the constitution. It asks only where something contradicts or is missing. A large new wish gets a module session first; once the PM agrees to it, the number already given holds. Then the answers go into the module files and the chosen steps run.

### REV-11 The rendered spec is checked against its template
The AI review checks whether the rendered spec fulfils its spec template, also the conditions.
