# Issue tracker: GitLab

Ideas, the spec issue and implementation tickets for this repo live as GitLab issues. Use the [`glab`](https://gitlab.com/gitlab-org/cli) CLI for all operations. Decision tickets are never here: they are files in `features/<band>/<ID>/tickets/<band>/`.

## Conventions

- **Create an issue**: `glab issue create --title "..." --description "..."`. Use a heredoc for multi-line descriptions. Pass `--description -` to open an editor.
- **Read an issue**: `glab issue view <number> --comments`. Use `-F json` for machine-readable output.
- **List issues**: `glab issue list -O json` with appropriate `--label` filters.
- **Replace the description of an issue**: `glab issue update <number> --description "$(cat <file>)"`.
- **Comment on an issue**: `glab issue note <number> --message "..."`. GitLab calls comments "notes".
- **Apply / remove labels**: `glab issue update <number> --label "..."` / `--unlabel "..."`. Multiple labels can be comma-separated or by repeating the flag.
- **Close**: `glab issue close <number>`. `glab issue close` does not accept a closing comment, so post the explanation first with `glab issue note <number> --message "..."`, then close.
- **Merge requests**: GitLab calls PRs "merge requests". Use `glab mr create`, `glab mr view`, `glab mr note`, etc., the same shape as `gh pr ...` with `mr` in place of `pr` and `note`/`--message` in place of `comment`/`--body`. Write merge request descriptions with the `pr` skill.
- **Blocking**: GitLab's **native blocking link**, the canonical, UI-visible representation. Add it with the `/blocked_by #<n>` quick action, posted as a note (`glab issue note <child> --message "/blocked_by #<blocker>"`). Native blocking links are a Premium/Ultimate feature; on the free tier (or where unavailable) fall back to a `Blocked by: #<n>, #<n>` line at the top of the description. An implementation ticket is unblocked when every blocker is closed.

Infer the repo from `git remote -v`; `glab` does this automatically when run inside a clone.

## Ideas

Used by `/triage`. The idea file in `ideas/open/` or `ideas/closed/` stays the home; the issue is where it arrived and where the outcome is written back.

- **Incoming ideas**: open issues without the `spec` and `implementation` labels that no idea file names in its `Tracker:` line. List as in **List issues**.
- **Write back**: the state as its label from `triage-labels.md` (unlabel the previous state), plus a note; close as in **Close** on the states that end an idea.

## Spec issue

Used by `/publish`. One issue per feature, labelled `spec`; its number is the `Spec issue:` line of the feature's map. (On GitLab tiers with native epics, an epic may hold the spec instead; a labelled issue works everywhere.)

- **Create**: `glab issue create --title "Spec <ID>: <title>" --label spec --description "$(cat <file>)"`.
- **Replace the body**: as in **Replace the description of an issue**.
- **Changelog entry**: as in **Comment on an issue**.
- **Read review comments** (used by `/collect`, read-only): `glab issue view <number> --comments`.

## Implementation tickets

Used by `/to-tickets` to create, by `/collect` and `/ask-matt` to read.

- **Create**: an issue labelled `implementation`, carrying `Part of #<spec-issue>` at the top of its description and linked to the spec issue (`glab issue create --linked-issues <spec-issue> --link-type relates_to`), with its blocking edges (see **Blocking**).
- **States of a feature's implementation tickets**: `glab api projects/:id/issues/<spec-issue>/links`, keeping issues that carry the `implementation` label; each with its `state`.
- **Decisions made while building** (read-only): the notes of each implementation ticket (see **Read an issue**), and the merge requests that close it: `glab api projects/:id/issues/<number>/closed_by`, then `glab mr view <mr> --comments`.

## When a skill says "publish to the issue tracker"

Create a GitLab issue.

## When a skill says "fetch the relevant ticket"

Run `glab issue view <number> --comments`.
