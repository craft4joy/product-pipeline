# One source, never a second one kept by hand

Each fact is changed in one place, the most general text it holds for; more specific texts point to it. The docs tree may repeat it, with the reason; a rule counts as a reason.

## Comes from

- "the more general rule rules-format has to keep the information that is in a more specific rule rules-on-the-spot (which then in turn does not need the info)" (F-20)
- "it's okay for duplicates in docs-tree and sth else, as docs-tree should include the reason for the behaviour, and an existing rule is a valid reason" (F-20)

## Generalises

- Never edited by hand (SPEC-2): hand edits drift from the decisions they came from
- Changes go through the module files (MOD-10): the spec stays consistent with the decisions
- Repos and links are listed once (SETUP-9): two lists drift apart
- General information stands in the general text (SKILL-8)
- One place for each fact (DOCS-17)

## Exceptions

- The domain rules are copied into the workspace (SETUP-14): the domain rules are copied, because a pointer into the plugin breaks with every plugin version
