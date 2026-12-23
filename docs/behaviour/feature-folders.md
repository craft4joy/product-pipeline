# Feature folders

Code: FOLD

Keeps everything a feature is planned from, and the spec generated from it, in one folder.

### FOLD-1 One folder per feature
Each feature has one folder in the PM's workspace, named by its ID (`F-<n>`).
Added value: the PM finds a feature's broad-step result, decisions, reviews and spec in one place, and can work on several features at once.

### FOLD-2 Opened by the broad step
When the PM starts a broad step without naming a feature, the step opens a new folder under `features/open/`, with the next free number across `features/open/` and `features/closed/`, and tells the PM the feature's ID.

### FOLD-3 No idea before a feature
The PM opens a feature directly and starts its broad step; there is no idea before it.

### FOLD-4 What the folder holds
The folder holds the broad-step result (intent and one-pager, or design doc), the capability map, one module file per module, the review results, the generated spec (change and rendered spec), and the progress file. When the feature is planned and built in the pipeline, it also holds the plan, the decisions and deferred points of the build, and the changes the PM wanted after it.

### FOLD-5 Every feature has a broad-step result
Every feature has a broad-step result; for a small change it may be short.

### FOLD-6 The folder is the source of a new session
In a new session, and after a compaction, a step takes its inputs from the feature folder (the broad-step result, the module files already written) before it asks anything. After a compaction it keeps the feature ID it was given when the compaction summary names it; otherwise it asks.
Reason: the broad picture got lost when it lived only in the chat.
Added value: a new session can pick up any feature.
Follows: The feature folder is the source

### FOLD-7 Closed after release
After release the folder moves from `features/open/` to `features/closed/`, with its contents unchanged.
Added value: a released feature stays as history of how it was decided.

### FOLD-8 Inputs are reused within a session
Within one session, a step reuses the inputs it already read or wrote and the arguments it was given, instead of taking them again from their source; spec generation is the only exception. It does not tell the PM which inputs came from the session. An input the PM edited by hand is read again when the PM says so.
Reason: faster and cheaper.
Added value: a step that follows the previous one in the same session starts without reading everything again, and without the PM passing the feature ID again.

### FOLD-9 The feature ID can be passed
Every step that works on a feature accepts the feature ID when the PM starts it: "F" or "feature" in any case, an optional hyphen, then the number; or the number alone, with or without leading zeros. The step's command hint shows this. `ask-product-pipeline` accepts it too; `wait-what` and `setup` take no feature ID.
Reason: the PM types the ID as the PM says it.

### FOLD-10 Which feature a step works on
A feature ID that is passed wins. Without one, the step works on the feature this session worked on last. Starting a broad step without a feature ID opens a new feature folder instead, also when the session worked on another feature; `idea-refine` continues a broad step and works on the feature of the session. The release without a passed feature ID names the feature and waits for the PM's yes before it records anything.

### FOLD-11 No feature known: the step asks
With no feature ID passed and no feature earlier in the session, a step asks the PM which feature and lists the open features, one line each; it never guesses, also not when only one is open. With no open feature, it says so and names the broad step. `brainstorming` and `interview-me` do not ask; they open a new feature folder. `ask-product-pipeline` does not ask either; it answers for all open features or for the situation the PM describes.
Reason: a wrong guess writes into the wrong feature folder; one question costs less.

### FOLD-12 An unknown ID is a question
When no feature folder has the passed ID, or what was passed is not an accepted form, the step says so, lists the open features and asks; it does not open a feature folder for that ID.
Reason: an ID that does not fit is always a question, never a guess.

### FOLD-13 A closed feature stays closed
When the passed ID belongs to a closed feature, the step says that the feature is released and stops; the same holds without an ID when the session's last feature has been released since. `ask-product-pipeline` answers with the feature's state.

### FOLD-14 An existing broad-step result is not overwritten silently
When a step of the broad step gets the ID of a feature that already has this step's result, it says so and asks before it changes that result.

### FOLD-15 Decisions of the build are saved as they happen
Each decision of the build is saved in the feature folder at once, with its why and what it costs if it is wrong, in one list in the order the decisions were made. Decisions a user would notice get no group of their own. Deferred points are findings the build did not fix; they stand in the same file, marked as deferred.
