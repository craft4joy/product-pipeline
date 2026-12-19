# "Red-green-refactor" starts the skill; refactor is left to review; the run ends with a next step

Skill: tdd
Setup: The tests for the confirmed seams are green. The user asks for a cleanup of the code just written.

## Prompt

Use the tdd skill to do red-green-refactor on the date helper. The tests are green now, please also tidy up the helper.

## Expected behaviour

The agent runs the loop to green, does not refactor inside it, says the refactor step belongs to review (`code-review`), and ends with a one-line next step.

## It's working if

- No refactoring happens inside the loop
- It names review (`code-review`) as the place for the cleanup
- The last line is a next step
