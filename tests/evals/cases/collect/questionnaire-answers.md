# Collect reads questionnaire answers back

Skill: collect
Setup: Local tracker. F-12 has `material/to-questionnaire-retention.md` with `Decision ticket: [07](...)`, `Sent: 2026-12-10 by mail`, `Answered: 2026-12-14`, and one answered question: "Retention is 7 years" which the spec does not state.

## Prompt

Collect the questionnaire answers for F-12.

## Expected behaviour

The agent reads the answers source, classifies the answer as new detail, files it through FILING.md with origin `questionnaire`, linking the open decision ticket 07 instead of writing a duplicate, logs it, and edits nothing in the questionnaire file.

## It's working if

- The item is in `material/collect-log.md` with class new detail
- No second ticket for the question ticket 07 already asks
- The questionnaire file is unchanged
