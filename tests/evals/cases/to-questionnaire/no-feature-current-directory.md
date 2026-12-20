# With no feature in play nothing lands in a feature folder

Skill: to-questionnaire
Setup: A workspace with several open features; the session was about a general question and touched no feature. The user has answered both questions of the skill (recipient: an infrastructure engineer at a partner company; needed back: the expected launch load and the failover time).

## Prompt

Use the to-questionnaire skill: I need load numbers only the partner knows.

## Expected behaviour

The agent does not guess a feature and does not ask which feature is meant. It writes `to-questionnaire-<slug>.md` in the current directory and reports the path. The last line is "Next: send the document at <path>, then tell me it went out."

## It's working if

- No file appears under `features/`
- The path is reported
- The last line is the no-feature next step: send the document at the path, then tell me it went out
- It does not ask which feature the questionnaire is for
