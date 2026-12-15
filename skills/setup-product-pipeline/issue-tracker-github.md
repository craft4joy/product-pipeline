# Issue tracker: GitHub

Ideas, the spec issue and implementation tickets for this repo live as GitHub issues. Use the `gh` CLI for all operations. Decision tickets are never here: they are files in `features/<band>/<ID>/tickets/<band>/`.

## Conventions

- **Create an issue**: `gh issue create --title "..." --body "..."`. Use a heredoc for multi-line bodies.
- **Read an issue**: `gh issue view <number> --json number,title,body,labels,comments`.
- **List issues**: `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'` with appropriate `--label` and `--state` filters.
- **Replace the body of an issue**: `gh issue edit <number> --body-file <file>`.
- **Make an issue a sub-issue of a parent**: `gh issue create --parent <parent> ...`, or `gh issue edit <parent> --add-sub-issue <child>` afterwards (`gh` 2.94+). Older `gh`: `gh api --method POST repos/<owner>/<repo>/issues/<parent>/sub_issues -F sub_issue_id=<child-db-id>` (database id, as in **Blocking** below). Without sub-issues, put `Part of #<parent>` at the top of the child body.
- **Blocking**: GitHub's **native issue dependencies**, the canonical, UI-visible representation. Add an edge with `gh issue create --blocked-by <n>,<n> ...` or `gh issue edit <child> --add-blocked-by <blocker>` (`gh` 2.94+). Older `gh`: `gh api --method POST repos/<owner>/<repo>/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`, where `<blocker-db-id>` is the blocker's numeric **database id** (`gh api repos/<owner>/<repo>/issues/<n> --jq .id`, _not_ the `#number` or `node_id`). Where dependencies aren't available, fall back to a `Blocked by: #<n>, #<n>` line at the top of the child body. An implementation ticket is unblocked when every blocker is closed.
- **Count open blockers**: `gh api repos/<owner>/<repo>/issues/<n> --jq .issue_dependencies_summary.blocked_by` (open blockers only; 0 means startable). `gh issue view <n> --json blockedBy` also lists closed blockers, so filter it: `--jq '[.blockedBy.nodes[] | select(.state == "OPEN")] | length'`.
- **Comment on an issue**: `gh issue comment <number> --body "..."`
- **Apply / remove labels**: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`
- **Close**: post the explanation with `gh issue comment <number> --body "..."`, then `gh issue close <number>`. On an already-closed issue, `gh issue close --comment` drops the comment and still exits 0.

Infer the repo from `git remote -v`; `gh` does this automatically when run inside a clone.

File issues only into the user's own repo. Never file into the repo these skills come from unless the user owns it. In a fork, `gh` can default to the upstream parent, so before the first `gh issue create` of a session, check the target with `gh repo view --json nameWithOwner` and confirm it with the user if it is not their repo.

## Ideas

Used by `/triage`. The idea file in `ideas/open/` or `ideas/closed/` stays the home; the issue is where it arrived and where the outcome is written back.

- **Incoming ideas**: open issues without the `spec` and `implementation` labels that no idea file names in its `Tracker:` line. List as in **List issues**.
- **Write back**: the state as its label from `triage-labels.md` (remove the previous state label), plus a comment; close as in **Close** on the states that end an idea.

## Spec issue

Used by `/publish`. One issue per feature, labelled `spec`; its number is the `Spec issue:` line of the feature's map.

- **Create**: `gh issue create --title "Spec <ID>: <title>" --label spec --body-file <file>`.
- **Replace the body**: as in **Replace the body of an issue**.
- **Changelog entry**: as in **Comment on an issue**.
- **Read review comments** (used by `/collect`, read-only): `gh issue view <number> --json comments`.

## Implementation tickets

Used by `/to-tickets` to create, by `/collect` and `/ask-matt` to read.

- **Create**: an issue labelled `implementation`, a sub-issue of the feature's spec issue (see **Make an issue a sub-issue of a parent**), with its blocking edges (see **Blocking**).
- **States of a feature's implementation tickets**: `gh api --paginate repos/{owner}/{repo}/issues/<spec-issue>/sub_issues --jq '.[] | "#\(.number) \(.state) \(.title)"'`.
- **Decisions made while building** (read-only): the comments of each implementation ticket (see **Read an issue**), and the pull requests that close it: `gh pr list --state all --search "<number> in:body" --json number,title,body,url`, then `gh pr view <pr> --comments`.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Read it as in **Read an issue** above.
