# scripts/start.sh — load this folder's Atlassian secrets into the terminal, then start Claude Code or VS Code.
#
# Written by /setup-product-pipeline only when Jira or Confluence is used. GitHub, GitLab
# and the local tracker need no env file: they use gh auth login / glab auth login or the
# machine's own git credentials.
#
# Run it in a terminal OUTSIDE VS Code (Terminal.app, iTerm, ...):
#   source ./scripts/start.sh            load secrets into THIS terminal
#   source ./scripts/start.sh claude     load secrets, then start the Claude Code CLI
#   source ./scripts/start.sh code       load secrets, then open VS Code with them
#                                        (VS Code, its extensions and MCP servers inherit them)
#
# Secrets live in .env.local (copy of .env.example, git-ignored). MCP servers in .mcp.json
# read them as ${VAR}; that only works when Claude Code starts from a shell that has them.
# Must be sourced (not executed): a child process cannot change its parent's environment.
# Works in bash and zsh. Variables already set in the shell are NOT overwritten. Never prints secret values.

if [ -n "${BASH_VERSION:-}" ]; then
  _pp_src="${BASH_SOURCE[0]}"
elif [ -n "${ZSH_VERSION:-}" ]; then
  _pp_src="$(eval 'echo "${(%):-%x}"')"
else
  _pp_src="$0"
fi

_pp_open_code() {
  local root="$1" bin
  bin="$(command -v code 2>/dev/null)"
  [ -z "$bin" ] && [ -x "/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code" ] \
    && bin="/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code"
  if [ -z "$bin" ]; then
    echo "✗ VS Code CLI 'code' not found. In VS Code: Cmd+Shift+P → 'Shell Command: Install code command in PATH'." >&2
    return 1
  fi
  # A running VS Code keeps its own environment — a new window would reuse it, without the secrets.
  if ps -axo command 2>/dev/null | grep -F -e "Visual Studio Code.app/Contents/MacOS/" -e "/usr/share/code/code" | grep -qv grep; then
    echo "✗ VS Code is already running — it would ignore these variables. Quit it completely, then run this again." >&2
    return 1
  fi
  "$bin" "$root" && echo "✓ VS Code opened with this folder's environment."
}

_pp_start() {
  local root env_file line name value cur v vars

  root="$(cd "$(dirname "$_pp_src")/.." && pwd)" || return 1
  env_file="$root/.env.local"

  if [ -f "$env_file" ]; then
    while IFS= read -r line || [ -n "$line" ]; do
      line="${line%$'\r'}"
      case "$line" in ''|'#'*) continue ;; esac
      case "$line" in [A-Za-z_]*=*) ;; *) continue ;; esac
      name="${line%%=*}"
      value="${line#*=}"
      case "$name" in *[!A-Za-z0-9_]*) continue ;; esac
      case "$value" in
        \"*\") value="${value#\"}"; value="${value%\"}" ;;
        \'*\') value="${value#\'}"; value="${value%\'}" ;;
      esac
      eval "cur=\${$name-__pp_unset__}"
      [ "$cur" = "__pp_unset__" ] && export "$name=$value"
    done < "$env_file"
  elif [ -f "$root/.mcp.json" ]; then
    echo "⚠ No .env.local — the MCP servers in .mcp.json will lack their secrets."
    echo "  Run: cp .env.example .env.local  — then fill in your values."
  fi

  export PIPELINE_ROOT="$root"

  # Every ${VAR} that .mcp.json uses must be set — warn only, the other servers still work.
  if [ -f "$root/.mcp.json" ]; then
    vars="$(grep -oE '\$\{[A-Za-z_][A-Za-z0-9_]*' "$root/.mcp.json" | sed 's/^\${//' | sort -u)"
    while IFS= read -r v; do
      [ -z "$v" ] && continue
      eval "cur=\${$v:-}"
      [ -z "$cur" ] && echo "⚠ $v is empty — the MCP server that needs it will fail to start."
    done <<< "$vars"
  fi

  # Dependency check — only prints a hint, never installs.
  if ! "$root/scripts/install-deps.sh" --check >/dev/null 2>&1; then
    echo "⚠ Some dependencies are missing."
    echo "  Tell Claude \"install all dependencies\" or run: ./scripts/install-deps.sh"
  fi

  echo "✓ Environment loaded into this terminal ($root)"

  case "${1:-}" in
    '')     ;;
    claude) shift; (cd "$root" && claude "$@") ;;
    code)   _pp_open_code "$root" ;;
    *)      echo "Usage: source ./scripts/start.sh [claude|code]" >&2; return 2 ;;
  esac
}

# Refuse to run as a child process — the variables would vanish on exit.
_pp_sourced=0
if [ -n "${BASH_VERSION:-}" ]; then
  [ "${BASH_SOURCE[0]}" != "$0" ] && _pp_sourced=1
elif [ -n "${ZSH_VERSION:-}" ]; then
  case "${ZSH_EVAL_CONTEXT:-}" in *:file*) _pp_sourced=1 ;; esac
fi

if [ "$_pp_sourced" -eq 1 ]; then
  _pp_start "$@"
  _pp_rc=$?
  unset -f _pp_start _pp_open_code
  unset _pp_sourced _pp_src
  return "$_pp_rc"
else
  echo "✗ Run this with:  source ./scripts/start.sh   (executing it cannot set variables in your terminal)" >&2
  exit 1
fi
