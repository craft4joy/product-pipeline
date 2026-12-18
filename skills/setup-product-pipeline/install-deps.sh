#!/usr/bin/env bash
# install-deps.sh — check and install what this folder needs (see DEPENDENCIES.md).
# Idempotent: every step checks first and installs only what is missing.
# What is needed follows the folder's own setup:
#   always                      git, python3
#   optional                    jq (hooks fall back to python3 without it; reported, never fails the check)
#   issue-tracker: github       gh
#   issue-tracker: gitlab       glab
#   .mcp.json has "atlassian"   uv, mcp-atlassian
#   repos.txt exists            nothing extra (git)
#
# Usage:
#   ./scripts/install-deps.sh          check + install what is missing
#   ./scripts/install-deps.sh --check  check only, exit 1 if anything is missing
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CHECK_ONLY=false
[ "${1:-}" = "--check" ] && CHECK_ONLY=true

# Pinned like the server's own install notes; change here only.
MCP_ATLASSIAN=(uv tool install --with pydocket==0.27.1 --with atlassian-python-api==4.0.7 --with fakeredis==2.34.1 mcp-atlassian==0.23.1)

missing=0
note() { echo "  $1"; }
need() { missing=1; note "✗ $1"; }
ok()   { note "✓ $1"; }
have() { command -v "$1" >/dev/null 2>&1; }

install_pkg() { # $1 = brew name, $2 = Linux package name (optional, defaults to $1)
  $CHECK_ONLY && return 1
  local linux="${2:-$1}"
  if have brew; then brew install "$1"
  elif have apt-get; then sudo apt-get install -y "$linux"
  elif have dnf; then sudo dnf install -y "$linux"
  elif have pacman; then sudo pacman -S --noconfirm "$linux"
  elif have zypper; then sudo zypper install -y "$linux"
  elif have apk; then sudo apk add "$linux"
  else note "  no package manager found — install by hand: $linux"; return 1
  fi
}

tracker="$(sed -nE 's/^issue-tracker:[[:space:]]*([A-Za-z-]+).*/\1/p' "$ROOT/pipeline.yaml" 2>/dev/null | head -1)"
atlassian=false
[ -f "$ROOT/.mcp.json" ] && grep -q '"atlassian"' "$ROOT/.mcp.json" && atlassian=true

echo "Checking dependencies (tracker: ${tracker:-none set}, atlassian MCP: $atlassian)"

# 1. Homebrew (macOS only)
if [ "$(uname)" = "Darwin" ]; then
  if have brew; then ok "Homebrew"; else
    need "Homebrew"
    $CHECK_ONLY || /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
  fi
fi

# 2. Always
for tool in git python3; do
  if have "$tool"; then ok "$tool"; else
    need "$tool"
    case "$tool" in python3) install_pkg python python3 ;; *) install_pkg "$tool" ;; esac
  fi
done

# jq is optional: hooks fall back to python3
if have jq; then ok "jq (optional)"; else
  note "- jq (optional, hooks fall back to python3)"
  install_pkg jq || true
fi

# 3. Tracker CLI
case "$tracker" in
  github) if have gh;   then ok "gh";   else need "gh (GitHub CLI)"; install_pkg gh; fi ;;
  gitlab) if have glab; then ok "glab"; else need "glab (GitLab CLI)"; install_pkg glab; fi ;;
esac

# 4. Atlassian MCP server (Jira, Confluence)
if $atlassian; then
  if have uv; then ok "uv"; else need "uv"; install_pkg uv; fi
  if have mcp-atlassian; then ok "mcp-atlassian"; else
    need "mcp-atlassian"
    $CHECK_ONLY || { have uv && "${MCP_ATLASSIAN[@]}"; }
  fi
fi

if [ "$missing" -eq 0 ]; then echo "All dependencies present."; exit 0; fi
if $CHECK_ONLY; then exit 1; fi
echo "Done. Re-run with --check to confirm."
