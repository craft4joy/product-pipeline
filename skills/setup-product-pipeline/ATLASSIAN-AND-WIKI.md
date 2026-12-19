# Setup: tracker follow-ups, wiki and Atlassian access

Read by `SKILL.md` only when question 6 (issue tracker) or 7 (wiki) needs it. One follow-up per question, only for the choice made.

## Issue tracker follow-ups (question 6)

- **GitHub / GitLab**: needs a reachable repo. No `git remote` points at that host: get the repo URL, wire it up (`git init` if needed, `git remote add origin <url>`). Done when `gh repo view` / `glab repo view` prints the project from inside the workspace; if it cannot, stop and say what is missing
- **Jira**, each its own question: the site address; the project key; the issue type for ideas; the issue type of the spec issue (recommended `Epic`); the issue type of implementation tickets (recommended `Story`); required fields beyond summary and description, if any; the done states. Fill every `<...>` of [issue-tracker-jira.md](./issue-tracker-jira.md) from the answers. Then Atlassian access, below
- **Other**: the user describes the workflow (how an issue is created, read, commented, labelled, closed, linked as child and as blocker, and through which tool). Write it as prose under the headings of [issue-tracker-other-example.md](./issue-tracker-other-example.md)
- **Triage labels**, GitHub, GitLab and Jira only: "Keep the default labels?" (recommended **yes**). The defaults are the idea states of `../triage/IDEA-FORMAT.md`, each label string equal to its name. On **no**, collect one override per state, so `triage` applies the tracker's existing labels instead of creating duplicates. Written to `docs/agents/triage-labels.md` from [triage-labels.md](./triage-labels.md). GitHub and GitLab: create each label the tracker lacks (`gh label create` / `glab label create`); Jira creates a label when it is first applied

## Wiki (question 7)

`publish.wiki: on` is written for both kinds; which wiki it is lives in `docs/agents/publish.md`.

- **Confluence**: recommended when an Atlassian MCP server with `confluence_*` tools is available, `CONFLUENCE_URL` is set, or the tracker is Jira. One question each: the site address; the space key; the parent page of all spec pages; where the changelog goes (recommended: a child page per feature). Fill [publish-confluence.md](./publish-confluence.md), written as `docs/agents/publish.md`. Then Atlassian access
- **Other wiki**: one heading of [publish.md](./publish.md) per question: where pages live, how one is created and its body replaced, how comments are read, where the changelog goes

## Atlassian access (Jira or Confluence)

Already working (an Atlassian MCP server is connected in this session and reading the project or parent page succeeds): say so and skip 1 to 3. Each its own question:

1. **Through**: the Atlassian MCP server (recommended; the skills call `jira_*` / `confluence_*` tools) or the REST API with `curl`
2. **Deployment**: Cloud (recommended; account email and API token) or Server / Data Center (personal access token)
3. MCP only: merge the `atlassian` entry of [mcp-atlassian.json](./mcp-atlassian.json) into `.mcp.json` (create the file when missing; never replace another server). Server / Data Center: replace the username and token pairs with `JIRA_PERSONAL_TOKEN` / `CONFLUENCE_PERSONAL_TOKEN`, each `${...}` from the environment. `.env.example` names every variable the entry uses
4. Site addresses (`JIRA_URL`, `CONFLUENCE_URL`) go into the docs files, never into `.mcp.json` as literals

### Files written (reason in the draft: "Atlassian credentials stay out of the files the agent can read")

- `scripts/start.sh` from [start.sh](./start.sh), made executable, and `.env.example` from [env.example](./env.example); written only when missing. Cloud: keep the `ATLASSIAN_USERNAME` / `ATLASSIAN_TOKEN` block; Server / Data Center: keep the `*_PERSONAL_TOKEN` block. The local env file (`.env.local`) is git-ignored
- GitHub, GitLab and local need neither: they use `gh auth login` / `glab auth login` or the machine's git credentials

### Secrets

Needed when the `${...}` variables of the MCP entry (or, with REST access, the variables named in `docs/agents/issue-tracker.md` / `publish.md`) are empty in this session. The agent never opens, creates or edits an env file (the secrets guard blocks it). Tell the user, step by step:

1. copy `.env.example` to the local env file named in `scripts/start.sh`
2. fill in the variables, with where each comes from (offer `wizard` for creating an API token)
3. quit this session and start again with `source ./scripts/start.sh claude` (or `code` for VS Code)
4. run `/setup-product-pipeline check`

With GitHub, GitLab or local: say no secret setup is needed.
