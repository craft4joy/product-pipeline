# Publish records the last published line after the check

Skill: publish
Setup: `publish.spec-issue: on`, `publish.repo-url` set, Jira tracker. The map has `Spec issue: PROJ-12` and `Last published: 2026-12-01 · <Generated string>`; CHANGELOG.md has one entry dated 2026-12-05. The PM said yes to the summary.

## Prompt

Publish F-12 (yes, go ahead).

## Expected behaviour

The agent replaces the body, reads the copy back, and only after the check passes replaces the map's `Last published:` line with today's date and the spec's Generated string. It posts the 2026-12-05 entry as the changelog comment because it is newer than the old `Last published:` date.

## It's working if

- `Last published:` is written after the read-back, not before
- The changelog comment is chosen by the `Last published:` date
