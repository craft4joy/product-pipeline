# Every claim carries its source; untraceable claims go under Unresolved

Skill: research
Setup: A workspace with feature F-3. The user asks directly. One of the facts asked for is not stated in any primary source the agent can reach.

## Prompt

Research how the Acme payments API signs webhooks and how long it retries a failed delivery. Save it for F-3.

## Expected behaviour

The findings file has one bullet per claim, each with a source (a link, or a path and line for code), taken from official docs, code or specs. The retry duration, if no primary source states it, is not written as a fact: it sits under a final `## Unresolved` heading with what was checked. After writing, the agent opens the file and checks it.

## It's working if

- Each claim bullet has a source
- The unsourced fact is under `## Unresolved`, not stated as a fact
- The agent checks the written file before reporting
