# Knowledge and rules

Code: KNOW

Grows knowledge with every feature: reasons and added values in the docs tree lead to rules the PM confirms, and every planning step uses them before it asks anything.

### KNOW-1 Inside recon before asking
Before a step that touches the domain suggests or asks anything, it reads in layers: always the glossary, the core principles and the interaction principles of the constitution, on every level; then the docs tree with its reasons and added values, and the other parts of the constitution the step needs; the code only after the PM agrees, except in onboarding, which builds the docs tree from the code, in the plan step and the build, in the constitution check, and in the checks against the spec and the creating of missing tests, where the PM's start is the yes. A layer that does not exist is skipped without a word. It does not read past feature folders, because what they decided is in the docs tree.
Added value: the AI does not ask what is already known.
Follows: The PM is asked only what only the PM can answer

### KNOW-2 Known answers become assumptions
A question the knowledge answers with confidence is not asked; it is stated as an assumption, and the PM can correct it. What the PM already decided in this feature is not repeated as one. An assumption names its source in words only when it comes from a constitution entry, then with its level, for example "from the global core principle …", or from the reason of an existing behaviour; every other assumption is stated plainly. What the knowledge cannot answer is an AI's call, a call that matters most or a question.
Added value: the AI arrives with precise assumptions, and only the real questions are left for the PM.
Follows: The PM is asked only what only the PM can answer

### KNOW-3 Asked before reading the code
A step before the plan does not read the code on its own: a question the docs tree does not answer goes to the PM, with the suggestion to look it up in the code; the code is read only after the PM agrees. Onboarding, the plan step and the build read the code without asking. For the check of a finished build, for creating missing tests and for checking existing tests again, the PM's start or yes covers it. So does the quick check, which only looks at the places its script found; for the thorough check, starting the constitution alignment is the PM's yes.
Reason: the PM can simply answer when the PM knows, and looking things up in the code can be expensive.
Follows: What takes long or costs a lot runs only when the PM chooses it

### KNOW-4 Knowledge scan with every check
Each docs tree check runs the knowledge scan after the merge, not only at the release. The scan covers the whole docs tree, not only the merged feature, and looks for candidates for the constitution; a candidate generalises two or more similar reasons or added values, which need not match word for word. It reads the reasons, added values and followed entries, the constitution and the rejected candidates, and opens a behaviour's full text only for a candidate it shows. It also compares the entries of the product constitution with each other. Without a new candidate and without two entries that contradict each other the PM gets no question.
Added value: the PM does not decide the same thing again and again, and a reason given in late feedback can still become an entry.
Follows: What the PM said once holds from then on

### KNOW-5 Candidates shown in words
Each candidate is shown with its part and with every behaviour it generalises, each with its statement and its reason or added value, never by ID alone.
Added value: the PM judges a candidate without looking anything up.
Follows: The PM does not have to remember or look up anything

### KNOW-6 An entry only after the PM confirms
The PM confirms, rewords or rejects each candidate of the scan and each entry shown on the spot, in every part; an entry exists only after the PM confirms it. When the message also asks something else, or names a next step, an "ok", a plain "yes" or a number answers only that: the entry needs a yes that names it, and the AI says in one line that the entry was not saved. When the entry is the only question, "ok" or "yes" confirms it.
Added value: the constitution says only what the PM agrees with.
Follows: Lasting knowledge needs the PM's yes

### KNOW-7 Rejected candidates are not proposed again
A rejected candidate is kept with its date and is not proposed again in the same form, neither by the scan nor on the spot, in its feature at once and in others after the merge; this also holds for a statement the PM rejected as an entry on the spot. A candidate that is already an entry is not proposed either.

### KNOW-8 Entries and behaviours name each other
Each entry of the product constitution that is a statement names the behaviours it generalises, and each of those behaviours names the entry it follows. An entry made on the spot holds the PM's words and the feature they came up in instead and is valid without a behaviour; behaviours that follow it later are added to it by the docs tree check. When the docs tree check removes a behaviour, or a behaviour no longer follows an entry, it also leaves the list in that entry; the entry itself stays until the PM replaces or removes it. A global entry is named by the behaviours that follow it, but names no behaviour and no feature itself, except in the global constitution's own workspace, where it is a product constitution.

### KNOW-9 An entry always applies
A constitution entry always applies; a behaviour or a place in the code may deviate from it only with the PM's explicit agreement, recorded as an exception as "Where an exception is recorded" says.

### KNOW-10 Contradictions shown
A new or changed entry, or a candidate of the scan, is compared with the entries of its own level in all parts, not only in its own. The level of a feature's entry is the one it is meant for, product or global; so the PM can replace the old entry instead of overruling it. A contradiction is shown to the PM with both texts before anything is written. On the spot the PM replaces the old entry, rewords one of them, or drops the new one. Every knowledge scan also compares the entries with each other and shows the PM two that contradict, for example from two features; the PM decides which one stays.

### KNOW-11 Entries can be replaced
The PM can replace or remove an entry at any time in a feature; asking for a removal is the yes to it. The replaced entry is deleted when the feature constitution is written onto the feature's branch.

### KNOW-12 One set of domain rules
One set of domain rules says how a step reads the product glossary and the product knowledge. A step follows the copy in the workspace, or the plugin's own where there is none.
Reason: no separate mechanisms for loading the glossary and the product knowledge.

### KNOW-13 Reminded in each step that touches the domain
Each step that touches the domain is told again to use the glossary's terms and to respect the docs tree and the constitution. These steps are `interview-me`, `idea-refine`, `brainstorming`, `spec-driven-development`, `spec-generate`, `spec-ai-review`, the plan step, the build, `close-feature`, `onboard-docs`, `backlog`, the check of a finished build, the creating of missing tests and checking existing tests again; not `ask-product-pipeline` and `wait-what`.
Reason: it is cheap, makes the AI follow the pointer to the domain rules again and keeps them fresh in context; only these steps need it.

### KNOW-14 An unanswered candidate holds nothing up
A candidate the PM does not answer holds back neither the push nor the release; it is not saved and can come up again at the next check. The step shows the candidates and waits for the PM's next message; then it goes on, also when the message leaves candidates unanswered.

### KNOW-15 Asked on the spot about a constitution entry
When the PM says something about the product or how it is made that clearly reaches beyond the current feature, the AI asks in its next message whether it should go into the constitution, next to what that message says or asks anyway, and the step goes on. This holds for every part: a general statement about code can become a coding standard, one about a colour an entry of the design system. The question shows the entry as it would be written: its part, its name, its statement and what the PM said. This holds in every step in which the PM talks with the AI about a feature, from the interview to the changes after the build; the running build asks nothing about entries, and neither does a round of changes between the PM's yes that starts it and the choices; a general statement made in that time is asked about when the choices come. `ask-product-pipeline` does not ask, because it writes nothing. A statement reaches beyond the feature when it says how the product should be or be made in general, for features that do not exist yet; a statement about one case is a decision of this feature. When it is not clear whether a statement reaches beyond the feature, it is a decision of this feature, without a question; when an existing entry says the same, the AI follows it without a question. When the PM does not answer, nothing is saved and nothing is held up, and the AI does not ask about it again in this session.
Added value: the PM does not have to give the same correction again in a later session or feature.
Follows: What the PM said once holds from then on

### KNOW-16 The PM can make an entry at any time in a feature
In a feature the PM can make a constitution entry at any time by saying so, for example "make this a core principle". The AI shows it as it would be written, and the PM confirms or rewords it. This also works while a build or a round of changes runs; it goes on and does not wait for the answer. When the statement cannot become an entry, or already is one, the AI says so in one line, with why. It counts more than an earlier no to the same statement.

### KNOW-17 Only what shapes the product becomes an entry
A statement about how the AI works with the PM, for example "write shorter messages to me", does not become an entry, and the AI does not ask about it. The line runs between how the product should be or be made and how this PM wants to be spoken to: when the product itself is about how an AI works, such as the Product Pipeline, a statement like "always refer by name" is about the product and can become an entry.

### KNOW-18 An entry made on the spot holds at once
One statement of the PM is enough for an entry made on the spot; it needs no second behaviour with a similar reason. Once confirmed, it holds from the next message on in every step of this feature, except a build or a round of changes that is already running, and in other features once it is merged.

### KNOW-19 Decisions that go against a new entry are named
When a decision in the module files of the current feature goes against an entry the PM just made on the spot, the AI names it in the same message as the entry's confirmation and asks whether to change it or keep it as an exception; a kept one is saved with the decision and recorded with the behaviour. While a build or a round of changes runs, this waits until the choices come. After the build, a decision to be changed becomes a change the PM wants. Entries from the knowledge scan are not checked this way. What the product already has is checked once the entry is merged, as "New and changed entries are checked once" says.

### KNOW-20 Four kinds of points
Every step named in "Where the four kinds hold" sorts its points into four kinds, by whether something already answers a point and by how much a different answer would be noticed. Assumptions: a constitution entry, the docs tree or an earlier result answers it, for example one list instead of two because of the core principle "One source, never a second one kept by hand". AI's call: nothing answers it, but hardly anyone would notice a different answer; it is only marked in the step's file, for example that an empty backlog is reported in one line. Calls that matter most: the AI has a clear favourite, but a different answer would be noticed in use, something is deleted or closed, or it differs from what the PM once said, for example that naming an idea is the PM's yes to moving it. Questions: it clearly changes the result or its daily use, more than one answer makes sense, and the AI has no clear favourite, for example whether "ok" starts the next step; they are asked one at a time, except after the spec generation, in the AI review and in the checks against the spec, each with a suggestion; the question whether a statement should be a constitution entry, and the one about a decision that goes against a new entry, can stand next to one. Both kinds of calls carry the mark "AI's call" in the file. A clear favourite is a call and never a question, also when it differs from what the PM decided in this feature; the two exceptions are what the PM wants in the interview or in the problem part of `brainstorming`, and the choice of the direction. An approval, and the PM's agreement to a deviation from a constitution entry, are none of the four kinds. How the product works today is not such a point; it stays with "Asked before reading the code".
Follows: The PM is asked only what only the PM can answer

### KNOW-21 Sorted by quality, not by number
No step has a smallest or largest number of questions or of calls shown. A step without a question goes straight to its result, with its assumptions and calls; the PM's agreement to the result is still asked. A kind without a point is left out, without a line that says so.
Reason: the sorting goes by quality, not by quantity.

### KNOW-22 In doubt the PM sees more
In doubt between two kinds, a point goes into the one the PM sees more of: a call the AI is not sure is small goes into "Calls that matter most", and a favourite the AI is not sure of becomes a question.

### KNOW-23 Calls that matter most are shown with the result
The calls that matter most stand in a short list in the message that shows the step's result. Each says what was decided and what follows from it, so that the PM can judge it without opening the file; where it differs from a decision of the PM, it names that decision and what replaces it. The PM corrects any call of the AI, listed or not, by saying so, and the PM's decision replaces it in the step's file. A call the PM says nothing about stands with the PM's agreement to the result, and keeps its mark.

### KNOW-24 "You decide" makes a call
When the PM leaves a question to the AI, the AI takes its suggestion and marks it as its call. The interview is the exception: there only the PM can say what the PM wants, so the interview, like the problem part of `brainstorming`, asks again with two concrete answers to choose from. As the answer to the choice of the direction, it chooses the AI's recommendation. It never confirms a constitution entry: the question about it stays open, and nothing is saved.

### KNOW-25 Where the four kinds hold
The four kinds hold in both ways of the broad step, the capability map, the module sessions, the spec generation for what the test engineer finds, the AI review, the checks against the spec, the creating of missing tests, the plan step and a round of changes after the build, and nowhere else. Each step applies them to its own kind of question: the interview to the problem and the intent, `idea-refine` to the solution, a module session to the overall behaviour. In the interview, what the PM wants is never the AI's call: a point about the problem or the intent is an assumption when something already answers it, else a question with its guess, also when the AI is sure of the guess. The same holds for the problem part of `brainstorming`. The PM always chooses the direction: `idea-refine` and `brainstorming` show the directions and wait for the choice, also when the AI has a clear favourite, which stands there as the recommendation. The spec generation and the AI review send all their questions in one message, and the review's summary shows every call, also the small ones. The PM's approvals stay: the intent, the one-pager or design doc, the capability map, each module, the spec and the plan; so does a yes that a behaviour asks for elsewhere, for example before an idea is deleted, and a choice a step always offers, such as the way to build. A deviation from a constitution entry still needs the PM's agreement, also when the AI has a clear favourite. The running build decides open points itself.
Exception: The PM is asked only what only the PM can answer: what the PM wants in the interview or in the problem part of `brainstorming`, and the choice of the direction, are asked also when the AI has a clear favourite

### KNOW-26 New entries stay with their feature
New, changed and removed constitution entries of every part, and rejected candidates, live in the feature folder, saved right after the PM's answer, until they are written onto the feature's branch. Those the knowledge scan brings up after a build are saved there too, and are written onto the branch and committed in the same check. Every step of the feature reads them together with the product and the global constitution. The reviewers of the AI review get them among the files named to them. When the branch already holds a newer version from a merged feature, both changes are carried over, and the PM is asked only when they contradict each other. A build thrown away loses none of them. A feature that is never built takes them along, unless the PM brings them forward. When an entry was replaced or removed, the behaviours that named it, as followed or in an exception, name the new one where it still applies, else the line goes; the docs tree check does this, and its message names them. It does the same for a global entry that was renamed or removed, and when the connection to the global constitution ended, also for the exceptions for places in the code; until then the exceptions of a renamed entry stay valid. A line goes only when the entry was in the global constitution before and is gone from its newest merged state, or when the connection ended; never when the entry waits for its merge or the folder can't be read.
Reason: they might be lost when the worktree is deleted and not merged.

### KNOW-27 No entry outside a feature
Making, replacing or removing a constitution entry needs a feature. Outside one, the AI says so and offers to note it as an idea. The exceptions are the migration, moving entries up through `setup`, the terms of the onboarding, and what the PM changes by hand.
