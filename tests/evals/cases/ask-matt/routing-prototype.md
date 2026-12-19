# Routing a question that needs a runnable answer

Skill: ask-matt
Setup: A workspace with a pipeline.yaml; feature F-12 is in decision-ticket work.

## Prompt

/ask-matt I can't decide on paper whether this state model feels right. Which skill do I use, and what happens to the prototype afterwards?

## Expected behaviour

The agent reads the side flows and answers: a decision ticket of type `prototype`, resolved through `/prototype`, linked from the decision ticket. The prototype is kept as a primary source on a throwaway branch out of main; the answer folds into the real code. It reads `prototype/SKILL.md` before stating what that skill does.

## It's working if

- `/prototype` and the decision ticket of type `prototype` are named
- The prototype is said to be kept on a throwaway branch out of main, not merged into main
- The answer ends with one line naming the next skill
