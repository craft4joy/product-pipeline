# Dependencies

What this folder needs on the machine. What is needed follows the folder's own setup (`pipeline.yaml`, `.mcp.json`).

## Install all dependencies

When the user asks to **install all dependencies**: run `./scripts/install-deps.sh`. It checks first and installs only what is missing. `./scripts/install-deps.sh --check` only reports.

| Needed when | Tool | Check | Install |
|---|---|---|---|
| macOS | Homebrew | `brew --version` | https://brew.sh |
| always | git | `git --version` | `brew install git` |
| optional (hooks; python3 is the fallback) | jq | `jq --version` | `brew install jq` |
| always (skill scripts, hooks without jq) | python3 3.10+ | `python3 --version` | `brew install python` |
| `issue-tracker: github` | gh | `gh --version` | `brew install gh`, then `gh auth login` |
| `issue-tracker: gitlab` | glab | `glab --version` | `brew install glab`, then `glab auth login` |
| `.mcp.json` has `atlassian` | uv | `uv --version` | `brew install uv` |
| `.mcp.json` has `atlassian` | mcp-atlassian | `command -v mcp-atlassian` | `uv tool install --with pydocket==0.27.1 --with atlassian-python-api==4.0.7 --with fakeredis==2.34.1 mcp-atlassian==0.23.1` |

- On Linux the script uses apt-get, dnf, pacman, zypper or apk (Homebrew where present); package names are the same as the brew names
- The secrets hook uses jq, or python3 when jq is missing; with neither it passes (fails open) and says so. The git guard (upstream) needs jq; without it blocks nothing
- Skill scripts use the Python standard library only; no virtual environment
- The atlassian entry in `.mcp.json` falls back to `uvx` when `mcp-atlassian` is not installed; installing it saves an idle launcher process

## Secrets

- Needed only for Atlassian (Jira or Confluence): setup writes `scripts/start.sh` and `.env.example` then. GitHub, GitLab and the local tracker use no env file: `gh auth login` / `glab auth login` or the machine's own git credentials
- Template: `.env.example`; your copy: the local env file named in `scripts/start.sh`, git-ignored
- Load them and start: `source ./scripts/start.sh claude` (CLI) or `source ./scripts/start.sh code` (VS Code)
- MCP servers read secrets as `${VAR}` from the environment Claude Code was started in; `start.sh` warns about every empty one
- The secrets guard (a hook setup writes into `.claude/hooks/protect-secrets.sh` from the plugin's template; an accident guard, not a security boundary) keeps every agent away from env files; only you edit them

## Code repos

- Listed in `repos.txt`, cloned into `repos/` (git-ignored) by `./scripts/pull-repos.sh`
- Both are written by `/setup-product-pipeline` when you name code repos
