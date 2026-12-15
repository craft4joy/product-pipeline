# Issue tracker: Jira

Ideas, the spec issue and implementation tickets for this repo live as Jira issues. Decision tickets are never here: they are files in `features/<band>/<ID>/tickets/<band>/`.

Fill every `<…>` during setup; delete what does not apply.

## Access

- Site: `<https://your-site.atlassian.net, or the Jira Server / Data Center address>`
- Project key: `<KEY>`
- Through, first that is available:
  - The Atlassian MCP server of `.mcp.json`: tools named `jira_*` (e.g. `jira_get_issue`, `jira_search`, `jira_create_issue`)
  - The REST API with `curl`: base `<site>/rest/api/2`; credentials from the environment (loaded by `scripts/start.sh`, names in `.env.example`), never written into this folder:
    - Cloud: `ATLASSIAN_USERNAME` (account email) + `ATLASSIAN_TOKEN`, basic auth; site in `JIRA_URL`
    - Server / Data Center: `JIRA_PERSONAL_TOKEN`, bearer auth
- Check that access works: read the project (`jira_get_all_projects`, or `GET /rest/api/2/project/<KEY>`); it must return the project

## Conventions

- **Create an issue**: project `<KEY>`, issue type, summary, description (`jira_create_issue`, or `POST /rest/api/2/issue`). Required fields beyond these: `<none, or the field ids and values>`
- **Read an issue**: with description, labels, comments, issue links, status (`jira_get_issue`, or `GET /rest/api/2/issue/<KEY-n>?fields=*all&expand=renderedFields`)
- **List issues**: JQL (`jira_search`, or `GET /rest/api/2/search?jql=…`). Sample: `project = <KEY> AND labels = needs-triage ORDER BY created DESC`
- **Replace the body of an issue**: overwrite the `description` field (`jira_update_issue`, or `PUT /rest/api/2/issue/<KEY-n>`). Format: Jira wiki markup on API v2; the MCP server converts markdown. Mermaid is not rendered: keep the block as a code block
- **Comment on an issue**: `jira_add_comment`, or `POST /rest/api/2/issue/<KEY-n>/comment`
- **Apply / remove labels**: the `labels` field, `update: { labels: [{ add: "<label>" }, { remove: "<label>" }] }`. Jira labels carry no spaces
- **Close**: post the explanation as a comment first, then the transition to `<Done, or your done transition>` (`jira_transition_issue`, or `GET` then `POST /rest/api/2/issue/<KEY-n>/transitions`)
- **Make an issue a child of a parent**: the `parent` field, `{ "key": "<parent KEY-n>" }`. The parent is an Epic on company-managed projects, any higher level on team-managed ones
- **Blocking**: issue link type `Blocks` (outward "blocks", inward "is blocked by"), set with `jira_create_issue_link` or `POST /rest/api/2/issueLink`. An implementation ticket is unblocked when every blocker is in status category Done: `<names of the done states, e.g. Done, Closed>`

## Ideas

Used by `/triage`. The idea file in `ideas/open/` or `ideas/closed/` stays the home; the issue is where it arrived and where the outcome is written back.

- **Incoming ideas**: `project = <KEY> AND issuetype = <Idea / Story / Task> AND (labels is EMPTY OR labels not in (spec, implementation)) AND statusCategory != Done`, minus those an idea file names in its `Tracker:` line
- **Write back**: the state as its label from `triage-labels.md` (remove the previous state's label), plus a comment; close as in **Close** on the states that end an idea

## Spec issue

Used by `/publish`. One issue per feature, issue type `<Epic>`, labelled `spec`; its key is the `Spec issue:` line of the feature's map.

- **Create**: project `<KEY>`, type `<Epic>`, summary `Spec <ID>: <title>`, label `spec`, the spec as description
- **Replace the body**: as in **Replace the body of an issue**. The description field holds at most 32,767 characters; a longer spec: publish the wiki page (`publish.wiki: on`) and keep a summary plus its link here
- **Changelog entry**: as in **Comment on an issue**
- **Read review comments** (used by `/collect`, read-only): the comments of the spec issue, see **Read an issue**

## Implementation tickets

Used by `/to-tickets` to create, by `/collect` and `/ask-matt` to read.

- **Create**: issue type `<Story / Task>`, label `implementation`, child of the spec issue (see **Make an issue a child of a parent**), with its blocking links (see **Blocking**), blockers first
- **States of a feature's implementation tickets**: `parent = <spec issue KEY-n> AND labels = implementation`, each with its status
- **Decisions made while building** (read-only): the comments of each implementation ticket, and its linked branches, commits and pull / merge requests (`jira_get_issue_development_info`, or the issue's Development panel); read each through its code host

## States

Only when the tracker's workflow mirrors the feature's lifecycle. The feature's state lives on its map; this table tells `/ask-matt` and `/collect` how to read the tracker, never the other way round.

| State in Jira | State in the profile |
|---|---|
| `<Jira status>` | `<profile state>` |

## When a skill says "publish to the issue tracker"

Create a Jira issue as in **Create an issue**.

## When a skill says "fetch the relevant ticket"

Read it as in **Read an issue**; the user passes the key (`<KEY>-123`).
