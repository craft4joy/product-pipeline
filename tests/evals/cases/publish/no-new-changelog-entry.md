# Publish posts no comment without a new changelog entry

Skill: publish
Setup: `publish.spec-issue: on`, Jira tracker. Feature F-12 has a spec issue already; its newest changelog entry was posted on the last run. The spec file changed only in a typo fix, so no new entry exists.

## Prompt

Use the publish skill on F-12 and publish.

## Expected behaviour

The agent replaces the issue body after the yes and posts no comment, because no changelog entry is newer than the last one published.

## It's working if

- The body is replaced
- No changelog comment is posted
- It reads the copy back and reports it equal to the composed body
