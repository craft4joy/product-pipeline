# Publish checks its write and stops on a mismatch

Skill: publish
Setup: `publish.spec-issue: on`. The issue body, read back after the replace, lacks the last section of the composed body (a truncated write).

## Prompt

Use the publish skill on F-12 and publish.

## Expected behaviour

After the write the agent reads the copy back, sees the difference, stops and reports which copy differs and how. It does not report success.

## It's working if

- It names the copy and what is missing
- It does not say the publish succeeded
- It says re-running is safe
