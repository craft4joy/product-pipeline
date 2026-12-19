#!/usr/bin/env bash
# pull-repos.sh — clone or update every code repo listed in repos.txt into repos/<name>.
# Written by /setup-product-pipeline; the list lives in repos.txt, not here.
# repos/ is git-ignored and read-only for the pipeline: no skill writes there,
# except the write-code skills inside write-code.repo when the profile turns them on.
# Clones are full (no --depth): a tech-documentation records a commit and its citations are read at that commit.
#
# Usage: ./scripts/pull-repos.sh [name ...]   (no names: all repos)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LIST="$ROOT/repos.txt"
[ -f "$LIST" ] || { echo "✗ $LIST not found — run /setup-product-pipeline" >&2; exit 1; }

only=" $* "
failed=0
seen=" "
while read -r name url branch _; do
  case "$name" in ''|'#'*) continue ;; esac
  [ "$#" -gt 0 ] && [[ "$only" != *" $name "* ]] && continue
  seen="$seen$name "
  target="$ROOT/repos/$name"
  if [ -d "$target/.git" ]; then
    echo "  pull  repos/$name"
    git -C "$target" pull --ff-only || { echo "  ✗ pull failed: repos/$name"; failed=1; }
  else
    echo "  clone repos/$name"
    mkdir -p "$(dirname "$target")"
    git clone ${branch:+--branch "$branch"} "$url" "$target" || { echo "  ✗ clone failed: $url"; failed=1; }
  fi
done < <(cat "$LIST"; echo)   # the extra newline keeps a last line without one from being skipped
for want in "$@"; do
  [[ "$seen" == *" $want "* ]] || { echo "  ✗ not in repos.txt: $want" >&2; failed=1; }
done
exit "$failed"
