# Tests: Workspace setup

### SETUP-70 The test run comes by a merge request
> The test run reaches a repo on a branch of its own with a merge request, which the PM merges; it brings the buckets for unit, functional and performance tests with it. `setup` waits for its first run, as long as after every push; a test that fails there for a real reason is explained and fixed like every failed run, after a yes of its own. When a step in GitHub doesn't work, for example because the PM has no right to set the lock or GitHub's command-line tool is missing, `setup` says what is missing and what the PM can do; what did work stays.

- **SETUP-70-1** Say yes to the test run in `setup` → the merge request brings the test run with buckets for unit, functional and performance tests
- **SETUP-70-2** Let a test fail for a real reason in its first run → `setup` explains it and fixes it only after a yes of its own
- **SETUP-70-3** Say yes to the test run in `setup` → it comes on a branch of its own with a merge request the PM merges, and `setup` waits for its first run
- **SETUP-70-4** Set up the test run without the right to set the lock → `setup` says what is missing and what the PM can do, and what did work stays
