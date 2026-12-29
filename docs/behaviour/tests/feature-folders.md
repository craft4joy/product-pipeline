# Tests: Feature folders

### FOLD-4 What the folder holds
> The folder holds the ideas the feature started from or took in later, the broad-step result (intent and one-pager, design doc, or what the constitution check wrote down), the out-of-scope list, the capability map, one module file per module, the feature constitution with exceptions for places in the code, the rejected candidates, the review results, the generated spec (change and rendered spec) with its list of tests, the results of each check against the spec, with the open gaps and what the PM overruled, and the progress file. When the feature is planned and built in the pipeline, it also holds the plan, the decisions and deferred points of the build, and the changes the PM wanted after it.

- **FOLD-4-1** Look into the folder of a feature that was generated and checked → it holds the spec with its list of tests, the results of each check, the open gaps and what the PM overruled
- **FOLD-4-2** Look into the folder of a feature built by the pipeline → it also holds the plan, the decisions, the deferred points and the changes wanted after the build

### FOLD-7 Closed after release
> After release the folder moves from `features/open/` to `features/closed/`, with its contents unchanged. The only change made to a closed feature is an out-of-scope entry the PM defers in answer to the last message of the release.

- **FOLD-7-1** (decided by the build) Release a feature with saved check runs, then look into its closed folder → They stay in the closed folder; the last results also stand in the place for released behaviours

### FOLD-9 The feature ID can be passed
> Every step that works on a feature accepts the feature ID when the PM starts it: "F" or "feature" in any case, an optional hyphen, then the number; or the number alone, with or without leading zeros. The step's command hint shows this. `ask-product-pipeline` accepts it too; `wait-what` and `setup` take no feature ID.

- **FOLD-9-1** Start `/spec-test 31` → the check for feature F-31 starts without asking which feature

### FOLD-10 Which feature a step works on
> A feature ID that is passed wins. Without one, the step works on the feature this session worked on last. Starting a broad step without a feature ID opens a new feature folder instead, also when the session worked on another feature; `idea-refine` continues a broad step and works on the feature of the session. The release without a passed feature ID names the feature and waits for the PM's yes before it records anything.

- **FOLD-10-1** Start `/spec-test` alone in a session that worked on F-31 → it asks what to check or create
