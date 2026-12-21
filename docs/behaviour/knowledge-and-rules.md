# Knowledge and rules

Code: KNOW

Grows knowledge with every feature: reasons and added values in the docs tree lead to rules the PM confirms, and every planning step uses them before it asks anything.

### KNOW-1 Inside recon before asking
Before a planning step (broad step, capability map, module sessions, spec generation) suggests or asks anything, it reads the rules and the reasons and added values of the docs tree; it does not read past feature folders, because what they decided is in the docs tree.
Added value: the AI does not ask what is already known.

### KNOW-2 Known answers become assumptions
A question the knowledge answers with confidence is not asked; it is stated as an assumption with its source in words (the rule, or the behaviour and its reason), and the PM can correct it; only what the knowledge cannot answer stays a question.
Added value: the AI arrives with precise assumptions, and only the real questions are left for the PM.

### KNOW-3 Asked before reading the code
A planning step does not read the code on its own: a question the docs tree does not answer goes to the PM, with the suggestion to look it up in the code; the code is read only after the PM agrees.
Reason: the PM can simply answer when the PM knows, and looking things up in the code can be expensive.

### KNOW-4 Knowledge scan after each merge
After each merge at release, a scan reads the reasons and added values of the whole docs tree, not only of the merged feature, and looks for rule candidates; a candidate generalises two or more similar reasons or added values, which need not match word for word.
Added value: the PM does not decide the same thing again and again.

### KNOW-5 Candidates shown in words
Each rule candidate is shown with every behaviour it generalises, each with its statement and its reason or added value, never by ID alone.
Added value: the PM judges a candidate without looking anything up.

### KNOW-6 A rule only after the PM confirms
The PM confirms, rewords or rejects each candidate; a rule exists only after the PM confirms it.
Added value: the rules say only what the PM agrees with.

### KNOW-7 Rejected candidates are not proposed again
A rejected candidate is kept with its date and is not proposed again in the same form; a candidate that is already a rule is not proposed either.

### KNOW-8 Rules and behaviours name each other
Each rule names the behaviours it generalises, and each of those behaviours names the rule it follows.

### KNOW-9 A rule always applies
A rule always applies; a behaviour may deviate from it only with the PM's explicit agreement, recorded as an exception with that behaviour.

### KNOW-10 Contradictions shown
During each scan, a candidate that contradicts an existing rule is shown to the PM with both rules in words.

### KNOW-11 Rules can be replaced
The PM can replace a rule at any time; the replaced rule is deleted.
