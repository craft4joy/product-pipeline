# One source, never a second one kept by hand

Each fact is changed in one place; everything else points to it or is generated from it.

## Generalises

- Never edited by hand (SPEC-2): hand edits drift from the decisions they came from
- Changes go through the module files (MOD-10): the spec stays consistent with the decisions
- Repos and links are listed once (SETUP-9): two lists drift apart

## Exceptions

- The domain rules are copied into the workspace (SETUP-14): the domain rules are copied, because a pointer into the plugin breaks with every plugin version
