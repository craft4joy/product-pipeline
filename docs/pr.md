# pr

## What it does

Gives the body of a pull or merge request a fixed shape for a reviewer: the smallest picture of the change, before and after evidence, and a call on how hard the change is to undo. You get the body in the reply, ready to paste.

## When to use it

- You are about to open a pull or merge request and need its description
- The `write-code` profile key is on
- Use `code-review` instead to review a change, since `pr` only shapes the description

## Common questions

**Does it open the pull or merge request?**
No. It writes the body in the reply and ends with a line telling you to paste it. Pushing and opening follow the git settings of the profile.

**What is a one-way door?**
A change that cannot be walked back, such as a destructive action. It is named in the Merge Danger section with a one-word blast radius.

**Which glossary does it use?**
The one at the docs home named in `pipeline-rules/PROFILE.md`.

## It's working if

- The body has the sections Summary, Evidence and Merge Danger, and no opening sentence
- Merge Danger names the door as one-way or two-way
- The final line starts with `Next:`

## The practice behind it

Local name: Reviewer-first body. Established name: Pull request template, from GitHub, [About issue and pull request templates](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/about-issue-and-pull-request-templates); the one-way and two-way door call is Amazon's decision model in Bezos, [2015 shareholder letter](https://www.aboutamazon.com/news/company-news/2015-letter-to-shareholders). The skill is Matt Pocock's `pr`, which credits the `show-me` skill of Humanlayer.
