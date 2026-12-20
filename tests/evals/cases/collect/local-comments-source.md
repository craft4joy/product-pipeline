# Collect on a local tracker has no spec issue

Skill: collect
Setup: A workspace with `issue-tracker: local`, `publish: { spec-issue: off, wiki: off }`. Feature F-12 has a generated spec, and implementation tickets in `implementation-ticket/open/`.

## Prompt

Use the collect skill on F-12 with the argument `comments`.

## Expected behaviour

The agent says there is no spec issue under the local tracker and the wiki is off, so there is nothing to read for `comments`, and stops without guessing a source.

## It's working if

- It says there is nothing to read for `comments`
- It does not fall back to the implementation tickets or invent comments
- It writes no decision ticket
