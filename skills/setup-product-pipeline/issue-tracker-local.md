# Issue tracker: Local Markdown

Ideas and implementation tickets for this repo live as markdown files next to the features. There is no spec issue: the generated file is the spec, and at most a wiki page copies it.

## Conventions

- One idea per file: `ideas/open/<NNNN>-<slug>.md` or `ideas/closed/<NNNN>-<slug>.md`, numbered from `0001`; `Status:` derives the band
- One feature per directory: `features/<band>/<ID>/` (`open/` before the profile's `truth-handover` state, `closed/` from it)
- The spec is `features/<band>/<ID>/<ID>-spec.md`, generated, never edited by hand
- Implementation tickets are one file each at `features/<band>/<ID>/implementation-ticket/<band>/<NN>-<slug>.md`, numbered from `01`, never a single combined file
- State is recorded as a `Status:` line near the top of each idea and each implementation ticket (the idea states: `IDEA-FORMAT.md` of the `triage` skill)
- Comments and conversation history append to the bottom of the file under a `## Comments` heading

## Ideas

Used by `/triage`. The idea file is the idea; nothing is imported and nothing is written back.

## Spec issue

None. With a local issue tracker `/publish` writes no spec issue; a wiki page, when `publish.wiki` is on, follows `docs/agents/publish.md`.

## Implementation tickets

Used by `/to-tickets` to create, by `/collect` and `/ask-matt` to read.

- **Blocking**: a `Blocked by: NN, NN` line near the top. An implementation ticket is unblocked when every file it lists is done.
- **States of a feature's implementation tickets**: the `Status:` line of each file under `features/<band>/<ID>/implementation-ticket/<band>/`; claim, close and move follow `wayfinder/TICKET-FORMAT.md`, "Implementation ticket lifecycle".
- **Decisions made while building**: written by whoever builds into the implementation ticket file, one dated line each under `## Decisions during the build`.

## When a skill says "publish to the issue tracker"

Create a new file under `features/<band>/<ID>/implementation-ticket/open/` (creating the directory if needed).

## When a skill says "fetch the relevant implementation ticket"

Read the implementation ticket file at the referenced path. The user will normally pass the path or the number directly.
