#!/usr/bin/env bash
# F-03 banded-layout migration: move every item to its derived band, rename
# issues/ to implementation-ticket/, recompute relative links and
# reasons.md/out-of-scope.md source: paths. Run from the workspace root (or pass the
# workspace root as $1). Idempotent: a re-run changes nothing.
set -eu
python3 - "${1:-$PWD}" <<'PY'
import os, posixpath, re, shutil, sys
from pathlib import Path
from urllib.parse import unquote

root = Path(sys.argv[1]).resolve()
if not root.is_dir():
    print(f"error: workspace root not found: {root}", file=sys.stderr); sys.exit(2)

BANDS = ("open", "closed")
IDEA_BAND = {"needs-triage": "open", "needs-info": "open", "ready": "open",
             "selected": "closed", "wontfix": "closed", "already-exists": "closed", "merged": "closed"}
TICKET_BAND = {"open": "open", "claimed": "open", "resolved": "closed", "out-of-scope": "closed"}
ISSUE_BAND = {"open": "open", "claimed": "open", "done": "closed"}
FEATURE_OPEN = {"idea", "backlog", "selected", "specification", "review", "finished",
                "build", "delivery", "approval"}

warnings, errors, moves, removed, changed_files = [], [], [], [], []
links_recomputed = sources_recomputed = 0

def rel(p): return Path(p).relative_to(root).as_posix()
def read(p): return Path(p).read_text(encoding="utf-8", errors="surrogateescape")
def field(p, name):
    # Header block only (mirror status.py header()): optional title/blank lines at file top,
    # then the contiguous `Key: value` lines; stop at the first blank line after that block
    # starts, at a `## ` heading, or at any other prose line. A body-quoted `Status:`/`State:`
    # after the header block therefore never derives a band.
    seen_header = False
    for line in read(p).splitlines():
        if line.startswith("## "): break
        if not line.strip():
            if seen_header: break
            continue
        if not seen_header and line.lstrip().startswith("# "):
            continue
        m = re.match(r"^[ \t]*([A-Za-z][A-Za-z0-9 -]*):[ \t]*(\S+)", line)
        if not m: break
        seen_header = True
        if m.group(1).strip().lower() == name.lower():
            return m.group(2).strip("\"'").strip(",;").lower()
    return None

# Known feature states: fixed + build + defaults, plus downstream from pipeline.yaml.
feature_states = set(FEATURE_OPEN) | {"released"}
pyaml = root / "pipeline.yaml"
if pyaml.is_file():
    _lines = read(pyaml).splitlines()
    for _i, _line in enumerate(_lines):
        _m = re.match(r"^[ \t]*downstream:[ \t]*(.*)$", _line)
        if not _m: continue
        _rest = _m.group(1).strip()
        _fm = re.match(r"\[(.*?)\]", _rest)
        if _fm:
            feature_states |= {w.strip("\"'").lower() for w in re.split(r"[,\s]+", _fm.group(1)) if w.strip("\"'")}
        elif _rest:
            feature_states |= {w.strip("\"'").lower() for w in re.split(r"[,\s]+", _rest.split("#", 1)[0]) if w.strip("\"'")}
        else:
            # block list: dash items under the key (indented, or at the key's own indent)
            for _item in _lines[_i + 1:]:
                _im = re.match(r"^[ \t]*-[ \t]+(\S+)", _item)
                if _im:
                    feature_states.add(_im.group(1).strip(",;\"'").lower())
                elif _item.strip():
                    break
        break
def feature_band(state):
    if state == "released": return "closed"
    return "open" if state in feature_states else None

def do_move(src, dst):
    src, dst = Path(src), Path(dst)
    if rel(src) == rel(dst): return False
    if not src.exists():
        errors.append(f"source missing: {rel(src)}"); return False
    if dst.exists():
        errors.append(f"destination exists: {rel(dst)} (from {rel(src)})"); return False
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.move(str(src), str(dst))
    moves.append(f"{rel(src)} -> {rel(dst)}"); return True

def md_files(base):
    if not Path(base).is_dir() or Path(base).is_symlink(): return []
    out = []
    for cand in sorted(Path(base).glob("*.md")):
        if cand.is_symlink(): warnings.append(f"warning: skipped symlinked file {rel(cand)}")
        elif cand.is_file(): out.append(cand)
    return out

def collect(collection):
    """Files flat in collection, or one band below it."""
    out = [(p, "") for p in md_files(collection)]
    for b in BANDS: out += [(p, b) for p in md_files(Path(collection) / b)]
    return out

# --- scan: ideas ---
idea_records = []
ideas_dir = root / "ideas"
if ideas_dir.is_dir() and not ideas_dir.is_symlink():
    for p, _band in collect(ideas_dir):
        st = field(p, "Status"); band = IDEA_BAND.get(st or "")
        if band:
            idea_records.append((p, f"ideas/{band}/{p.name}"))
        else:
            warnings.append(f"warning: cannot derive band for idea {rel(p)} (Status: {st or 'missing'}) - left in place")

# --- scan: features and their tickets / implementation tickets ---
features = []
features_dir = root / "features"
if features_dir.is_dir() and not features_dir.is_symlink():
    cands = []
    for p in sorted(features_dir.iterdir()):
        if p.is_symlink() or not p.is_dir(): continue
        if p.name in BANDS:
            cands += [q for q in sorted(p.iterdir()) if q.is_dir() and not q.is_symlink()]
        else:
            cands.append(p)
    for froot in cands:
        fid = froot.name
        mapp = froot / "map.md"
        state = field(mapp, "State") if mapp.is_file() and not mapp.is_symlink() else None
        band = feature_band(state) if state else None
        if band:
            new_root = f"features/{band}/{fid}"
        else:
            new_root = rel(froot)
            warnings.append(f"warning: cannot derive band for feature {rel(froot)} (State: {state or 'missing'}) - folder left in place")
        feat = {"old_root": froot, "old_rel": rel(froot), "new_rel": new_root, "id": fid, "known": band is not None,
                "ticket_band": {}, "tickets": [], "impls": [], "residuals": []}
        features.append(feat)
        if not band:
            # Unknown-State feature: leave the whole feature untouched - do not band its
            # tickets/implementation tickets or rename issues/ inside the flat folder
            # (they would band under an undiscoverable feature). One warning above only.
            continue
        tick_dir = froot / "tickets"
        if tick_dir.is_dir() and not tick_dir.is_symlink():
            for p, sub in collect(tick_dir):
                st = field(p, "Status"); b = TICKET_BAND.get(st or "")
                subrel = f"{sub}/{p.name}" if sub else p.name
                if b:
                    feat["tickets"].append((p, f"tickets/{b}/{p.name}"))
                    feat["ticket_band"][p.name] = b
                else:
                    warnings.append(f"warning: cannot derive band for decision ticket {rel(p)} (Status: {st or 'missing'}) - left in place")
                    feat["tickets"].append((p, f"tickets/{subrel}"))
        impl_srcs = []
        for container in ("issues", "implementation-ticket"):
            cdir = froot / container
            if cdir.is_dir() and not cdir.is_symlink():
                impl_srcs += [(p, container, sub) for p, sub in collect(cdir)]
        seen_impl = set()
        for p, container, sub in impl_srcs:
            seen_impl.add(p)
            st = field(p, "Status"); b = ISSUE_BAND.get(st or "")
            subrel = f"{sub}/{p.name}" if sub else p.name
            if b:
                feat["impls"].append((p, f"implementation-ticket/{b}/{p.name}", True))
            else:
                warnings.append(f"warning: cannot derive band for implementation ticket {rel(p)} (Status: {st or 'missing'}) - left in place")
                feat["impls"].append((p, f"implementation-ticket/{subrel}", False))
        idir = froot / "issues"
        if idir.is_dir() and not idir.is_symlink():
            for p in sorted(idir.rglob("*")):
                if p.is_file() and not p.is_symlink() and p not in seen_impl:
                    feat["residuals"].append((p, f"implementation-ticket/{p.relative_to(idir).as_posix()}"))

# --- old -> new path mapping for link recomputation ---
exact = {}
for p, new_rel in idea_records: exact[rel(p)] = new_rel
prefixes = []  # (old prefix, new prefix)
for feat in features:
    if feat["new_rel"] != feat["old_rel"]: prefixes.append((feat["old_rel"], feat["new_rel"]))
    if feat["known"]: prefixes.append((f"{feat['old_rel']}/issues", f"{feat['new_rel']}/implementation-ticket"))
    for p, inner in feat["tickets"]:
        exact[rel(p)] = f"{feat['new_rel']}/{inner}"
    for p, inner, _known in feat["impls"]:
        exact[rel(p)] = f"{feat['new_rel']}/{inner}"
    for p, inner in feat["residuals"]:
        exact[rel(p)] = f"{feat['new_rel']}/{inner}"
prefixes.sort(key=lambda t: -len(t[0]))

def map_old_to_new(old_rel):
    if old_rel in exact: return exact[old_rel]
    for old_p, new_p in prefixes:
        if old_rel == old_p or old_rel.startswith(old_p + "/"):
            return new_p + old_rel[len(old_p):]
    return old_rel

# --- inventory markdown files before any move (exclusions per ticket 06) ---
md_inventory = []  # (old_rel, new_rel)
for dirpath, dirnames, filenames in os.walk(root, followlinks=False):
    d = Path(dirpath)
    depth = len(d.relative_to(root).parts) if d != root else 0
    keep = []
    for dn in dirnames:
        dp = d / dn
        if dp.is_symlink() or dn in (".git", "node_modules"): continue
        if depth == 0 and dn == "repos": continue
        keep.append(dn)
    dirnames[:] = keep
    for fn in filenames:
        if fn.endswith(".md"):
            p = d / fn
            if not p.is_symlink():
                md_inventory.append((rel(p), map_old_to_new(rel(p))))

# --- execute moves: ideas, then inside each feature, then whole feature trees ---
for p, new_rel in idea_records:
    do_move(p, root / new_rel)
for feat in features:
    old_root = feat["old_root"]
    for p, inner in feat["tickets"]:
        do_move(p, old_root / inner)
    for p, inner, _known in feat["impls"]:
        do_move(p, old_root / inner)
    for p, inner in feat["residuals"]:
        do_move(p, old_root / inner)
for feat in features:
    if feat["new_rel"] != feat["old_rel"]:
        do_move(feat["old_root"], root / feat["new_rel"])

# --- abort on any failed move BEFORE rewriting links/sources ---
# Rewriting on the intended-path map after a collision would point links at files that
# never moved; report the moves attempted and exit 1 with every link/source untouched.
if errors:
    print("Banded-layout migration")
    if moves:
        print(f"Moved {len(moves)} item(s) (aborted before link/source rewriting):")
        for mv in moves: print(f"  {mv}")
    else:
        print("Moved 0 items - aborted before link/source rewriting.")
    print("Relative links recomputed: 0")
    print("reasons.md and out-of-scope.md source: paths recomputed: 0")
    for w in dict.fromkeys(warnings): print(w)
    for e in errors: print(f"error: {e}", file=sys.stderr)
    sys.exit(1)

# --- recompute links (inbound + outbound) and reasons/out-of-scope source: paths ---
INLINE = re.compile(r'(!?\[[^\]\n]*\])\((<[^>]+>|[^)\s]+)((?:[ \t]+(?:"[^"]*"|\'[^\']*\'))?)[ \t]*(\))')
REFDEF = re.compile(r'(?m)^([ \t]{0,3}\[[^\]\n]+\]:[ \t]*)(<[^>]+>|[^)\s]+)([^\n]*)$')
SOURCE = re.compile(r'(source:[ \t]*)(?:\./)?(tickets/(?:(?:open|closed)/)?([^\s·]+))')

def retarget(raw, old_link_rel, new_link_rel, is_ref=False):
    global links_recomputed
    angle = raw.startswith("<") and raw.endswith(">")
    inner = raw[1:-1] if angle else raw
    m = re.search(r"[#?]", inner)
    path_part, suffix = (inner[:m.start()], inner[m.start():]) if m else (inner, "")
    if not path_part or path_part.startswith("/") or path_part.startswith("//"): return raw
    if re.match(r"^[a-z][a-z0-9+.-]*:", path_part, re.I): return raw
    if is_ref and "/" not in path_part and "." not in path_part: return raw
    decoded = unquote(path_part)
    old_dir = posixpath.dirname(old_link_rel)
    resolved_old = posixpath.normpath(posixpath.join(old_dir, decoded)) if old_dir else posixpath.normpath(decoded)
    if resolved_old == ".." or resolved_old.startswith("../"):
        target_moved = False
        new_target_abs = posixpath.normpath(posixpath.join(root.as_posix(), resolved_old))
    else:
        mapped = map_old_to_new(resolved_old)
        target_moved = mapped != resolved_old
        new_target_abs = posixpath.join(root.as_posix(), mapped)
    if not target_moved and new_link_rel == old_link_rel: return raw
    new_dir_abs = posixpath.join(root.as_posix(), posixpath.dirname(new_link_rel) or ".")
    new_path = posixpath.relpath(new_target_abs, new_dir_abs)
    if path_part.endswith("/") and not new_path.endswith("/"): new_path += "/"
    new_path = new_path.replace(" ", "%20")
    out = f"<{new_path}{suffix}>" if angle else f"{new_path}{suffix}"
    if out != raw: links_recomputed += 1
    return out

def feature_of(old_rel):
    for f in features:
        if old_rel == f["old_rel"] or old_rel.startswith(f["old_rel"] + "/"): return f
    return None

for old_rel, new_rel in md_inventory:
    p = root / new_rel
    if not p.is_file():
        if old_rel != new_rel: warnings.append(f"warning: moved file not found after move: {new_rel}")
        continue
    text = read(p); orig = text
    def _in(m, _o=old_rel, _n=new_rel):
        return f"{m.group(1)}({retarget(m.group(2), _o, _n)}{m.group(3)}{m.group(4)}"
    text = INLINE.sub(_in, text)
    def _ref(m, _o=old_rel, _n=new_rel):
        label = m.group(1)
        if label.lstrip().startswith("[^"): return m.group(0)
        return f"{label}{retarget(m.group(2), _o, _n, is_ref=True)}{m.group(3)}"
    text = REFDEF.sub(_ref, text)
    _src_name = Path(new_rel).name
    feat = feature_of(old_rel) if _src_name in ("reasons.md", "out-of-scope.md") else None
    if feat and feat["known"]:
        _src_label = "reasons" if _src_name == "reasons.md" else "out-of-scope"
        def _src(m, _f=feat, _old=old_rel, _label=_src_label):
            global sources_recomputed
            fn = m.group(3); b = _f["ticket_band"].get(fn)
            if not b:
                warnings.append(f"warning: {_label} source has no banded ticket: {_old} -> {fn}")
                return m.group(0)
            new = f"tickets/{b}/{fn}"
            if new != m.group(2): sources_recomputed += 1
            return f"{m.group(1)}{new}"
        text = SOURCE.sub(_src, text)
    if text != orig:
        p.write_text(text, encoding="utf-8", errors="surrogateescape")
        changed_files.append(new_rel)

# --- prune empty band dirs and empty issues/ dirs ---
def prune_candidates():
    out = []
    for dirpath, dirnames, _f in os.walk(root, followlinks=False):
        d = Path(dirpath); depth = len(d.relative_to(root).parts) if d != root else 0
        dirnames[:] = [dn for dn in dirnames if not (d / dn).is_symlink() and dn not in (".git", "node_modules")
                       and not (depth == 0 and dn == "repos")]
        for dn in dirnames:
            dp = d / dn
            if dn == "issues" and "features" in dp.relative_to(root).parts: out.append(dp)
            elif dn in BANDS and dp.parent.name in ("ideas", "features", "tickets", "implementation-ticket"): out.append(dp)
    return sorted(set(out), key=lambda p: -len(p.parts))
for dp in prune_candidates():
    try:
        if dp.is_dir() and not dp.is_symlink() and not any(dp.iterdir()):
            dp.rmdir(); removed.append(rel(dp))
    except OSError as e:
        errors.append(f"cannot remove empty dir {rel(dp)}: {e}")

# --- report ---
print("Banded-layout migration")
if moves:
    print(f"Moved {len(moves)} item(s):")
    for mv in moves: print(f"  {mv}")
elif errors:
    print("Moved 0 items - errors reported below.")
else:
    print("Moved 0 items - every item already in its derived band.")
print(f"Relative links recomputed: {links_recomputed}")
print(f"reasons.md and out-of-scope.md source: paths recomputed: {sources_recomputed}")
if changed_files: print(f"Files rewritten: {len(changed_files)} ({', '.join(changed_files)})")
if removed: print(f"Empty dirs removed: {len(removed)} ({', '.join(removed)})")
for w in dict.fromkeys(warnings): print(w)
for e in errors: print(f"error: {e}", file=sys.stderr)
if errors: sys.exit(1)
PY
