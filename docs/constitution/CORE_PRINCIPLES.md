# Core principles

### A guard blocks only what is certain
An unclear case, or a check that fails, lets the action through.

#### Generalises
- Shell commands are not judged by their text (SETUP-21): an earlier hook interpreted the text and blocked too much by mistake
- Secrets guard (SETUP-23): the earlier guard also blocked text that only mentions an env file
- A hook says what it did (SETUP-25): a broken hook must not stop all work

### Independent testing
Whether the product does what was agreed is checked by someone other than the one who built it. What is expected comes from the spec or the docs tree, never from the finished work.
Source: "independence of testing" (ISTQB; Myers, *The Art of Software Testing*) and specification-based testing, looked at. Ours: both in one principle, and "someone" can be another AI.

#### Generalises
- Another AI makes a test runnable (CHECK-27): a misunderstanding of the builder must not get into the test
- Not taken from the code (CHECK-35): a test taken from the code would only say that the code does what it does

### Keep it simple wherever possible
The product gets no extra checks, warnings or safeguards for small risks, and no parts for rare cases. When two solutions solve the problem, the simpler one is taken.

#### Comes from
- "just overkill": a check whether an idea was committed to git before it is deleted (F-17)

#### Generalises
- The build follows the coding standards (SOLO-65)

### Lasting knowledge needs the PM's yes
Nothing enters the glossary, the constitution or, through onboarding, the docs tree before the PM confirms it.

#### Generalises
- Added right after the PM confirms (GLOS-6): the vocabulary stays the PM's
- An entry only after the PM confirms (KNOW-6): the rules say only what the PM agrees with
- Onboarding, once (TREE-7): the tree says only what the PM agrees with
- A task that can't follow an entry (SOLO-66)
- One list, one yes for the migration (SETUP-65)
- Confirming an import (DESIGN-7)

### One source, never a second one kept by hand
Each fact is changed in one place, the most general text it holds for; more specific texts point to it. The docs tree may repeat it, with the reason; a constitution entry counts as a reason.

#### Comes from
- "the more general rule rules-format has to keep the information that is in a more specific rule rules-on-the-spot (which then in turn does not need the info)" (F-20)
- "it's okay for duplicates in docs-tree and sth else, as docs-tree should include the reason for the behaviour, and an existing rule is a valid reason" (F-20)

#### Generalises
- Never edited by hand (SPEC-2): hand edits drift from the decisions they came from
- Changes go through the module files (MOD-10): the spec stays consistent with the decisions
- Repos and links are listed once (SETUP-9): two lists drift apart
- General information stands in the general text (SKILL-8)
- One place for each fact (DOCS-17)
- Steps with a moment stand in the workflow (SETUP-63)
- Read from one place, kept current (CONST-29)
- Entries can move up (CONST-33)
- The build follows the design system (DESIGN-10)
- What was changed in a method (DOCS-18): the PM can see where they followed an existing practice, check whether it has changed since, and judge whether their own change is a good addition or cripples the original

#### Exceptions
- The domain rules are copied into the workspace (SETUP-14): the domain rules are copied, because a pointer into the plugin breaks with every plugin version

### Standards and best practices before something of our own
Standards and best practices come before inventing something of our own.

#### Generalises
- Seven optional parts (CONST-1): best practices and standards are better than inventing the wheel anew
- What the design system holds (DESIGN-1): standards are better than inventing the wheel anew
- Outside recon on demand (BRD-3): the PM does not reinvent a common solution
- The practices, with name and source (DOCS-15): this is not some homebrew thing, but based on best practices and methods

### Taken over as it is, unless a deviation adds value
A part or concept taken over from an upstream stays as it is there; the pipeline deviates from it only where that adds real value.

#### Generalises
- Two choices at the end (SOLO-32): push and keep stay as in the upstream; leaving out the local merge adds value, because no feature reaches the base branch without the PM's merge
- A newer spec version is not checked (SOLO-10): the risk is minimal, so a check of our own adds nothing
- All tests run before the first task (SOLO-17): the step already tells the PM something, and the PM can ask what went wrong
- One flow for every change after the build (SOLO-35): a flow of our own adds value, because every change behaves the same, so the PM knows what to do and what follows
- A skill with best practices for skills (SKILL-1): PMs have an out-of-the-box way to create their own skills in their workspace

### The broad idea before the detail
The problem and the direction are settled before any detail.

#### Generalises
- Broad before detail (BRD-1): the PM does not specify the wrong solution well
- Capability map after the broad step (MOD-1): the PM settles details without losing the whole

### The feature folder is the source
What a later session needs is saved in the feature folder; nothing rests on the chat alone.

#### Generalises
- The folder is the source of a new session (FOLD-6): the broad picture got lost when it lived only in the chat; a new session can pick up any feature
- Generate from the folder alone (SPEC-1): every behaviour of the spec must trace back to a decision in a module file; a new session can pick up any feature

### The knowledge grows with every run
What a step finds out about the product goes, with the PM's yes, to where the next steps read it: the docs tree or the constitution. A gap in it is closed there, not only in the result at hand. So each run starts from better knowledge than the one before, and does better.

#### Comes from
- "the more you run it, the better the knowledge it holds, the better it performes" (F-27), about gaps that the tests find

#### Generalises
- An unclear existing behaviour becomes clear (CHECK-11): the more the pipeline runs, the better the knowledge it holds
- Unclear points in one message per capability (CHECK-36): the more the pipeline runs, the better the knowledge it holds

### The PM's side comes first
The pipeline is made for planning a product; building is an extra for small projects of one's own. When the two compete, planning wins.

#### Comes from
- "Focus will alway stay more on product owner "side" of the workflow, the engineering part is not the main focus" (F-27), from the PM's notes in `my-thoughts.md`

### The why is kept
Whatever is decided is saved with its why, as far as the PM gave one; it is never guessed.

#### Generalises
- Decisions with their why (MOD-6): the why survives into the docs tree
- Reason and added value with the behaviour (TREE-5): the why is not lost when the feature is closed
- What the result holds (BRD-7): the "why this way" is not lost
- The folder keeps what the initiative said (FOLD-30)
- Joining and splitting keep the place and the why (IDEA-44)
- The why instead of a score (IDEA-28): an initiative that only makes the following features easier can come first

### What is done again and again is a script
What will be done again and again and can be done deterministically should be a script.

#### Generalises
- Each idea has an ID (IDEA-3): finding the next ID is done again and again and can be done deterministically
- Any selection on request (IDEA-16): the same question on the same backlog always gives the same list in the same order
- Mechanical merge (TREE-10): an AI rewrite at release loses details and goes stale
- The workspace updates itself (SETUP-42): the PM does not want to run `setup` by hand for a migration
- When an entry is due for the check (CONST-17)
- The quick check waits for the end of a step (CONST-21): the PM can be deep in thought about a module and wants to finish it
- Read from one place, kept current (CONST-29)
- The import converts (DESIGN-3)
- The overview: Now, Next, Later (IDEA-33): what comes next stands on top, what else there is below
- The tests lie next to the docs tree (TREE-26)
- Nothing without a test (CHECK-7)
- Which behaviours have no test (CHECK-32): creating the tests for existing code all at once can take long and is expensive, so the gap is allowed

### What is written down names its source
What is taken over, assumed or derived says in the same place where it comes from: a text adapted from an upstream names it, and an assumption names what it is based on. A practice or method we use or adapt is written down with its source, the date we looked at it, what we changed and why. What is purely our own is marked as our own.

#### Comes from
- "the transparency of the source is important and should be kept […], this is very important for future changes and maintaining the skills" (F-20), when the check of our texts had removed the lines "Adapted from …"
- "not only for upstream, but also valid for e.g. assumptions, etc." (F-20)
- "so that I can see what was purely my own idea and where did I already orient myself on existing practices and can check if these practices did evolve since then and if my adaption is a good addition or cripples the original practice" (F-24)

#### Generalises
- An adapted text names its source (SKILL-7): very important for future changes and for maintaining the skills
- The why instead of a score (IDEA-28): an initiative that only makes the following features easier can come first
- What was changed in a method (DOCS-18): the PM can see where they followed an existing practice, check whether it has changed since, and judge whether their own change is a good addition or cripples the original
- What is our own is named (DOCS-19): the PM can see what was purely their own idea
