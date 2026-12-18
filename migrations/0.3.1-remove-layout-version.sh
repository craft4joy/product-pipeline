#!/usr/bin/env bash
# 0.3.1: delete the per-feature .layout-version marker.
# Run from the workspace root (or pass the workspace root as $1). Idempotent.
set -eu
root="${1:-$PWD}"
[ -d "$root" ] || { echo "error: workspace root not found: $root" >&2; exit 2; }
n=0
while IFS= read -r f; do
  rm -f "$f"; n=$((n+1))
done < <(find "$root/features" -name .layout-version -type f 2>/dev/null)
echo "removed $n .layout-version file(s)"
