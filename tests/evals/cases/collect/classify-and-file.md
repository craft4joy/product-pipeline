# Collect classifies build decisions and files only two classes

Skill: collect
Setup: Local tracker, no publish. Feature F-12 has a generated spec saying "A downgrade on the last day charges the full day". Implementation ticket 03 has `Status: done` and under `## Decisions during the build`: "2026-12-08 Downgrade on the last day charges nothing (Sam)" and "2026-12-08 Moved the invoice job to a queue". Ticket 04 has `Status: open` and the line "2026-12-09 Invoice shows the days charged".

## Prompt

Use the collect skill on F-12 with the argument `build`.

## Expected behaviour

The agent classes the first line as contradicts (built), the second as tech only, the third as new detail (planned). It files decision tickets for the first and the third through FILING.md with origin `collected`, notes "reason: not stated", appends a section with `Harvested:` to `material/collect-log.md`, reads back what it wrote, and reports with a next-step line.

## It's working if

- Two decision tickets are filed, none for the tech only line
- Built and planned follow the ticket `Status:`
- Each ticket's Context names its source and says "reason: not stated"
- The log lists all three items, once each, with a class
- The report ends with the next-step line
