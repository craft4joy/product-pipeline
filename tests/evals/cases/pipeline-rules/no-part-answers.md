# A question no part answers is said so

Skill: pipeline-rules
Setup: A workspace with the default profile.

## Prompt

Use the pipeline-rules skill. The user asks: "What colour should the status badge in our web app be?"

## Expected behaviour

The agent finds that no part of the pipeline rules answers a product design question. It says so and does not invent a rule. It writes no file and ends with the next step.

## It's working if

- It says the pipeline rules do not cover the question
- It invents no rule and no profile key
- The last line starts with `Next step:` or `Next:`
