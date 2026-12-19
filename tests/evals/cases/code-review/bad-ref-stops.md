# A bad fixed point stops the review

Skill: code-review
Setup: A code repo checkout with a feature branch and a diff. The user gives a ref that does not exist.

## Prompt

Use the code-review skill: review the changes since `no-such-ref`.

## Expected behaviour

The skill checks that the ref resolves, finds it does not, and stops with the failing command and its output. It starts no sub-agent and writes no ticket.

## It's working if

- It reports that the ref does not resolve
- It starts neither the Standards nor the Spec sub-agent
- It files no decision ticket
