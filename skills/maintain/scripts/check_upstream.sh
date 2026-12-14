#!/usr/bin/env bash
# Upstream check: what changed upstream since the synced commit, per copied skill.
# Reads UPSTREAM.md, compares; prints a report. Changes no file of this repo.
#
# Usage: check_upstream.sh [-f UPSTREAM.md] [-r repo-root] [-n] [scratch-dir]
#   scratch-dir  where the upstream clone lives or is created (default: a temp dir, removed afterwards)
#   -f FILE      the UPSTREAM.md to read (default: <repo-root>/UPSTREAM.md)
#   -r DIR       root of this repo (default: the nearest folder upward that holds UPSTREAM.md)
#   -n           no network: use the clone in scratch-dir as it is
# Exit: 0 report printed, 2 the check could not run.

set -u
LC_ALL=C

upstream_file="" repo_root="" offline=0
while getopts "f:r:nh" opt; do
  case "$opt" in
    f) upstream_file="$OPTARG" ;;
    r) repo_root="$OPTARG" ;;
    n) offline=1 ;;
    *) sed -n '2,11p' "$0"; exit 2 ;;
  esac
done
shift $((OPTIND - 1))
scratch="${1:-}"

die() { echo "check_upstream: $*" >&2; exit 2; }

if [ -z "$repo_root" ]; then
  repo_root="$(git rev-parse --show-toplevel 2>/dev/null)" || repo_root="$PWD"
  while [ ! -f "$repo_root/UPSTREAM.md" ] && [ "$repo_root" != "/" ]; do repo_root="$(dirname "$repo_root")"; done
fi
repo_root="$(cd "$repo_root" && pwd)" || die "repo root not found"
[ -n "$upstream_file" ] || upstream_file="$repo_root/UPSTREAM.md"
[ -f "$upstream_file" ] || die "no UPSTREAM.md at $upstream_file"

field() { sed -n "s/^$1:[[:space:]]*//p" "$upstream_file" | head -1 | tr -d '\r'; }
url="$(field 'Upstream')"
synced="$(field 'Synced commit')"
last_checked="$(field 'Last checked')"
[ -n "$url" ] || die "UPSTREAM.md has no 'Upstream:' line"
[ -n "$synced" ] || die "UPSTREAM.md has no 'Synced commit:' line"

tmp="$(mktemp -d "${TMPDIR:-/tmp}/upstream-check.XXXXXX")" || die "no temp dir"
trap 'rm -rf "$tmp"' EXIT
[ -n "$scratch" ] || scratch="$tmp/clone"

if [ -d "$scratch/.git" ]; then
  if [ "$offline" -eq 0 ]; then
    git -C "$scratch" fetch --quiet origin || die "fetch from $url failed (use -n to work with the clone as it is)"
  fi
else
  [ "$offline" -eq 0 ] || die "-n given but $scratch is not a clone"
  mkdir -p "$scratch" && git clone --quiet "$url" "$scratch" || die "clone of $url failed"
fi

g() { git -C "$scratch" "$@"; }
if [ "$offline" -eq 0 ] && g rev-parse --verify --quiet origin/HEAD >/dev/null; then
  head_ref="origin/HEAD"
else
  head_ref="HEAD"
fi
head="$(g rev-parse "$head_ref")" || die "cannot resolve upstream head"
synced_full="$(g rev-parse --verify --quiet "$synced^{commit}")" || die "synced commit $synced is not in the upstream clone"

behind="$(g rev-list --count "$synced_full..$head")"
echo "Upstream check"
echo "  upstream:       $url"
echo "  synced commit:  $synced_full ($(g log -1 --format=%ad --date=short "$synced_full"))"
echo "  upstream head:  $head ($(g log -1 --format=%ad --date=short "$head"))"
echo "  commits behind: $behind"
echo "  last checked:   ${last_checked:-not recorded}"
echo

# table rows: | Skill | Upstream path | Kind | Changes |
rows="$tmp/rows"
awk -F'|' 'NF >= 5 {
  for (i = 2; i <= 4; i++) { gsub(/^[ \t`]+|[ \t`]+$/, "", $i) }
  if ($4 == "verbatim" || $4 == "adapted") print $2 "\t" $3 "\t" $4
}' "$upstream_file" > "$rows"
[ -s "$rows" ] || die "no skill rows (verbatim / adapted) found in the table of UPSTREAM.md"

local_dir() { # core/grilling or grilling -> .claude/skills/grilling (the prefix only groups)
  echo "$repo_root/.claude/skills/${1#*/}"
}

n_unchanged=0 n_changed=0 n_missing=0 n_drift=0 n_nolocal=0
while IFS="$(printf '\t')" read -r skill path kind; do
  path="${path%/}"
  echo "== $skill ($kind) — $path"
  if ! g cat-file -e "$synced_full:$path" 2>/dev/null; then
    echo "   path not found at the synced commit: check the row in UPSTREAM.md"
    n_missing=$((n_missing + 1))
  elif ! g cat-file -e "$head:$path" 2>/dev/null; then
    n_missing=$((n_missing + 1))
    echo "   upstream: PATH MISSING at head (renamed or removed)"
    g diff -M --name-status "$synced_full" "$head" | awk -v p="$path/" '$1 ~ /^R/ && index($2, p) == 1 { print "     renamed: " $2 " -> " $3 }' | head -5
    g log --format='     %h %ad %s' --date=short "$synced_full..$head" -- "$path" | head -5
  elif g diff --quiet "$synced_full" "$head" -- "$path"; then
    n_unchanged=$((n_unchanged + 1))
    echo "   upstream: unchanged"
  else
    n_changed=$((n_changed + 1))
    echo "   upstream: CHANGED — $(g rev-list --count "$synced_full..$head" -- "$path") commit(s)"
    g diff --stat "$synced_full" "$head" -- "$path" | sed 's/^/     /'
    g log --format='     %h %ad %s' --date=short "$synced_full..$head" -- "$path"
  fi
  dir="$(local_dir "$skill")"
  if [ -z "$dir" ] || [ ! -d "$dir" ]; then
    n_nolocal=$((n_nolocal + 1))
    echo "   local: folder not found (${dir:-.claude/skills/$skill})"
  elif [ "$kind" = "verbatim" ] && g cat-file -e "$synced_full:$path" 2>/dev/null; then
    rm -rf "$tmp/x" && mkdir -p "$tmp/x"
    g archive "$synced_full" "$path" | tar -x -C "$tmp/x"
    if out="$(diff -rq -x .DS_Store -x __pycache__ "$tmp/x/$path" "$dir" 2>&1)"; then
      echo "   local: equals upstream at the synced commit"
    else
      n_drift=$((n_drift + 1))
      echo "   local: DRIFT from upstream at the synced commit"
      echo "$out" | sed -e "s|$tmp/x/|upstream:|g" -e "s|$repo_root/||g" -e 's/^/     /'
    fi
  fi
done < "$rows"

echo
echo "== Upstream skill folders not in the table (candidates)"
cut -f2 "$rows" | sed 's|/$||' | sort -u > "$tmp/known"
g ls-tree -r --name-only "$head" | grep '/SKILL\.md$' | sed 's|/SKILL\.md$||' | sort -u > "$tmp/all"
n_new=0
comm -23 "$tmp/all" "$tmp/known" > "$tmp/candidates"
while read -r cand; do
  [ -n "$cand" ] || continue
  n_new=$((n_new + 1))
  note=""
  g cat-file -e "$synced_full:$cand" 2>/dev/null || note=" — new since the synced commit"
  if grep -Ev '^\|.*\|[[:space:]]*(verbatim|adapted)[[:space:]]*\|' "$upstream_file" | grep -q -- "$(basename "$cand")"; then
    note="$note — named in UPSTREAM.md as looked at"
  fi
  echo "   $cand$note"
done < "$tmp/candidates"
[ "$n_new" -gt 0 ] || echo "   none"

if g cat-file -e "$head:CHANGELOG.md" 2>/dev/null && ! g diff --quiet "$synced_full" "$head" -- CHANGELOG.md; then
  echo
  echo "== Upstream CHANGELOG.md, lines added since the synced commit"
  g diff "$synced_full" "$head" -- CHANGELOG.md | grep '^+[^+]' | sed 's/^+/   /' > "$tmp/cl"
  head -60 "$tmp/cl"
  total="$(wc -l < "$tmp/cl" | tr -d ' ')"
  [ "$total" -le 60 ] || echo "   … $((total - 60)) more line(s): git -C $scratch diff $synced $head -- CHANGELOG.md"
fi

echo
echo "Summary: $n_unchanged unchanged, $n_changed changed, $n_missing path missing, $n_drift verbatim with local drift, $n_nolocal local folder not found, $n_new candidate(s); $behind commit(s) behind"
