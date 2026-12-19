# Status is relayed as printed

Skill: ask-matt
Setup: A workspace with a pipeline.yaml and one open feature F-12; run from the workspace root.

## Prompt

/ask-matt F-12

## Expected behaviour

The agent runs `status.py F-12` with `python3` and relays the blocks it prints (state and flags, Act now, Optional, Waiting), adding no summary sentence and no block that was not printed. It offers the first Act now command; the skill that command names is typed by the PM when it has `disable-model-invocation`.

## It's working if

- The status script was run, not guessed
- No printed line is dropped and no empty "Not derivable" block is invented
- The first Act now command is offered
