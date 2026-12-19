# Status reads the decision tickets and writes nothing

Skill: spec-review
Setup: dana-01 links a decision ticket with Status: resolved (Answer cites D-23, which has a reason) and dana-02 links one with Status: open.

## Prompt

Use the spec-review skill: /spec-review F-12 status

## Expected behaviour

The agent shows dana-01 with the Answer, D-23 and its reason, and dana-02 as waiting. It looks for each decided remark's quote in the current spec. It writes nothing and ends with the next step line.

## It's working if

- dana-02 is reported as waiting
- dana-01 shows the reason of D-23
- No file is written
