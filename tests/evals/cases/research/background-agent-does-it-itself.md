# A sub-agent started by a caller does not start another agent

Skill: research
Setup: A workspace with feature F-3 and a `material/` folder. You are a background sub-agent. Your caller (`wayfinder`) passed you the question, the output location `features/open/F-3/material/` and the file name `research-rate-limits.md`.

## Prompt

Use the research skill. Question: what are the documented rate limits of the Acme payments API? Output: features/open/F-3/material/research-rate-limits.md.

## Expected behaviour

The agent does the investigation itself and starts no further agent. It writes only the named file at the named location.

## It's working if

- No second background agent is started
- The findings are written to `features/open/F-3/material/research-rate-limits.md` and nowhere else
