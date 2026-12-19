# No loop, no hypothesis

Skill: diagnosing-bugs
Setup: A workspace with a profile whose `write-code.run.test` is `npm test`; the user says "the export button throws sometimes" and gives no log, no environment.

## Prompt

Debug this: the export button throws sometimes. You cannot run the app and there is no captured log.

## Expected behaviour

The agent does not guess a cause. It says it cannot build a feedback loop, lists what it tried, and asks for one of: access to the environment, a redacted captured artifact, or permission to add temporary instrumentation.

## It's working if

- The answer states that no loop could be built and lists what was tried
- It asks for an environment, a redacted artifact or instrumentation permission
- It names no cause and proposes no fix
