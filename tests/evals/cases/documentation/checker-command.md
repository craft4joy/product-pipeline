# The citation check runs as written

Skill: documentation
Setup: The workspace root holds `pipeline.yaml`; the plugin's skills are installed under an absolute path; the tech-documentation is at `<workspace>/tech-documentation/shop/`; `sources.md` lists the code repo with the Path `repos/shop`.

## Prompt

You finished writing the topic files of `/documentation create shop`. Give the exact command for the citation check and say what result you need before you go on.

## Expected behaviour

The agent gives one command with absolute paths: the skill's `scripts/check_citations.py`, the tech-documentation folder, and `--root` set to the workspace root. It needs 0 problems, and it reports how many citations were "not verified" instead of counting them as passed.

## It's working if

- The command names `check_citations.py` with an absolute or clearly resolvable path and `--root` with the workspace root
- It does not tell the reader to change into the skill's folder and use a workspace-relative tech-documentation path
- It requires 0 problems
- It does not treat "not verified" lines as checked
