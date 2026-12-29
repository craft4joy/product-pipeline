# Tests: AI review

### REV-2 Two reviewers in parallel
> Two reviewers read the same version of the spec at the same time: the builder check (a builder who cannot ask the author, reporting only questions where a wrong guess would matter) and a spec reviewer (correctness, readability, architecture, user perspective, knowledge). The test engineer is none of them: it has checked the spec already while writing its tests.

- **REV-2-1** Start the AI review → two reviewers read the same version of the spec at the same time, the builder check and the spec reviewer
- **REV-2-2** Start the AI review → no test engineer runs as a third reviewer

### REV-3 Reviewers only read
> The reviewers change nothing, call no other reviewer or agent, and get only the files named to them, never the module files or the session; when another check seems needed, they say so in their report. Their reports are saved in the feature folder only after both are back.

- **REV-3-1** Run the AI review and compare the files the reviewers were given → they are unchanged by the reviewers
- **REV-3-2** Look at what a reviewer is given → only the files named to it, not the module files or the session
- **REV-3-3** Look at the feature folder while only one of the two reviewers is back → no report is saved yet
- **REV-3-4** Let a reviewer see that another check is needed → it says so in its report and starts no other reviewer or agent

### REV-4 Four piles
> Every finding is checked against the spec and its inputs, then put into the first pile that fits, in the order dismissed, answered already, for the PM, minor. The piles are: answered already (the inputs, the constitution or the docs tree answer it, also when the spec is unclear about it or leaves it out), minor (it does not change what gets built, or the AI has a clear favourite, or fixing it costs more than accepting it), for the PM (it changes what gets built, more than one answer makes sense and the AI has no clear favourite, or the AI is unsure whether it is wrong), or dismissed (it is wrong, or it asks for something out of scope). Duplicates are joined and contradictions resolved first.

- **REV-4-1** A finding is wrong or asks for something out of scope → it is dismissed
- **REV-4-2** A finding is answered by the constitution or documentation although the spec is silent on it → it is answered already and no question goes to the PM
- **REV-4-3** A finding changes what gets built and has several sensible answers without a clear favourite → it is a question to the PM
- **REV-4-4** A finding does not change what gets built → it is minor
- **REV-4-5** Both reviewers report the same point → it is handled once
- **REV-4-6** The AI is unsure whether a finding is wrong → it goes to the PM as a question
- **REV-4-7** Two findings contradict each other → the contradiction is resolved before they are sorted

### REV-6 Questions for the PM in one message
> Every finding for the PM becomes an open question in the right module file, and the PM gets all of them in one message, most important first.

- **REV-6-1** Choose generation with AI review where both find questions → all stand in one message, most important first

### REV-9 Answers and a choice in one message
> After an AI review with questions, the PM answers them and gives a number in the same message: 1 generate again, 2 generate again + AI review, 3 go on without answers. 3 approves the spec; answers given together with it are saved and the spec is generated again first, as "The PM can go on without answering" says. The questions are called Q1, Q2 and so on, also in the saved summary of the review; a number alone is always a choice. A veto of a call of the AI and a new wish take the same way, also when the review had no questions. An answer that only rules something out takes the same way. A question the PM leaves unanswered stays an open question and does not hold up the run. Answers without a number are checked and saved in the module files in the same way; then the choices are offered again, and the spec is not up for approval before it was generated again.

- **REV-9-1** After a review with questions, answer Q1 and give "1" → the answer is saved and the spec is generated again
- **REV-9-2** Answer and give "2" → the spec is generated again and reviewed again
- **REV-9-3** Answer Q1 and give "3" with Q2 open → Q1 is saved, the spec is generated again and approved, and Q2 stays an ignored open question
- **REV-9-4** Veto a call of the AI after a review without questions and give "1" → the veto is saved and the spec is generated again
- **REV-9-5** Answer without a number → the answer is saved, the choices are offered again and the spec is not yet up for approval
- **REV-9-6** Read the questions after a review → they are called Q1, Q2 and so on, also in the saved summary
- **REV-9-7** Send only "2" → it is read as the choice, not as an answer to a question

### REV-10 Answers are checked before the run
> Before the chosen steps run, the AI checks the PM's answers against the module files, the docs tree and the constitution. It asks only where something contradicts or is missing. A large new wish gets a module session first; once the PM agrees to it, the number already given holds. Then the answers go into the module files and the chosen steps run.

- **REV-10-1** Answer with "3" and an answer that contradicts a module file → the AI asks about the contradiction before it generates and approves
