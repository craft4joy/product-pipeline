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
The folder holds the broad-step result (intent and one-pager, or design doc), the capability map, one module file per module, the review results, the generated spec (change and rendered spec), and the progress file.

### FOLD-5 Every feature has a broad-step result
Every feature has a broad-step result; for a small change it may be short.

### FOLD-6 Steps read their inputs from the folder
A step reads its inputs from the feature folder (the broad-step result, the module files already written) before it asks anything.
Reason: the broad picture got lost when it lived only in the chat.
Added value: a new session can pick up any feature.

### FOLD-7 Closed after release
After release the folder moves from `features/open/` to `features/closed/`, with its contents unchanged.
Added value: a released feature stays as history of how it was decided.
