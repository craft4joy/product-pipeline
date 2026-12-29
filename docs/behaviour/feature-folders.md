# Feature folders

Code: FOLD

Keeps everything a feature is planned from, and the spec generated from it, in one folder.

### FOLD-1 One folder per feature
Each feature has one folder in the PM's workspace, named by its ID (`F-<n>`).
Added value: the PM finds a feature's broad-step result, decisions, reviews and spec in one place, and can work on several features at once.

### FOLD-2 Opened by the broad step
When the PM starts a broad step without naming a feature, with or without naming ideas, the step opens a new folder under `features/open/`, with the next free number across `features/open/` and `features/closed/`, and tells the PM the feature's ID.

### FOLD-3 A feature can start from ideas
The PM can start either way of the broad step from one or more ideas, named by their IDs, for example `interview-me i12 i14`; a number without "I" or "idea" stays a feature ID there. An idea can be picked in both states. An idea ID that is not in the backlog is a question: the step says so and asks before it opens a feature folder. A feature without an idea stays possible.

### FOLD-4 What the folder holds
The folder holds the ideas the feature started from or took in later, the broad-step result (intent and one-pager, design doc, or what the constitution check wrote down), the out-of-scope list, the capability map, one module file per module, the feature constitution with exceptions for places in the code, the rejected candidates, the review results, the generated spec (change and rendered spec) with its list of tests, the results of each check against the spec, with the open gaps and what the PM overruled, and the progress file. When the feature is planned and built in the pipeline, it also holds the plan, the decisions and deferred points of the build, and the changes the PM wanted after it.

### FOLD-5 Every feature has a broad-step result
Every feature has a broad-step result; for a small change it may be short.

### FOLD-6 The folder is the source of a new session
In a new session, and after a compaction, a step takes its inputs from the feature folder (the broad-step result, the module files already written) before it asks anything. After a compaction it keeps the feature ID it was given when the compaction summary names it; otherwise it asks.
Reason: the broad picture got lost when it lived only in the chat.
Added value: a new session can pick up any feature.
Follows: The feature folder is the source

### FOLD-7 Closed after release
After release the folder moves from `features/open/` to `features/closed/`, with its contents unchanged. The only change made to a closed feature is an out-of-scope entry the PM defers in answer to the last message of the release.
Added value: a released feature stays as history of how it was decided.

### FOLD-8 Inputs are reused within a session
Within one session, a step reuses the inputs it already read or wrote and the arguments it was given, instead of taking them again from their source; spec generation is the only exception. It does not tell the PM which inputs came from the session. An input the PM edited by hand is read again when the PM says so.
Reason: faster and cheaper.
Added value: a step that follows the previous one in the same session starts without reading everything again, and without the PM passing the feature ID again.

### FOLD-9 The feature ID can be passed
Every step that works on a feature accepts the feature ID when the PM starts it: "F" or "feature" in any case, an optional hyphen, then the number; or the number alone, with or without leading zeros. The step's command hint shows this. `ask-product-pipeline` accepts it too; `wait-what` and `setup` take no feature ID.
Reason: the PM types the ID as the PM says it.
Follows: The PM types as little as possible

### FOLD-10 Which feature a step works on
A feature ID that is passed wins. Without one, the step works on the feature this session worked on last. Starting a broad step without a feature ID opens a new feature folder instead, also when the session worked on another feature; `idea-refine` continues a broad step and works on the feature of the session. The release without a passed feature ID names the feature and waits for the PM's yes before it records anything.

### FOLD-11 No feature known: the step asks
With no feature ID passed and no feature earlier in the session, a step asks the PM which feature and lists the open features, one line each; it never guesses, also not when only one is open. With no open feature, it says so and names the broad step. `brainstorming` and `interview-me` do not ask; they open a new feature folder. `ask-product-pipeline` does not ask either; it answers for all open features or for the situation the PM describes.
Reason: a wrong guess writes into the wrong feature folder; one question costs less.

### FOLD-12 An unknown ID is a question
When no feature folder has the passed ID, or what was passed is not an accepted form, the step says so, lists the open features and asks; it does not open a feature folder for that ID.
Reason: an ID that does not fit is always a question, never a guess.

### FOLD-13 A closed feature stays closed
When the passed ID belongs to a closed feature, the step says that the feature is released, or closed without a release, and stops; the same holds without an ID when the session's last feature has been released since. `ask-product-pipeline` answers with the feature's state.

### FOLD-14 An existing broad-step result is not overwritten silently
When a step of the broad step gets the ID of a feature that already has this step's result, it says so and asks before it changes that result.

### FOLD-15 Decisions of the build are saved as they happen
Each decision of the build is saved in the feature folder at once, with its why and what it costs if it is wrong, in one list in the order the decisions were made. Decisions a user would notice get no group of their own. Deferred points are findings the build did not fix; they stand in the same file, marked as deferred.

### FOLD-16 Ideas move into the feature folder
When the broad step opens a feature folder from ideas, it copies each idea into the folder with everything it holds and deletes it from the idea backlog. Naming the ideas is the PM's yes to this. The copy is not changed afterwards. An idea always moves as a whole; what the feature leaves out of it is handled like everything else out of scope.
Reason: ideas that are done would pile up in the backlog.

### FOLD-17 Similar ideas move only when the PM says so
When a picked idea links to others, or its initiative holds others, the AI lists them in one question with ID and title and asks which ones to take along; the others stay in the backlog. Without any there is no question.
Reason: they can be a whole cluster on one topic, of which the PM wants to look at only a part today.

### FOLD-24 An idea can join an open feature
The PM can take an idea into a feature that is already open by saying so, or by naming the feature ID and the idea when starting a step. The idea is copied and deleted as when a feature starts from it, and what it asks for is settled like any other change of the feature. The question about similar ideas comes here too. In a round of changes after the build the idea leaves the backlog only with the PM's yes that starts the round. When the idea belongs to a `deferred` entry of the same feature, the entry leaves the out-of-scope list.

### FOLD-18 One out-of-scope list per feature
Everything a feature leaves out stands in one list, `out-of-scope.md` in its feature folder, and nowhere else. Whatever the PM rules out in any step of the planning goes into it: in the broad step when the PM confirms its document, and right away at the capability map, in a module session, in the answers after the AI review and in the answers to gaps the plan step finds. A feature without the list, because its broad step ran before there was one, gets it from the "Not Doing" of its broad-step result the first time a step needs it, each point as `not done`. After the build, leaving something out or taking an entry back waits for the PM's yes that starts the round, like every other change to what gets built; deferring an entry never waits.
Added value: during the feature, one look shows what is out of scope.

### FOLD-19 Not done or deferred
An out-of-scope entry says what is left out, whether it is `not done` (simply left out) or `deferred` (the PM wants to keep it for later), and the reason when there is one. A deferred entry also names the ID of its idea.
Reason: not everything a feature leaves out is worth an idea, for example something a reviewer invented.

### FOLD-20 Only the PM defers
What the AI leaves out itself is `not done`; an entry becomes `deferred` only when the PM says so.

### FOLD-21 A deferred entry becomes an idea right away
When the PM defers an entry, it gets its own idea in the idea backlog, which names the feature and holds the entry's text and reason, marked as the AI's own words where the AI wrote them. When that idea is deleted later, the entry stays as it is.
Added value: the PM can pick it at any time.

### FOLD-22 An entry can change while the feature is open
While the feature is open, the PM can turn a `not done` entry into a `deferred` one, or take an entry back into the feature. Taken back, it becomes a decision in a module file and leaves the list; when it was deferred, its idea is deleted.

### FOLD-23 The build's deferred points are not out of scope
The deferred points of the build are small findings in the code and do not stand in the out-of-scope list. The PM can note one as an idea.

### FOLD-25 The check opens a constitution alignment
When the quick check finds a conflict, an entry that "needs a look at the code", or a global entry the product overrules and "Overruling is shown" wants shown, it opens a constitution alignment by itself, not an idea: a normal feature with the next free ID. One holds everything one check found, and its title names the entries, for example "Constitution alignment: wizard, light green", or the import when they came with one. The PM starts it when the PM wants.
Reason: ideas might just not be picked up.

### FOLD-26 A constitution alignment grows until it is started
While the PM has not started an open constitution alignment, a later check adds to it instead of opening a second one. Once it is started, a new one is opened; it is started with its first step, also when no entry needs a look at the code.

### FOLD-27 A constitution alignment goes the same way as every feature
What the check wrote down is the broad-step result of a constitution alignment; it needs no interview and no `idea-refine`. From the capability map to the release it goes the same way as every feature, also when no behaviour changes, as "A feature that changes no behaviour" says. Before the capability map the thorough check runs, and conflicts that no longer exist are left out. The map has one module per entry, or one for several small ones.
Reason: keep it simple and consistent.
Follows: Keep it consistent

### FOLD-28 A constitution alignment with nothing left
When the thorough check leaves no conflict and no overruled entry over, or after the PM's choices nothing is left to change in the code, the docs tree or the constitution, the AI says so, and the feature is closed after the PM's yes, without a release; it then stands as closed without a release.

### FOLD-29 A feature can start from an initiative
The PM can name one or more initiatives wherever an idea can be named, for example `interview-me in4`, also to take one into an open feature. The AI lists the initiative's ideas with ID and title, numbered, the parked ones apart with their trigger, recommends which ones make a good feature together, and asks about similar ideas outside the initiative in the same question. The PM answers with "all", which includes the parked ones but not the similar ideas outside the initiative, or the ones to take; the others stay in the backlog. Only then is the feature folder opened and are the ideas moved. With a single idea in the initiative and no similar ones there is no question: naming the initiative is the yes. An initiative with only parked ideas can be named too. What else holds for taking ideas into an open feature or a round of changes holds here as well. An initiative ID that is not in the backlog is a question, and nothing is opened or moved before the answer.
Reason: an initiative can be too big for one feature.
Added value: a small or parked idea of the initiative is not forgotten.
Follows: The PM types as little as possible

### FOLD-30 The folder keeps what the initiative said
A feature that starts from an initiative, or takes one in, keeps in its folder, next to the ideas, the initiative's name, its objective and its why as they were then, with the mark when the why is the AI's. They are not changed afterwards. When the PM takes all ideas of an initiative one by one instead of the initiative, the feature did not start from it, and nothing of this is kept.
Follows: The why is kept

### FOLD-31 What stays of an initiative
An initiative with ideas left stays as it is, with its place in Next and its why. When only parked ideas are left, it goes to Later and is not shown. An idea that a feature defers is sorted by the next triage, into the same initiative when it is still there.
