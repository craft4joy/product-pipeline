# Docs tree

Code: TREE

Describes what the product does and why, one document per capability, above the code; after a release it is the product's truth.

### TREE-1 Behaviour above the code
The docs tree describes what the product does and why, in the product glossary's terms, with no implementation details and nothing about how the code does it.
Added value: the PM looks up what the product does without reading code, so planning is fast and cheap.

### TREE-2 Lives in the code repo
The docs tree lives in the product's code repo, next to the product glossary.

### TREE-3 One document per capability
Each capability has one document with a name, a short code and its behaviours.

### TREE-4 Behaviour IDs for life
Every behaviour has an ID made of its capability's code and a number; the ID stays with the behaviour for life and is never used again, also after the behaviour is removed.
Reason: a spec change adds, modifies or removes a behaviour by its ID, mechanically.

### TREE-5 Reason and added value with the behaviour
A behaviour may carry its reason and its added value; both are optional and never guessed.
Added value: the why is not lost when the feature is closed.
Follows: The why is kept

### TREE-6 Changed only by onboarding and release
The docs tree changes only through onboarding and through the merge at release, never by hand.

### TREE-7 Onboarding, once
Onboarding builds the docs tree of an existing product from its code once: the PM confirms the list of capabilities, then each document one at a time; only a confirmed document enters the tree.
Added value: the PM can start planning on an existing product, and the tree says only what the PM agrees with.
Follows: Lasting knowledge needs the PM's yes

### TREE-8 Onboarding never guesses a why
Onboarding adds a reason or an added value only where a source states it (docs, commit messages) or the PM gives it, and names the source.

### TREE-9 Release started by the PM
Only the PM starts the release of a feature; it records the release, merges the feature's change into the docs tree, runs the knowledge scan and closes the feature folder, in this order, in one run.

### TREE-10 Mechanical merge
At release the feature's change is merged into the docs tree by behaviour ID: an added behaviour goes into the document of its code, a modified one replaces the old text, a removed one goes and its ID is retired. A behaviour with a code not yet in the tree creates the document of its new capability. Documents the change does not touch stay as they are.
Reason: an AI rewrite at release loses details and goes stale.

### TREE-11 No merge when the change does not fit
If the change does not fit the docs tree, or a modified behaviour lost a followed rule or an exception without the change saying so, nothing is merged; the PM sees the problems and the feature is "released, not merged" until the PM fixes the change and runs the release again. The release stops there: no knowledge scan runs, and the feature folder stays open.

### TREE-12 A re-run records the release once
Running the release again after a stop does not record the release a second time.

### TREE-13 The docs tree is the truth after release
While a feature is delivered its spec is the truth; after the release the docs tree takes over.

### TREE-14 No release that cannot merge
Before the release writes anything, it checks that Node is there in the needed version; if not, it names the needed version and stops, and the feature is not recorded as released.
Reason: on Node 24.0 or 24.1 the merge would do nothing and report no error.
