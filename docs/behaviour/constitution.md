# Constitution

Code: CONST

### CONST-1 Seven optional parts
A constitution has seven parts: core principles, interaction principles, design system, coding standards, workflow, spec template, glossary. A part appears only once it holds an entry; an empty or missing part is not created and not mentioned, and a part whose last entry is removed is gone as well. All parts of the product constitution lie in the code repo of the docs home, next to the docs tree.
Reason: common names that people and AI know without a glossary entry; best practices and standards are better than inventing the wheel anew, and nothing is created if it is not needed.
Follows: Standards and best practices before something of our own

### CONST-2 What core principles hold
Core principles say what a product does or never does, and what holds for how it is made as a whole, for example "What is done again and again is a script".

### CONST-3 Interaction principles stand apart
Interaction principles say how using the product feels, with patterns such as "when is there a wizard"; they hold also for a product without a user interface. They never stand in the design system. They are grouped by the seven principles of ISO 9241-110 (suitability for the user's tasks, self-descriptiveness, conformity with user expectations, learnability, controllability, use error robustness, user engagement), and a heading appears only when something stands under it.
Reason: interaction principles will have more changes than the design system.

### CONST-4 One part per entry
A constitution entry stands in one part only. When the AI proposes an entry, it names the part with it; the PM corrects the part or says nothing about it.
Follows: The PM types as little as possible

### CONST-5 The PM can still say "rule"
The PM can say "make this a rule"; the AI understands it as a constitution entry and does not correct the word. The pipeline itself says "constitution entry", "entry", or the name of the part, for example "core principle".
Reason: "rule" would be yet another word next to constitution, core principles and the others.

### CONST-6 Three levels, the more specific one counts
A constitution has three levels: feature, product and global. Where two levels say something about the same point, the more specific one counts: feature over product, product over global. An entry counts everywhere once it is merged into the product or the global constitution; before that it counts only in its own feature.

### CONST-7 Single points or a whole
A single point replaces only the same point of the more general level; the rest of the general level stays. A complete design system or a complete spec template replaces the general one entirely, and nothing is mixed. Complete is one that was imported, or that the PM brings or calls complete; it stays complete when the PM changes single things in it afterwards; a design system that grew entry by entry, and a wish about one section of the spec template, are single points; such a wish is an entry of its own.
Added value: no button of the old design turns up in the new one.

### CONST-8 Overruling is shown
When an entry overrules one of a more general level, the PM sees both texts once, before the entry is confirmed. When the more general entry is new or changes later, both texts are shown once more, once per change: with an entry of the product in the constitution alignment, where the PM keeps the product's entry or drops it and follows the global one; with an entry of an open feature at the start of that feature's next step. Where a product has a complete design system or spec template of its own, new changes of the global one in this part are not shown and open no constitution alignment.
Reason: the overruling might not be intentional.

### CONST-9 Exception or entry
A deviation of one behaviour or of one place in the code is an exception; a deviation of the whole product is an entry in the product constitution.

### CONST-10 Each step reads the parts it needs
Every step that touches the domain reads the glossary, the core principles and the interaction principles. The plan, the build and its review also read the design system, the coding standards and the workflow; the release also reads the workflow; the capability map and the module sessions also the spec template, and the design system when the feature changes something the user sees; the spec generation, the test engineer, the AI review, the checks against the spec, and a step that proposes, adds or changes an entry read all parts. Otherwise the other parts are left out.

### CONST-11 Entries of other open features are seen
An entry of another open feature in the same workspace does not count in this feature. When it matters for what is being planned, the AI says in one line, once per entry and feature, which feature holds it and that it is not merged yet, and the PM says whether this feature follows it already. The AI reads only the feature folders of the workspace for this, not the branches of other features.
Reason: the other feature can still change or never be built.

### CONST-12 Following an entry of another open feature
When this feature follows an entry of another open feature, the entry goes into this feature's constitution as well. It reaches the product with whichever of the two is merged first, and stands there once. When the other feature changes the entry later, this feature keeps its text, and the difference is shown when both come together in the product.

### CONST-13 Contradictions between open features
A new or changed entry is compared with those of the other open features in the workspace; a contradiction is shown with both texts right away. The PM can keep both; then the PM is asked again when the second one is about to reach the product.

### CONST-14 An entry can be brought forward
The PM can bring an entry forward by saying so, for example "take this into the product now". It goes onto a branch of its own that holds nothing else, with a merge request, in the product or, for an entry for all products, in the global constitution, and counts for all features once the PM merged it. Asking for it is the PM's yes to the push and the merge request. The entry then stands in the feature folder as brought forward, and the feature's own branch does not add it a second time. Without a remote the branch stays for the PM to merge by hand; without a docs home the AI says that an entry for the product can't be brought forward yet. When the push fails, the message names the branch and why, nothing is forced, and the entry stays in the feature folder. A complete design system can't be brought forward as a whole, only single entries of it; it goes with the feature's push.
Reason: otherwise an entry never becomes part of the product when its feature is never built.

### CONST-15 Bringing forward is offered
When the PM confirms an entry that clearly does not depend on its feature, or one for all products, the AI offers in one line to bring it forward. The PM can ignore the line; it does not come again for this entry. Accepting needs a yes that names it; an "ok" to the step's question pushes nothing. An entry that depends on what the feature builds is not offered, but the PM can bring it forward all the same.

### CONST-16 New and changed entries are checked once
Only new and changed entries are checked, each once, against what the product already has. For a feature that was planned or built before an entry was merged, the quick check at its release also compares what the feature changed with the entries that came since its plan, or since its spec when devs built it. This comparison runs at every release, also when no entry is due; a conflict it finds goes into a constitution alignment like every other. When the comparison can't run or is cut off, it is not made up for; the entry is compared with everything again when it next changes. New code follows the constitution when it is built and reviewed.

### CONST-17 When an entry is due for the check
An entry of the product constitution is due once it is merged. An entry of the global constitution is due when the global constitution differs from the state this product was last checked against; the workspace remembers the last checked state of both constitutions. At the start of a session a script brings the normal folder of the docs home to the newest merged state, under the conditions that "The normal folder is brought up to date first" names, so an entry merged outside a release is noticed. A product connected to a global constitution for the first time is checked once against all of its entries; `setup` says so in the overview, and the PM's yes covers it. When an entry that overruled a global one is dropped or removed, in the product or in an open feature, the global entry is due again. When it is dropped in a constitution alignment, this one global entry is checked right there, and its conflicts get a module of their own in that same one.
Follows: What is done again and again is a script

### CONST-18 What is not checked
Workflow and spec template are not checked, because they only say how the next work is done; a changed global entry of these parts that a product entry overrules is still shown, as "Overruling is shown" says. Entries that the migration only moved, entries that moved up from this product, and removed entries are not checked; a product entry that overruled a removed global one just stays; what was removed from the design system still counts for the files made from it, as "The build follows the design system" says. A changed entry whose meaning stays the same brings no conflict.

### CONST-19 The quick check runs by itself
The quick check runs without the PM starting it. It compares principles and terms with the docs tree. What can be searched for, such as a colour, a fixed value or a word, a script searches in the code, and the AI reads only the places it finds; this needs no yes of the PM. What neither can tell is marked "needs a look at the code". Without a docs tree a principle is marked so too, and so is what must be searched for in a code repo that can't be searched, for example because its folder is missing; without code there is nothing to check. A conflict names the entry with its level, and the behaviour or the place in the code.
Reason: the PM should not have to remember to update a product, and might not even know about the change.

### CONST-20 The thorough check runs when the PM starts the alignment
The thorough check reads the code for the entries marked "needs a look at the code", and only when the PM works on the constitution alignment; starting it is the yes to reading the code. It reads only where a conflict is possible, and says what it did not read.
Follows: What takes long or costs a lot runs only when the PM chooses it

### CONST-21 The quick check waits for the end of a step
A script looks up at the start of a session and at the release whether something is due, without an AI. The quick check then runs at the end of a step, after its result is saved, and at the end of the release, in the background, so nothing waits for it; never in the middle of a step. The steps that count are those that write a progress line, and the release; not `ask-product-pipeline`, `wait-what`, `backlog` and `setup`. When it can't run or is cut off, the entries stay due, it runs at the end of the next step, and the PM is not told.
Reason: the PM can be deep in thought about a module and wants to finish it.
Follows: What is done again and again is a script

### CONST-22 One line about the check
The PM sees one line about the quick check, with the AI's next message that is not in the middle of a step, in this session or a later one, and only when it found something; the step's question or next step stays the same.

### CONST-23 What is no conflict
An agreed exception is no conflict. A global entry that an entry of the product or of an open feature overrules brings no conflicts in the product.

### CONST-24 Known conflicts are not reported again
A conflict in an open constitution alignment, in a feature that came out of one, or kept as an exception is not reported again. When the entry changes again, its conflicts in a constitution alignment that is not started are replaced by those with the new text. An open constitution alignment is not mentioned at every step; it stands in the list of open features.

### CONST-25 New features follow a new entry right away
A new feature follows a new or changed entry once the entry is merged, also while the constitution alignment for it is open.

### CONST-26 The PM's choice for each conflict
In the module sessions of a constitution alignment the PM chooses for each conflict, or for all of an entry together: fix it here; a feature of its own, which is opened right away with these conflicts and starts with its broad step; keep it as an exception; or change the entry, so that only the conflicts with the new text remain. For a global entry the AI says that this changes it for all products, and also offers to overrule it in this product. The AI suggests a choice for each entry and shows the number of conflicts and an example, not every place. Nothing the product already has is changed before the PM decided.

### CONST-27 Where an exception is recorded
An exception for a behaviour is recorded with that behaviour, one for a place in the code in the product constitution: with the product's entry, or for a global entry under its name. Until then it lives in the feature folder and goes onto the branch with the feature constitution. When the PM only keeps exceptions in a constitution alignment, the plan and the build do just that.

### CONST-28 One global constitution for several products
A product can be connected to at most one global constitution. It has the same seven parts as a product constitution, and every step reads both. For the product it is not a code repo: `setup` does not take it as docs home and takes no commands from it. A product without one works with its product constitution alone, and nothing mentions that it is missing.

### CONST-29 Read from one place, kept current
The global constitution lies in a repo of its own, once on the PC, and is read from there; it is never copied into a workspace or a product; files that the build makes from the global design system for the code are no entry. At the start of a session a script brings its folder to the newest merged state, when nothing uncommitted is in the way. The steps read the last merged state, not edits that are not committed. When the folder can't be brought up to date, the one line at the start of the session says so, and the state on the PC counts.
Follows: One source, never a second one kept by hand
Follows: What is done again and again is a script

### CONST-30 A missing global constitution is named
When the folder of the global constitution is missing or can't be read, the one line at the start of the session says so, and the steps go on without it.

### CONST-31 Only this product, or all?
When a statement of the PM may become an entry, the AI asks in the same question whether it holds only for this product or for all, and suggests one of the two; the yes that confirms the entry takes the suggestion, unless the PM names the other one. The knowledge scan suggests the reach of its candidates in the same way. Without a global constitution the AI does not ask about the reach; when the PM wants an entry for all products then, the AI says that none is connected and names `setup`, and the entry can count for this product.
Follows: Keep it consistent

### CONST-32 How an entry gets into the global constitution
An entry for all products takes the same way as every other: it lives in the feature constitution and counts in this feature right away. With the feature's push it goes onto a branch of the global constitution with a merge request of its own; the PM's one yes to the push covers both. Entries of two products never share a branch or a merge request there, also when their features have the same ID. When the feature is not pushed, the release puts the entry on such a branch and asks for the yes to push it; after a no the feature is closed all the same, and the message names the branch and the command to push it later. Without a remote there, the branch stays for the PM to merge by hand, and the product's own push goes on. A push that fails is named with the branch and why, and nothing is forced. The release does not wait for this merge, but names it as still to do. Once the PM merged it, it counts for every connected product, and the check finds it there as new.
Follows: Keep it consistent

### CONST-33 Entries can move up
When a product is connected, `setup` offers to move entries of the product constitution up into the global one, in one list with a suggestion for each; the PM can also say so later, for example "make this global". An entry that moves up leaves the product constitution, and loses the feature and the behaviours it named. Through `setup` this needs no feature, because the PM confirmed the entries before and their text stays; one yes covers both pushes, and the message says to merge the global one first. Said in a feature, it goes through the feature constitution: removed from the product, added to the global one.
Follows: One source, never a second one kept by hand

### CONST-34 The global constitution names no products
A global entry names no connected product and none of its features or behaviours; an exception to it is recorded only in the product. An entry made on the spot for all products holds the PM's words, but not the feature or the product they came up in.

### CONST-35 Changed without a product
The PM can change the global constitution by hand; what is merged counts as confirmed. It can also be the code repo of a workspace of its own and go through the whole pipeline; there it is the product constitution, whose entries may name its own features and behaviours; the connected products pass over them.
Reason: a company can decide on its own whether it writes it by hand or uses the pipeline for it.
