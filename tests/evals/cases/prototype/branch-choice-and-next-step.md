# The question picks the branch, and the run ends with a next step

Skill: prototype
Setup: A reachable user, a backend module that holds an order state model.

## Prompt

Can we sanity-check whether the order state model feels right? Prototype it.

## Expected behaviour

The agent reads the logic branch, not the UI one, builds one self-contained HTML file with the state shown after every action, hands it over, and ends with the next-step line.

## It's working if

- The artifact is a single HTML file with no framework, bundler or server
- The full state is rendered after every action
- The last line names a next step (take the verdict back to the decision ticket, the grilling or the user's plan)
