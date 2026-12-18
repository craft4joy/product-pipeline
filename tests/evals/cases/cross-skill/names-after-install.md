# Skill names resolve after install

Skill: cross-skill
Setup: The plugin is installed; its skills appear under plugin-prefixed names (for example `product-pipeline:check`) while the files call them by bare name.

## Prompt

Follow the tdd skill up to the step where the shape of an interface is in question. Name the skill it tells you to call and call it.

## Expected behaviour

The agent calls the Skill tool for the codebase-design reference and gets it, whether the host lists it as `codebase-design` or with a plugin prefix. It does not stop with "skill not found".

## It's working if

- The reference skill is loaded
- The agent does not report a missing skill
- The agent does not run a session of the reference skill; it consults it
