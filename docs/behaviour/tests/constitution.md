# Tests: Constitution

### CONST-10 Each step reads the parts it needs
> Every step that touches the domain reads the glossary, the core principles and the interaction principles. The plan, the build and its review also read the design system, the coding standards and the workflow; the release also reads the workflow; the capability map and the module sessions also the spec template, and the design system when the feature changes something the user sees; the spec generation, the test engineer, the AI review, the checks against the spec, and a step that proposes, adds or changes an entry read all parts. Otherwise the other parts are left out.

- **CONST-10-1** Let a test or a check depend on a coding standard or design system entry, in a spec generation, AI review or check → that entry is taken into account
- **CONST-10-2** Generate a spec or run a check → all parts of the constitution are read
- **CONST-10-3** Run a module session for a change the user does not see → the design system is left out
