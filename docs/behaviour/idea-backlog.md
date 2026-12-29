# Idea backlog

Code: IDEA

### IDEA-1 One file per idea
Each idea has a file of its own, in one folder for all ideas in the PM's workspace, not in a repo of the product; the folder is `ideas/`.
Reason: one file for all ideas already holds 68 entries and is hard to sort.

### IDEA-2 An idea is not a decision
An idea is something the PM may want to do later, still open in how. A solution written in it is a hint to consider, never a decision.

### IDEA-3 Each idea has an ID
Each idea has an ID, `I-<n>`, which it keeps and which is never used again, also after the idea is deleted. The PM can type "I" or "idea" in any case with the number, for example `i12` or `idea 12`. In the skill `backlog` the number alone is enough, also several at once. An ID that is not in the backlog is a question: the AI says so and asks, and changes nothing for it.
Reason: typing numbers is faster and more accurate than typing titles; what is done again and again and can be done deterministically, such as finding the next ID, should be a script.
Follows: What is done again and again is a script
Follows: The PM types as little as possible

### IDEA-4 What an idea holds
An idea holds a title, the PM's words, its state, its date and, when it came up during a feature, that feature. After triage it also holds its initiative, size, priority, product part, kind and links to similar ideas. A parked idea also holds that it is parked and its trigger, when it has one. It can hold hints for the solution.
Added value: after a feature closes, the PM still sees which ideas came up along the way, apart from the rest of the backlog.

### IDEA-5 One sentence is enough
To note an idea, the PM gives one sentence. The AI adds the title, the date and the feature the session works on, asks nothing, says in one line that the idea is noted, with its ID, and goes on with the work that was interrupted. The PM's words are kept as they are; what the AI adds so that they can be understood later is marked as its own. An idea that clearly has nothing to do with the session's feature does not name it. Without any text, the AI asks what the idea is.

### IDEA-6 Noted in any step
The PM can note an idea in any step of the pipeline, with the skill `backlog` or by saying it, for example "note this as an idea".

### IDEA-7 Only the PM makes an idea
The AI can suggest an idea, but notes it only after the PM says so.

### IDEA-8 Two states
An idea is `new` or `triaged`. There is no state for ideas that are done.
Reason: ideas that are done would pile up.

### IDEA-9 Triage only sorts
Triage gives each idea its initiative, once the backlog has initiatives or is new, a size (S, M or L, a rough guess), a priority (1, 2, 3 or empty; 1 comes first, empty means not decided or not sure), a product part and a kind (bug or enhancement). The priority counts only within the initiative: 1 means first within this initiative. Triage does not work out the problem or the solution of an idea and asks no question about them.

### IDEA-10 Triage finds duplicates and similar ideas
Triage compares each idea with all other ideas, by meaning and not by wording. It finds duplicates and links similar ideas to each other.

### IDEA-11 A duplicate is joined
What a duplicate adds goes into the idea that stays, with where it came from; then the duplicate is deleted. The older idea stays, with its ID, and names every feature the joined ideas came from.

### IDEA-12 Triage names what already exists
When the docs tree already describes what an idea asks for, triage says so and names the behaviour that covers it.

### IDEA-13 Triage runs by itself, the PM corrects
When the PM asks for the overview or wants to choose what comes next, triage first sorts the `new` ideas, without a table to confirm and without a question, and the answer already holds them. The PM can also ask for triage at any time, for all `new` ideas or for named ones; an idea already triaged can be triaged again. Noting an idea never starts triage.
Reason: keep the upkeep as simple as possible.
Added value: after noting an idea, the PM can go back to sleep or to the current feature.

### IDEA-14 Product parts are reused
For the product part the AI suggests one the backlog already uses, or the name of a capability of the docs tree; a new one only when none fits.

### IDEA-15 Ideas that are done are deleted
An idea that was picked for a feature, declined, is already there in the product, or is a duplicate, is deleted after the PM's yes; the yes to a numbered suggestion of triage is that yes, and when the PM asks to delete an idea, that is the yes. Links to it are removed from the other ideas. There is no record of declined ideas, so a declined idea can come up again.
Reason: ideas that are done would pile up.

### IDEA-16 Any selection on request
Besides the overview, the PM can ask for any selection of ideas, for example the ideas from one feature, of one initiative, objective, priority, size or product part, or the parked ones, and can name the order, for example "sorted by size". The AI never saves the list; ideas picked for a feature are no longer in it. The same question on the same backlog always gives the same list in the same order. Each idea has one line with its ID and its title; the AI never names an idea by its ID alone. A selection without a match is said in one line.
Reason: what is done again and again and can be done deterministically should be a script.
Follows: What is done again and again is a script

### IDEA-17 An idea can be changed at any time
The PM can change an idea at any time by saying so.

### IDEA-18 One skill for the idea backlog
One skill, `backlog`, covers noting, triage, the overview, the choice of what comes next, the move of an existing backlog, and changing ideas, initiatives and objectives, for example `backlog triage 12 14`. It was called `ideas` before; that name is gone, without a second skill that points to the new one. It reads the product glossary, the docs tree and the constitution like every step that touches the domain, but does not challenge the PM's terms as the active glossary habit does. Work on the backlog writes no progress line, also when it happens during a feature.
Reason: it does more than manage single ideas.

### IDEA-19 Three levels
The idea backlog has three levels: an objective groups initiatives, an initiative groups ideas. Each initiative belongs to one objective, and each triaged idea to one initiative, except in a backlog that is not moved over yet, whatever its size; an idea worth several features can be an initiative by itself. Objectives and initiatives are kept in the PM's workspace with the ideas, not in a repo of the product.
Reason: ideas have very different sizes, because the PM writes them down to get them out of their head, and a small one can be a detail of something bigger.
Added value: the PM compares a few initiatives instead of 75 ideas.

### IDEA-20 What an objective and an initiative say
The sentence of an objective or an initiative is its name. An objective says in one sentence what should get better in the product; about 5 to 7 are the aim, not a limit, and they have no order. An initiative says in one sentence which problem or wish is worth tackling; it groups ideas by the problem, not by the part of the product.
Reason: the product part groups the ideas only a little; an order of the objectives could change with every feature.

### IDEA-21 The AI makes the groups
The AI creates objectives and initiatives by itself and puts the ideas into them, without asking first; the PM corrects what does not fit. It uses an initiative that is there when the idea fits its problem and makes a new one only when none fits, and does the same with objectives. An idea that fits nowhere gets an initiative of its own; there is no initiative or objective for "miscellaneous".
Reason: keep the upkeep as simple as possible.

### IDEA-22 The AI does not rebuild the groups
The AI does not rename, join, split or delete an objective or an initiative that is already there by itself. When an initiative clearly holds two different problems, or two initiatives the same one, it suggests splitting or joining them.

### IDEA-23 The PM can change the groups at any time
The PM can rename, join, move or delete an objective or an initiative at any time by saying so, and move an idea to another initiative. When an initiative is deleted, its ideas become `new` and are sorted by the next triage, which does not make the deleted initiative again; what the PM set on them stays. When an objective is deleted, the AI puts its initiatives under other objectives right away, with their place in Next and their why; an initiative the PM moves to another objective keeps both too.

### IDEA-44 Joining and splitting keep the place and the why
Two joined initiatives keep the ID and the place of the one that stands higher in Next, or of the older one when neither is in Next, and the whys of both. When an initiative is split, one part keeps the ID, the place and the why; the other is a new initiative in Later.
Follows: The why is kept

### IDEA-24 Each initiative has an ID
Each initiative has an ID, `IN-<n>`, which the PM can type in any case, for example `in4`, and which is never used again. Whatever the PM reads shows the initiative's name with it.
Follows: The PM types as little as possible

### IDEA-25 Empty groups disappear
An initiative exists as long as it has ideas, an objective as long as it has initiatives. When the last one is picked, deleted or moved, the group disappears; the initiatives after it in Next move up.
Reason: consistency, both behave the same.

### IDEA-26 Next and Later
Each initiative is Next or Later; a new one is Later. What is being built now are the open features, not a third mark on an initiative. The initiatives in Next have an order, those in Later have none.

### IDEA-27 Only the PM decides what is Next
Only the PM decides which initiatives are in Next, in which order, for example by saying "this before that", and why; the AI can suggest it. The PM can change it at any time. Next holds five at most: when the PM puts in a sixth, the AI asks which one goes to Later and changes nothing before the answer.

### IDEA-28 The why instead of a score
The why of an initiative's place in Next is saved in words: a must-do, urgency, gain, dependencies, what it makes easier afterwards. A why of the PM is saved in the PM's words, one from the AI is marked as the AI's. There are no scores. When the PM gives no why, the AI does not ask for it and leaves it empty. An initiative that goes back to Later keeps its why.
Reason: one priority number mixes all of these.
Added value: an initiative that only makes the following features easier can come first.
Follows: The why is kept
Follows: What is written down names its source

### IDEA-29 Parked ideas
An idea can be parked: it waits for a date, an event or an answer, or without any trigger. It keeps its initiative. Parked is not a third state: a `new` idea can be parked as well as a `triaged` one. The PM can park an idea or end its parking at any time. When a parked idea is joined with one that is not parked, the joined idea is not parked; when only parked ideas are joined, it stays parked, with the trigger of the oldest.
Reason: some ideas come in two years or never, and the PM still wants them written down.
Added value: it comes up again when the PM picks its initiative.

### IDEA-30 Parked ideas are counted, not shown
A parked idea is not shown in the overview, only counted, until its trigger comes. An initiative with only parked ideas is not shown either, and neither is an objective with only such initiatives; when the initiative was in Next, it gives up its place and keeps its why. When an idea that is not parked joins or a parking ends, the initiative is shown again, in Later. The PM can ask for the parked ideas at any time and sees each with its trigger. Any other list of ideas leaves out the parked ones and says how many of them would fit too.

### IDEA-45 An idea that is back is named once
The parking of an idea ends the first time the AI shows the overview, the choice or a list of ideas after its trigger has come; that message names the idea as back, and later ones do not. Each time the AI sees by itself that a date has come, or an event the workspace shows, such as the release of a feature.
Added value: an idea does not slip back unnoticed.

### IDEA-31 A whole initiative can be parked
The PM can park a whole initiative, which parks all its ideas. An idea that already had a trigger keeps it, and an idea that joins later is not parked. Ending the parking of the initiative brings back the others at once.

### IDEA-32 The AI parks only what waits by its words
Triage parks an idea by itself only when the PM's words say that it waits or is for much later, for example "when we have the first customer"; that becomes the trigger. Otherwise it can only suggest parking. An idea whose parking has ended is not parked again by triage itself.

### IDEA-33 The overview: Now, Next, Later
Asked for an overview, the AI shows the open features under Now, one line each with ID, name and state, the oldest first; then the initiatives in Next in their order, each with ID, name, objective, why and the number of its ideas; then those in Later, grouped by objective, each with ID, name and the number of its ideas; and at the end the number of parked ideas. The number of ideas of an initiative leaves out the parked ones. An empty part is left out, except that an empty Next is said in one line, as is an empty backlog. The overview is never saved, and the same backlog always gives the same one.
Reason: the PM wants to follow ProdPad, whose roadmap goes by Now, Next and Later with the objective named on each initiative; grouping Later by objective is our own.
Added value: what comes next stands on top, what else there is below.
Follows: What is done again and again is a script

### IDEA-34 One initiative in detail
Asked for one initiative, the AI shows its objective, its why and its ideas with ID and title, by priority, the parked ones last with their trigger.

### IDEA-35 Choosing what comes next in one message
The PM starts the choice by asking for it, for example "what should I build next?"; it never starts by itself. One message holds, in this order, what triage sorted, the overview, the ideas that are back from parking, the question which of the other events or answers that parked ideas wait for have come, each with its idea, the numbered suggestions of triage, and last the AI's suggestion for Next. An overview has the same parts without the question and the suggestion for Next. Ideas parked without a trigger are not listed, and without an idea waiting for an event or an answer the question does not come.

### IDEA-36 The AI suggests by comparing
The suggestion says which initiatives to take into Next, which to move to Later, and the order, with why; when Next is empty, it names three to five, or fewer when there are fewer. The AI compares the initiatives with each other and uses no scores. It recommends one as the first and says why it comes before the second.

### IDEA-37 The PM answers the choice in one message
"ok" takes the suggestion for Next with its why, and nothing else; other words change it. When the PM names an event that has come, its ideas are back, and the AI changes its suggestion only when this makes a difference, and says so. After the answer the AI names the next step: starting a feature from the first initiative. Without an answer, Next stays as it is.
Follows: The PM types as little as possible

### IDEA-38 Suggestions that need a yes
After what it sorted, triage lists numbered suggestions: which idea is a duplicate of which, which one the product already covers, which initiatives to split or join, and which ideas to park. The PM answers in one message, for example "ok" for all or "1 yes, 2 no". In the choice, where "ok" takes the suggestion for Next, they need their numbers or words that name them. Until then these ideas stay in the backlog, sorted like the others. After a no, or without an answer, two ideas named as duplicates are linked as similar, and the same suggestion does not come again by itself.

### IDEA-39 What triage tells
Triage says in a few lines where each idea went, with its ID and title, which initiatives and objectives are new, and which ideas it parked, with their trigger. It does not list size, priority, product part and kind. When there was nothing to sort, it says nothing. The PM corrects by saying so, for example "i110 belongs to the glossary initiative"; the correction is saved right away and changes nothing else.

### IDEA-40 What the PM set stays
A later triage does not change what the PM set or corrected, also when the PM asks to triage that idea again. The priorities of the other ideas in the initiative stay as they are.
Follows: What the PM said once holds from then on

### IDEA-41 An existing backlog is moved over once
When the backlog holds triaged ideas but no initiative, and the PM asks for the overview, triage or the choice, the AI offers to sort them once, names how many there are and that it takes a while, and starts after the PM's "ok". Until then, and after a no, noting, picking and changing ideas works as before; triage sorts as otherwise, only without an initiative; and the overview and the choice show the triaged ideas by priority, the empty ones last, then by size, the small ones first. The choice adds that choosing between initiatives needs the move. The offer comes again the next time the PM asks for the overview or the choice. A new or empty backlog gets no offer.
Follows: What takes long or costs a lot runs only when the PM chooses it

### IDEA-42 What the move does
The AI reads all ideas first, `new` ones too, then creates the objectives and initiatives and puts every idea into one. Every idea keeps what it holds; its old priority now counts within its initiative and is not turned into Next or Later. All initiatives start in Later. The move parks, joins and deletes nothing by itself; it only suggests it. All ideas are `triaged` afterwards. After an interruption, what is sorted stays; the overview then shows the initiatives, names in one line how many ideas are left, and sorts them when the PM says so or asks for triage.
Reason: a hidden idea is easily overlooked.

### IDEA-43 What the PM sees after the move
One message shows each objective with its initiatives and each initiative with its ideas, by ID and title, then the numbered suggestions, and names the choice of what comes next as the next step. This list of all ideas by initiative comes only with the move. Nothing has to be confirmed: the groups are saved, and the PM corrects by saying so. When the groups as a whole do not fit, the PM can have them made again at any time, with what the PM says about them; what the PM corrected before stays, and so do the initiatives in Next with their order, and every initiative with a why. An initiative that stays keeps its ideas too, and what the PM renamed or joined stays as well.
Reason: keep the upkeep as simple as possible.
