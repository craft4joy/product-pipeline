# Idea backlog

Code: IDEA

### IDEA-1 One file per idea
Each idea has a file of its own, in one folder for all ideas in the PM's workspace, not in a repo of the product; the folder is `ideas/`.
Reason: one file for all ideas already holds 68 entries and is hard to sort.

### IDEA-2 An idea is not a decision
An idea is something the PM may want to do later, still open in how. A solution written in it is a hint to consider, never a decision.

### IDEA-3 Each idea has an ID
Each idea has an ID, `I-<n>`, which it keeps and which is never used again, also after the idea is deleted. The PM can type "I" or "idea" in any case with the number, for example `i12` or `idea 12`. In the skill `ideas` the number alone is enough, also several at once. An ID that is not in the backlog is a question: the AI says so and asks, and changes nothing for it.
Reason: typing numbers is faster and more accurate than typing titles; what is done again and again and can be done deterministically, such as finding the next ID, should be a script.
Follows: What is done again and again is a script
Follows: The PM types as little as possible

### IDEA-4 What an idea holds
An idea holds a title, the PM's words, its state, its date and, when it came up during a feature, that feature. After triage it also holds size, priority, product part, kind and links to similar ideas. It can hold hints for the solution.
Added value: after a feature closes, the PM still sees which ideas came up along the way, apart from the rest of the backlog.

### IDEA-5 One sentence is enough
To note an idea, the PM gives one sentence. The AI adds the title, the date and the feature the session works on, asks nothing, says in one line that the idea is noted, with its ID, and goes on with the work that was interrupted. The PM's words are kept as they are; what the AI adds so that they can be understood later is marked as its own. An idea that clearly has nothing to do with the session's feature does not name it. Without any text, the AI asks what the idea is.

### IDEA-6 Noted in any step
The PM can note an idea in any step of the pipeline, with the skill `ideas` or by saying it, for example "note this as an idea".

### IDEA-7 Only the PM makes an idea
The AI can suggest an idea, but notes it only after the PM says so.

### IDEA-8 Two states
An idea is `new` or `triaged`. There is no state for ideas that are done.
Reason: ideas that are done would pile up.

### IDEA-9 Triage only sorts
Triage suggests for each idea a size (S, M or L, a rough guess), a priority (1, 2, 3 or empty; 1 comes first, empty means not decided), a product part and a kind (bug or enhancement). It does not work out the problem or the solution of an idea and asks no question about them.

### IDEA-10 Triage finds duplicates and similar ideas
Triage compares each idea with all other ideas, by meaning and not by wording. It finds duplicates and links similar ideas to each other.

### IDEA-11 A duplicate is joined
What a duplicate adds goes into the idea that stays, with where it came from; then the duplicate is deleted. The older idea stays, with its ID, and names every feature the joined ideas came from.

### IDEA-12 Triage names what already exists
When the docs tree already describes what an idea asks for, triage says so and names the behaviour that covers it.

### IDEA-13 Triage in one table
The PM starts triage for the ideas the PM names, or for all `new` ones; an idea already triaged can be triaged again. The AI shows its suggestions for all of them in one table, and the PM confirms them in one answer or corrects single ones. An answer counts only for the ideas it names: a correction is saved for its idea, and nothing happens to the others; "ok" confirms the whole table, "rest ok" all the others. The table also shows which duplicates will be joined, which ideas will be deleted and which will be linked. Only then is anything written. An idea the PM says nothing about stays `new`.

### IDEA-14 Product parts are reused
For the product part the AI suggests one the backlog already uses, or the name of a capability of the docs tree; a new one only when none fits.

### IDEA-15 Ideas that are done are deleted
An idea that was picked for a feature, declined, is already there in the product, or is a duplicate, is deleted after the PM's yes; in triage the confirmed table is that yes, and when the PM asks to delete an idea, that is the yes. Links to it are removed from the other ideas. There is no record of declined ideas, so a declined idea can come up again.
Reason: ideas that are done would pile up.

### IDEA-16 Overviews on request
The AI lists the ideas in the backlog when the PM asks, and never saves the list; ideas picked for a feature are no longer in it. The PM can ask for any selection, for example the ideas from one feature, of one priority, size or product part. The PM can also name the order, for example "sorted by size". The same question on the same backlog always gives the same list in the same order. Without a selection it shows the triaged ideas by priority, the empty ones last, then by size, the small ones first, and says how many `new` ones wait for triage. Each idea has one line with its ID and its title; the AI never names an idea by its ID alone. An empty backlog, or a selection without a match, is said in one line.
Reason: what is done again and again and can be done deterministically should be a script.
Follows: What is done again and again is a script

### IDEA-17 An idea can be changed at any time
The PM can change an idea at any time by saying so.

### IDEA-18 One skill for the idea backlog
One skill, `ideas`, covers noting, triage, overviews and changing an idea, for example `ideas triage 12 14`. It reads the product glossary, the docs tree and the rules like every step that touches the domain, but does not challenge the PM's terms as the active glossary habit does. Work on the backlog writes no progress line, also when it happens during a feature.
