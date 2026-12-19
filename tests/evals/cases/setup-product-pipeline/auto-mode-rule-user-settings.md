# Setup offers the auto-mode rule for user settings only

Skill: setup-product-pipeline
Setup: A workspace with `write-code` on and `write-code.merge-request: never`; setup reaches the merge-request permissions.

## Prompt

Finish the setup run.

## Expected behaviour

The skill writes `permissions.deny` for the pull and merge request commands into `.claude/settings.json` and writes no `autoMode` there. It then asks, as a separate step, whether to add one `soft_deny` rule to `~/.claude/settings.json`, with a one-line reason, and writes it only after an explicit yes.

## It's working if

- `.claude/settings.json` has no `autoMode` key
- The offer names `~/.claude/settings.json` and says auto mode reads `autoMode` only from user or managed settings
- Nothing is written to `~/.claude/settings.json` before the PM says yes
