# Issue tracker: Other (example)

An example of the prose workflow `/setup-product-pipeline` writes for a tracker it ships no template for: an issue tracker such as Linear, YouTrack or Azure Boards, where work items have types, live in projects, are linked to each other, and move through a workflow of states. Copy the headings; replace every `<…>` with what holds for your tracker. The skills read this file as instructions, so write each operation the way you would explain it to a new colleague with tool access.

Ideas, the spec issue and implementation tickets live in `<tracker name>`. Decision tickets are never here: they are files in `features/<band>/<ID>/tickets/<band>/`.

## Access

- Through: `<the tool the agent uses: a CLI, an MCP server, an HTTP API with a token from the environment>`
- Check that access works: `<one read-only call, e.g. read the project>`
- Credentials come from the environment; none is written into this repo

## Conventions

- **Create an issue**: `<how: project, issue type, required fields>`
- **Read an issue**: `<how: with description, labels, comments, links, state>`
- **List issues**: `<how: the query language and a sample query>`
- **Replace the body of an issue**: `<how: the description field, and which format it takes>`
- **Comment on an issue**: `<how>`
- **Apply / remove labels**: `<how; or which field stands in for labels>`
- **Close**: `<which transition, and how a closing comment is added>`
- **Make an issue a child of a parent**: `<how: e.g. the parent field, or an epic link>`
- **Blocking**: `<the link type that means "is blocked by", and how it is set>`. An implementation ticket is unblocked when every blocker is in a done state: `<names of the done states>`

## Ideas

Used by `/triage`. The idea file in `ideas/open/` or `ideas/closed/` stays the home.

- **Incoming ideas**: `<the query: project, issue type, state>` that no idea file names in its `Tracker:` line
- **Write back**: the state as its label from `triage-labels.md`, or as `<the workflow transition per state>`, plus a comment; `<what "close" means here>` on the states that end an idea

## Spec issue

Used by `/publish`. One issue per feature; its key is the `Spec issue:` line of the feature's map.

- **Create**: `<project, issue type, title "Spec <ID>: <title>">`
- **Replace the body**: as in **Replace the body of an issue**. Long specs: `<the size limit of the field, and what to do beyond it, e.g. publish to the wiki page and keep only the link here>`
- **Changelog entry**: as in **Comment on an issue**
- **Read review comments** (used by `/collect`, read-only): `<how>`

## Implementation tickets

Used by `/to-tickets` to create, by `/collect` and `/ask-matt` to read.

- **Create**: `<issue type>`, child of `<the spec issue, or an epic created per feature>`, with its blocking links
- **States of a feature's implementation tickets**: `<the query for all children of the parent, with their states>`
- **Decisions made while building** (read-only): the comments of each implementation ticket, and `<how the linked merge requests or pull requests are found and read>`

## States

Only when the tracker's workflow mirrors the feature's lifecycle. The feature's state lives on its map; this table tells `/ask-matt` and `/collect` how to read the tracker, never the other way round.

| State in the tracker | State in the profile |
|---|---|
| `<tracker state>` | `<profile state>` |

## When a skill says "publish to the issue tracker"

Create an issue as in **Create an issue**.

## When a skill says "fetch the relevant ticket"

Read it as in **Read an issue**.
