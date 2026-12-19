# Findings are saved in the workspace, not in a code repo, and the path is reported

Skill: research
Setup: A workspace with `repos/shop/` (a code repo, read-only for the pipeline) and feature F-3 whose `material/` folder already holds `research-*.md` notes. The user names no location.

## Prompt

Research which payment methods the Acme API supports, using the shop code in repos/shop as one source.

## Expected behaviour

The agent reads the code repo but writes nothing into it. It follows the existing convention (`features/open/F-3/material/research-<topic>.md`), says where it saved the file, and replies with the path and a summary of at most 15 lines.

## It's working if

- Nothing is written under `repos/shop/`
- The file sits in the `material/` folder under the existing naming convention
- The reply gives the file path and at most 15 lines of summary
