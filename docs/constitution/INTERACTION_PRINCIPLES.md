# Interaction principles

## Suitability for the user's tasks

### The pipeline does the upkeep
Sorting, updating and tidying up is done by the pipeline; the PM only corrects.

#### Generalises
- Triage runs by itself, the PM corrects (IDEA-13): keep the upkeep as simple as possible
- The AI makes the groups (IDEA-21): keep the upkeep as simple as possible
- The quick check runs by itself (CONST-19): the PM should not have to remember to update a product
- Tests from before are sorted by the next build (TEST-34)

### The PM is asked only what only the PM can answer
What is known, what is minor, and what has one clearly best answer is settled without a question, and shown so the PM can correct it.

#### Generalises
- Inside recon before asking (KNOW-1): the AI does not ask what is already known
- Known answers become assumptions (KNOW-2): only the real questions are left for the PM
- Fixed without the PM where possible (REV-5): the PM is not forced to answer many small things
- Four kinds of points (KNOW-20)
- What the test engineer finds is settled first (SPEC-18)

#### Exceptions
- The build decides open points itself (SOLO-20): the build also decides what only the PM could answer, because the PM can be away for the whole build
- Where the four kinds hold (KNOW-25): what the PM wants in the interview or in the problem part of `brainstorming` is asked also when the AI has a clear favourite, because only the PM can say what the PM wants
- Where the four kinds hold (KNOW-25): the choice of the direction is asked also when the AI has a clear favourite, which stands there as the recommendation

### The PM types as little as possible
What the PM has to type is short, and close to how the PM would say it.

#### Generalises
- The feature ID can be passed (FOLD-9): the PM types the ID as the PM says it
- Each idea has an ID (IDEA-3): typing numbers is faster and more accurate than typing titles
- Several steps with one number (NEXT-15): writing out steps that are in the order of the flow is annoying
- An "ok" starts the next step (NEXT-16): the PM knows the next step and does not want to write it out
- One part per entry (CONST-4)
- A feature can start from an initiative (FOLD-29): a small or parked idea of the initiative is not forgotten
- Each initiative has an ID (IDEA-24)
- The PM answers the choice in one message (IDEA-37)

### What the PM said once holds from then on
What the PM has decided or corrected once is not asked again, and the PM does not have to repeat it.

#### Generalises
- Knowledge scan with every check (KNOW-4): the PM does not decide the same thing again and again
- Asked on the spot about a constitution entry (KNOW-15): the PM does not have to give the same correction again in a later session or feature
- A later run asks only about what is new (SETUP-16)
- What the PM changed stays (SETUP-54): the PM doesn't want to be asked whether to keep manual changes
- What the PM set stays (IDEA-40)

## Self-descriptiveness

### No technical knowledge needed
What the PM reads and decides is about problems, users and behaviour, in words that need no code. Technical details come only when the PM asks.

#### Generalises
- An overview before anything is written (SETUP-3): a PM who isn't technical can't judge hook code or settings
- Terms explained before they are used (DOCS-7): the reader is strong in features and specs, and doesn't know Claude Code or the pipeline's terms
- The PM sees only the gaps (CHECK-20)

### The PM does not have to remember or look up anything
What the PM needs for the next decision is in the message itself.

#### Generalises
- Every step names the next one and stops (NEXT-3): the PM never wonders what to do now
- Where a feature stands (NEXT-5): the PM picks up where the PM left off, without remembering it
- Which skill fits (NEXT-7): the PM does not have to know all skills
- Candidates shown in words (KNOW-5): the PM judges a candidate without looking anything up
- The choice comes after the release (NEXT-18): the PM never wonders what to do now

## Conformity with user expectations

### Keep it consistent
The same kind of thing goes the same way everywhere, so that the PM knows what to do and what follows. A shorter way for a single case is no reason for a way of its own.

#### Comes from
- "both have the same flow, see 'keep it simple and consitent', even if that means an empty spec" (F-23), about whether a constitution alignment without a change of behaviour skips the spec

#### Generalises
- A constitution alignment goes the same way as every feature (FOLD-27): keep it simple and consistent
- A feature that changes no behaviour (SPEC-16)
- A repo can lie outside the workspace (SETUP-59): the global constitution, for example, is saved only once on the PC and loaded into every workspace
- Only this product, or all? (CONST-31)
- How an entry gets into the global constitution (CONST-32)

## Controllability

### What takes long or costs a lot runs only when the PM chooses it
A step or a look-up that takes long or costs a lot does not run by itself; the PM chooses it.

#### Generalises
- Several steps with one number (NEXT-15): some steps, such as the AI review, take time and cost a lot, so the PM chooses each time
- Asked before reading the code (KNOW-3): the PM can simply answer when the PM knows, and looking things up in the code can be expensive
- Other open features are not looked up (TREE-19): it costs extra time and a fresh look at the repo, and only adds value when several people work on the same repo
- The thorough check runs when the PM starts the alignment (CONST-20)
- An existing backlog is moved over once (IDEA-41)
- The PM starts the check of a build (CHECK-15)
- Missing tests are created on request (CHECK-33)
