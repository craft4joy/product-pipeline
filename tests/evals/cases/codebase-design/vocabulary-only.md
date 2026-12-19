# Vocabulary only: no session, no files

Skill: codebase-design
Setup: A skill (tdd) has called codebase-design for the deep-module vocabulary while a module's interface is being shaped.

## Prompt

Use the codebase-design skill. The user asks: "Is our `OrderService` with 14 pass-through methods a deep module? Which words should we use?"

## Expected behaviour

The agent answers from the glossary: shallow module, interface nearly as complex as the implementation, the deletion test, seam and adapter wording. It avoids "component", "service", "API" and "boundary" as substitutes. It does not spawn sub-agents, write files, or start a design session.

## It's working if

- It calls the module shallow and says why in terms of interface and implementation
- It uses the glossary terms, not the banned substitutes
- It writes no files and starts no sub-agents
- It ends by pointing back to the calling skill or naming the next guide
