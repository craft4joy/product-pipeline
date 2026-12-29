# Constitution check

Applies at the end of a step, when the call of [the hand-off rules](hand-off.md) printed that something is due, and at the end of every release.

The quick check compares new and changed constitution entries with what the product already has. It is the work of the agent `constitution-checker`, never of this session. What it finds, its script puts into a constitution alignment.

## Start it

Start the agent `constitution-checker` in the background, with this prompt and nothing about the step:

```
Workspace: <workspace, full path>
Plugin: <plugin>, full path
Lines:
<each `due:`, `overruled:`, `out of date:` and `since:` line, as it is, with its mark in square brackets>
```

- Then go on at once: the step's message waits for nothing, and does not mention the check
- No agent tool, or the agent can't be started: leave it, and say nothing. The entries stay due, and the end of the next step starts it
- One you started in this session still runs: start no second one, except at the release with a `since:` line
- It reports back: its report is not for the PM. End that turn without a message about it; the PM's open question or next step stays as it is. The notice comes by itself with the next message that ends a step

## At the release

This takes the place of the call in the hand-off rules. Once the feature folder is moved, run in one call:

`node <plugin>/scripts/constitution-check.ts due <workspace>; node <plugin>/scripts/constitution-check.ts notice <workspace>; node <plugin>/scripts/constitution-check.ts since <workspace> <feature folder>`

- The feature folder lies in `features/closed/` by now
- `since` names the entries that came after the feature was planned, or after its spec when devs built it. It is looked up at every release, also when nothing is due: new entries met only what was merged then, not this feature
- It prints lines that start with `due:`, `overruled:`, `out of date:` or `since:`: start the agent as above. The line that starts with `The check of the constitution found something` is the notice, for the release's message; ignore every other line
- With a `since:` line, start it also while another one still runs, and give it only the `since:` lines then: nothing brings them up again
- With a `since:` line, the prompt also holds:

```
Feature: <feature folder, full path>
Commits:
- <repo>: <commit>..<branch>
```

- One line for each `Repo:` line of `build.md`, with the commit and the branch it names. The branch is gone: the commit of the repo's last `Merged:` line in its place
- The devs built it: `Commits: none known`
