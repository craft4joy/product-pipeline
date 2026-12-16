import { existsSync, realpathSync } from "node:fs"

// Pure workspace-scope boundary: no host imports, nothing path-shaped hardcoded.
// The caller passes the opened folder as the root; every other folder is outside.

function normaliseSlashes(value: string): string {
  return value.replaceAll("\\", "/")
}

function isWindowsAbsolute(path: string): boolean {
  return /^[A-Za-z]:\//.test(path)
}

function isAbsolute(path: string): boolean {
  return path.startsWith("/") || isWindowsAbsolute(path)
}

function lexicalNormalise(path: string): string {
  const drive = isWindowsAbsolute(path) ? path.slice(0, 2) : ""
  const absolute = isAbsolute(path)
  const body = drive ? path.slice(3) : path
  const segments: string[] = []
  for (const segment of body.split("/")) {
    if (segment === "" || segment === ".") continue
    if (segment === "..") {
      if (segments.length > 0 && segments[segments.length - 1] !== "..") {
        segments.pop()
      } else if (!absolute) {
        segments.push("..")
      }
      continue
    }
    segments.push(segment)
  }
  const prefix = drive ? `${drive}/` : absolute ? "/" : ""
  const joined = segments.join("/")
  if (joined) return prefix + joined
  return prefix || "."
}

// Canonicalise a path: backslashes become slashes, `.`/`..` resolve lexically,
// and where the path (or its nearest existing ancestor) exists, symlinks
// resolve through realpath. A relative path resolves against `baseDir` when given.
export function canonicalisePath(input: string, baseDir?: string): string {
  const trimmed = input.trim()
  if (!trimmed) return ""
  let path = normaliseSlashes(trimmed)
  if (!isAbsolute(path) && baseDir?.trim()) {
    const base = normaliseSlashes(baseDir.trim()).replace(/\/+$/, "")
    path = `${base}/${path}`
  }
  path = lexicalNormalise(path)
  if (!path.startsWith("/") || isWindowsAbsolute(path)) return path
  let current = path
  const rest: string[] = []
  while (true) {
    if (existsSync(current)) {
      let resolved: string
      try {
        resolved = normaliseSlashes(realpathSync(current))
      } catch {
        return path
      }
      const joined = rest.length
        ? `${resolved.replace(/\/+$/, "")}/${rest.join("/")}`
        : resolved
      return lexicalNormalise(joined || "/")
    }
    if (current === "/") return path
    const index = current.lastIndexOf("/")
    const segment = current.slice(index + 1)
    if (segment) rest.unshift(segment)
    current = index === 0 ? "/" : current.slice(0, index)
  }
}

// True when `path` is the root itself or under it, by whole path segments —
// `/srv/workspaces/alpha-evil` is not inside `/srv/workspaces/alpha`.
// A relative path is resolved against the root.
export function isInsideRoot(path: string, root: string): boolean {
  if (!path.trim() || !root.trim()) return false
  const rootCanonical = canonicalisePath(root)
  const pathCanonical = canonicalisePath(path, rootCanonical)
  if (!pathCanonical || !rootCanonical) return false
  const windows = isWindowsAbsolute(pathCanonical) || isWindowsAbsolute(rootCanonical)
  const target = windows ? pathCanonical.toLowerCase() : pathCanonical
  const base = windows ? rootCanonical.toLowerCase() : rootCanonical
  if (target === base) return true
  const prefix = base.endsWith("/") ? base : `${base}/`
  return target.startsWith(prefix)
}

export function isInsideRoots(path: string, roots: readonly string[]): boolean {
  return roots.some((root) => isInsideRoot(path, root))
}
