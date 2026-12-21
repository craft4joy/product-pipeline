# Glossary

Code: GLOS

Keeps one vocabulary per product, so every step uses the same terms for the same things.

### GLOS-1 Read before writing product content
A step that writes product content (one-pager, design doc, module file, spec, docs tree document) reads the product glossary first. A step that writes no product content does not read it.
Added value: specs, one-pagers and docs read consistently.

### GLOS-2 No product glossary is no blocker
If the product has no product glossary, the step carries on and does not mention that it is missing.

### GLOS-3 Term instead of explanation
A step uses a glossary term instead of explaining again what it means.
Reason: the same concepts were described again and again.

### GLOS-4 No avoided words
A step does not use a word from a term's avoid list for what the term names; it uses the term.
Added value: each product term means one thing, so a dev does not build the wrong concept.

### GLOS-5 New terms are proposed
When a step meets a new or ambiguous term, it proposes it to the PM: the term, a definition of one or two sentences, and the words to avoid.

### GLOS-6 Added only after the PM confirms
A term goes into the product glossary only after the PM confirms it; until then the glossary stays unchanged.
Added value: the vocabulary stays the PM's.

### GLOS-7 One entry per term
Each term has a definition of one or two sentences that says what it is, and may list words to avoid; terms are grouped under headings.

### GLOS-8 One product glossary per product
Each product has one product glossary, in its code repo next to its docs tree.

### GLOS-9 Plugin glossary
The pipeline's own terms are kept in the plugin glossary, used when a skill is written or changed; skills do not read it at runtime. For the pipeline itself, the plugin glossary and the product glossary are the same file.
Reason: the skills already carry its wording.

### GLOS-10 The plugin's own text uses no avoided word
The plugin's own skills, agents and references use no avoided word of the plugin glossary; text taken over unchanged from an upstream is exempt.
