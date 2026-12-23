# Knowledge and rules

Code: KNOW

Grows knowledge with every feature: reasons and added values in the docs tree lead to rules the PM confirms, and every planning step uses them before it asks anything.

### KNOW-1 Inside recon before asking
Before a step that touches the domain suggests or asks anything, it reads in layers: always the product glossary; then the docs tree with its reasons and added values, and the rules; the code only after the PM agrees, except in onboarding, which builds the docs tree from the code, and in the plan step and the build. A layer that does not exist is skipped without a word. It does not read past feature folders, because what they decided is in the docs tree.
Added value: the AI does not ask what is already known.
Follows: The PM is asked only what only the PM can answer

### KNOW-2 Known answers become assumptions
A question the knowledge answers with confidence is not asked; it is stated as an assumption, and the PM can correct it. An assumption names its source in words only when it comes from a rule or from the reason of an existing behaviour; every other assumption is stated plainly. Only what the knowledge cannot answer stays a question.
Added value: the AI arrives with precise assumptions, and only the real questions are left for the PM.
Follows: The PM is asked only what only the PM can answer

### KNOW-3 Asked before reading the code
A step before the plan does not read the code on its own: a question the docs tree does not answer goes to the PM, with the suggestion to look it up in the code; the code is read only after the PM agrees. Onboarding, the plan step and the build read the code without asking.
Reason: the PM can simply answer when the PM knows, and looking things up in the code can be expensive.
Follows: What takes long or costs a lot runs only when the PM chooses it

### KNOW-4 Knowledge scan with every check
Each docs tree and rules check runs the knowledge scan after the merge, not only at the release. The scan covers the whole docs tree, not only the merged feature, and looks for rule candidates; a candidate generalises two or more similar reasons or added values, which need not match word for word. It reads the reasons, added values and followed rules, the rules and the rejected candidates, and opens a behaviour's full text only for a candidate it shows. Without a new candidate the PM gets no question.
Added value: the PM does not decide the same thing again and again, and a reason given in late feedback can still become a rule.

### KNOW-5 Candidates shown in words
Each rule candidate is shown with every behaviour it generalises, each with its statement and its reason or added value, never by ID alone.
Added value: the PM judges a candidate without looking anything up.
Follows: The PM does not have to remember or look up anything

### KNOW-6 A rule only after the PM confirms
The PM confirms, rewords or rejects each candidate; a rule exists only after the PM confirms it.
Added value: the rules say only what the PM agrees with.
Follows: Lasting knowledge needs the PM's yes

### KNOW-7 Rejected candidates are not proposed again
A rejected candidate is kept with its date and is not proposed again in the same form; a candidate that is already a rule is not proposed either. The one exception is a candidate rejected during a build that was thrown away: it was kept on that build's branch and can come up again.

### KNOW-8 Rules and behaviours name each other
Each rule names the behaviours it generalises, and each of those behaviours names the rule it follows. When the docs tree and rules check removes a behaviour, or a behaviour no longer follows a rule, it also leaves the list in that rule; the rule itself stays until the PM replaces or removes it.

### KNOW-9 A rule always applies
A rule always applies; a behaviour may deviate from it only with the PM's explicit agreement, recorded as an exception with that behaviour.

### KNOW-10 Contradictions shown
During each scan, a candidate that contradicts an existing rule is shown to the PM with both rules in words.

### KNOW-11 Rules can be replaced
The PM can replace a rule at any time; the replaced rule is deleted.

### KNOW-12 One set of domain rules
One set of domain rules says how a step reads the product glossary and the product knowledge. A step follows the copy in the workspace, or the plugin's own where there is none.
Reason: no separate mechanisms for loading the glossary and the product knowledge.

### KNOW-13 Reminded in each step that touches the domain
Each step that touches the domain is told again to use the product glossary's terms and to respect the docs tree and the rules of the capabilities it touches. These steps are `interview-me`, `idea-refine`, `brainstorming`, `spec-driven-development`, `spec-generate`, `spec-ai-review`, the plan step, the build, `close-feature`, `onboard-docs` and `ideas`; not `ask-product-pipeline` and `wait-what`.
Reason: it is cheap, makes the AI follow the pointer to the domain rules again and keeps them fresh in context; only these steps need it.

### KNOW-14 An unanswered candidate holds nothing up
A rule candidate the PM does not answer holds back neither the push nor the release; it is not saved and can come up again at the next check. The step shows the candidates and waits for the PM's next message; then it goes on, also when the message leaves candidates unanswered.
