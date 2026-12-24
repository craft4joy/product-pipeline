# Knowledge and rules

Code: KNOW

Grows knowledge with every feature: reasons and added values in the docs tree lead to rules the PM confirms, and every planning step uses them before it asks anything.

### KNOW-1 Inside recon before asking
Before a step that touches the domain suggests or asks anything, it reads in layers: always the product glossary; then the docs tree with its reasons and added values, and the rules; the code only after the PM agrees, except in onboarding, which builds the docs tree from the code, and in the plan step and the build. A layer that does not exist is skipped without a word. It does not read past feature folders, because what they decided is in the docs tree.
Added value: the AI does not ask what is already known.
Follows: The PM is asked only what only the PM can answer

### KNOW-2 Known answers become assumptions
A question the knowledge answers with confidence is not asked; it is stated as an assumption, and the PM can correct it. What the PM already decided in this feature is not repeated as one. An assumption names its source in words only when it comes from a rule or from the reason of an existing behaviour; every other assumption is stated plainly. What the knowledge cannot answer is an AI's call, a call that matters most or a question.
Added value: the AI arrives with precise assumptions, and only the real questions are left for the PM.
Follows: The PM is asked only what only the PM can answer

### KNOW-3 Asked before reading the code
A step before the plan does not read the code on its own: a question the docs tree does not answer goes to the PM, with the suggestion to look it up in the code; the code is read only after the PM agrees. Onboarding, the plan step and the build read the code without asking.
Reason: the PM can simply answer when the PM knows, and looking things up in the code can be expensive.
Follows: What takes long or costs a lot runs only when the PM chooses it

### KNOW-4 Knowledge scan with every check
Each docs tree and rules check runs the knowledge scan after the merge, not only at the release. The scan covers the whole docs tree, not only the merged feature, and looks for rule candidates; a candidate generalises two or more similar reasons or added values, which need not match word for word. It reads the reasons, added values and followed rules, the rules and the rejected candidates, and opens a behaviour's full text only for a candidate it shows. It also compares the rules with each other. Without a new candidate and without two rules that contradict each other the PM gets no question.
Added value: the PM does not decide the same thing again and again, and a reason given in late feedback can still become a rule.
Follows: What the PM said once holds from then on

### KNOW-5 Candidates shown in words
Each rule candidate is shown with every behaviour it generalises, each with its statement and its reason or added value, never by ID alone.
Added value: the PM judges a candidate without looking anything up.
Follows: The PM does not have to remember or look up anything

### KNOW-6 A rule only after the PM confirms
The PM confirms, rewords or rejects each candidate of the scan and each rule shown on the spot; a rule exists only after the PM confirms it. When the message also asks something else, or names a next step, an "ok", a plain "yes" or a number answers only that: the rule needs a yes that names it, and the AI says in one line that the rule was not saved. When the rule is the only question, "ok" or "yes" confirms it.
Added value: the rules say only what the PM agrees with.
Follows: Lasting knowledge needs the PM's yes

### KNOW-7 Rejected candidates are not proposed again
A rejected candidate is kept with its date and is not proposed again in the same form, neither by the scan nor on the spot, in its feature at once and in others after the merge; this also holds for a statement the PM rejected as a rule on the spot. A candidate that is already a rule is not proposed either. The one exception is a candidate of the scan rejected during a build that was thrown away: it was kept on that build's branch and can come up again.

### KNOW-8 Rules and behaviours name each other
Each rule names the behaviours it generalises, and each of those behaviours names the rule it follows. A rule made on the spot holds the PM's words and the feature they came up in instead and is valid without a behaviour; behaviours that follow it later are added to it by the docs tree and rules check. When the docs tree and rules check removes a behaviour, or a behaviour no longer follows a rule, it also leaves the list in that rule; the rule itself stays until the PM replaces or removes it.

### KNOW-9 A rule always applies
A rule always applies; a behaviour may deviate from it only with the PM's explicit agreement, recorded as an exception with that behaviour.

### KNOW-10 Contradictions shown
A candidate of the scan, or a statement on the spot, that contradicts an existing rule is shown to the PM with both rules in words before anything is written. On the spot the PM replaces the old rule, rewords one of them, or drops the new one. Every knowledge scan also compares the rules with each other and shows the PM two that contradict, for example from two features; the PM decides which one stays.

### KNOW-11 Rules can be replaced
The PM can replace or remove a rule at any time in a feature; asking for a removal is the yes to it. The replaced rule is deleted when the feature's rules are written onto its branch.

### KNOW-12 One set of domain rules
One set of domain rules says how a step reads the product glossary and the product knowledge. A step follows the copy in the workspace, or the plugin's own where there is none.
Reason: no separate mechanisms for loading the glossary and the product knowledge.

### KNOW-13 Reminded in each step that touches the domain
Each step that touches the domain is told again to use the product glossary's terms and to respect the docs tree and the rules of the capabilities it touches. These steps are `interview-me`, `idea-refine`, `brainstorming`, `spec-driven-development`, `spec-generate`, `spec-ai-review`, the plan step, the build, `close-feature`, `onboard-docs` and `ideas`; not `ask-product-pipeline` and `wait-what`.
Reason: it is cheap, makes the AI follow the pointer to the domain rules again and keeps them fresh in context; only these steps need it.

### KNOW-14 An unanswered candidate holds nothing up
A rule candidate the PM does not answer holds back neither the push nor the release; it is not saved and can come up again at the next check. The step shows the candidates and waits for the PM's next message; then it goes on, also when the message leaves candidates unanswered.

### KNOW-15 Asked on the spot about a permanent rule
When the PM says something about the product that clearly reaches beyond the current feature, the AI asks in its next message whether it should be a permanent rule, next to what that message says or asks anyway, and the step goes on. The question shows the rule as it would be written: its name, its statement and what the PM said. This holds in every step in which the PM talks with the AI about a feature, from the interview to the changes after the build; the running build asks nothing about rules, and neither does a round of changes between the PM's yes that starts it and the choices; a general statement made in that time is asked about when the choices come. `ask-product-pipeline` does not ask, because it writes nothing. A statement reaches beyond the feature when it says how the product should be in general, for features that do not exist yet; a statement about one case is a decision of this feature. When it is not clear whether a statement reaches beyond the feature, it is a decision of this feature, without a question; when an existing rule says the same, the AI follows it without a question. When the PM does not answer, nothing is saved and nothing is held up, and the AI does not ask about it again in this session.
Added value: the PM does not have to give the same correction again in a later session or feature.
Follows: What the PM said once holds from then on

### KNOW-16 The PM can make a rule at any time in a feature
In a feature the PM can make a rule at any time by saying so, for example "make this a rule". The AI shows it as it would be written, and the PM confirms or rewords it. This also works while a build or a round of changes runs; it goes on and does not wait for the answer. When the statement cannot become a rule, or already is one, the AI says so in one line, with why. It counts more than an earlier no to the same statement.

### KNOW-17 Only what shapes the product becomes a rule
A statement about how the AI works with the PM, for example "write shorter messages to me", does not become a rule, and the AI does not ask about it. The line runs between how the product should be and how this PM wants to be spoken to: when the product itself is about how an AI works, such as the Product Pipeline, a statement like "always refer by name" is about the product and can become a rule.

### KNOW-18 A rule made on the spot holds at once
One statement of the PM is enough for a rule made on the spot; it needs no second behaviour with a similar reason. Once confirmed, it holds from the next message on in every step of this feature, except a build or a round of changes that is already running, and in other features once this one is merged.

### KNOW-19 Decisions that go against a new rule are named
When a decision in the module files of the current feature goes against a rule the PM just made on the spot, the AI names it in the same message as the rule's confirmation and asks whether to change it or keep it as an exception; a kept one is saved with the decision and recorded with the behaviour. While a build or a round of changes runs, this waits until the choices come. After the build, a decision to be changed becomes a change the PM wants. Rules from the knowledge scan are not checked this way. Other open features are not looked up. Behaviours the product already has do not change because of a new rule and are not looked up; it counts for what is decided from then on.

### KNOW-20 Four kinds of points
Every step named in "Where the four kinds hold" sorts its points into four kinds, by whether something already answers a point and by how much a different answer would be noticed. Assumptions: a rule, the docs tree or an earlier result answers it, for example one list instead of two because of the rule "One source, never a second one kept by hand". AI's call: nothing answers it, but hardly anyone would notice a different answer; it is only marked in the step's file, for example that an empty backlog is reported in one line. Calls that matter most: the AI has a clear favourite, but a different answer would be noticed in use, something is deleted or closed, or it differs from what the PM once said, for example that naming an idea is the PM's yes to moving it. Questions: it clearly changes the result or its daily use, more than one answer makes sense, and the AI has no clear favourite, for example whether "ok" starts the next step; they are asked one at a time, except in the AI review, each with a suggestion; the question whether a statement should be a permanent rule, and the one about a decision that goes against a new rule, can stand next to one. Both kinds of calls carry the mark "AI's call" in the file. A clear favourite is a call and never a question, also when it differs from what the PM decided in this feature; the two exceptions are what the PM wants in the interview or in the problem part of `brainstorming`, and the choice of the direction. An approval, and the PM's agreement to a deviation from a rule, are none of the four kinds. How the product works today is not such a point; it stays with "Asked before reading the code".
Follows: The PM is asked only what only the PM can answer

### KNOW-21 Sorted by quality, not by number
No step has a smallest or largest number of questions or of calls shown. A step without a question goes straight to its result, with its assumptions and calls; the PM's agreement to the result is still asked. A kind without a point is left out, without a line that says so.
Reason: the sorting goes by quality, not by quantity.

### KNOW-22 In doubt the PM sees more
In doubt between two kinds, a point goes into the one the PM sees more of: a call the AI is not sure is small goes into "Calls that matter most", and a favourite the AI is not sure of becomes a question.

### KNOW-23 Calls that matter most are shown with the result
The calls that matter most stand in a short list in the message that shows the step's result. Each says what was decided and what follows from it, so that the PM can judge it without opening the file; where it differs from a decision of the PM, it names that decision and what replaces it. The PM corrects any call of the AI, listed or not, by saying so, and the PM's decision replaces it in the step's file. A call the PM says nothing about stands with the PM's agreement to the result, and keeps its mark.

### KNOW-24 "You decide" makes a call
When the PM leaves a question to the AI, the AI takes its suggestion and marks it as its call. The interview is the exception: there only the PM can say what the PM wants, so the interview, like the problem part of `brainstorming`, asks again with two concrete answers to choose from. As the answer to the choice of the direction, it chooses the AI's recommendation. It never confirms a rule: the rule question stays open, and nothing is saved.

### KNOW-25 Where the four kinds hold
The four kinds hold in both ways of the broad step, the capability map, the module sessions, the AI review, the plan step and a round of changes after the build, and nowhere else. Each step applies them to its own kind of question: the interview to the problem and the intent, `idea-refine` to the solution, a module session to the overall behaviour. In the interview, what the PM wants is never the AI's call: a point about the problem or the intent is an assumption when something already answers it, else a question with its guess, also when the AI is sure of the guess. The same holds for the problem part of `brainstorming`. The PM always chooses the direction: `idea-refine` and `brainstorming` show the directions and wait for the choice, also when the AI has a clear favourite, which stands there as the recommendation. The AI review sends all its questions in one message, and its summary shows every call, also the small ones. The PM's approvals stay: the intent, the one-pager or design doc, the capability map, each module, the spec and the plan; so does a yes that a behaviour asks for elsewhere, for example before an idea is deleted, and a choice a step always offers, such as the way to build. A deviation from a rule still needs the PM's agreement, also when the AI has a clear favourite. The running build decides open points itself.
Exception: The PM is asked only what only the PM can answer: what the PM wants in the interview or in the problem part of `brainstorming`, and the choice of the direction, are asked also when the AI has a clear favourite

### KNOW-26 New rules stay with their feature
New, reworded and replaced rules and rejected candidates from any step of a feature live in its feature folder until they are written onto its branch, in the same way as terms ("New terms stay with their feature"). Every step of the feature reads them together with the rules; where both hold the same rule, the feature's version counts. The reviewers of the AI review get them among the files named to them. When the branch already holds a newer version from a merged feature, both changes are carried over as for terms, also for rejected candidates. What the PM decides at the knowledge scan about a rule of this feature also goes into the feature folder. Other features see them after the merge. A feature that is never built takes them along, also a rule the PM confirmed as permanent. When a rule was replaced or removed, the behaviours that named it, as followed or in an exception, name the new one where it still applies, else the line goes; the docs tree and rules check does this, and its message names them. A rule or a rejected candidate from the knowledge scan is written on the feature's branch at once.

### KNOW-27 No rule outside a feature
Making, replacing or removing a rule needs a feature. Outside one, the AI says so and offers to note it as an idea.
