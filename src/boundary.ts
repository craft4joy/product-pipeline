import { existsSync, realpathSync } from "node:fs"
import { homedir } from "node:os"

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

export interface AllowedRootsInput {
  // The folder the workspace is opened on.
  root?: string
  // Folders the PM explicitly added (host controls, plugin options).
  additions?: readonly string[]
  // The OS temp root, or several; empty when the host has none.
  temp?: string | readonly string[]
}

// The allowed roots of one run: the opened folder first, then every explicit
// addition, then the OS temp root. Empties dropped, duplicates collapsed.
export function buildAllowedRoots(input: AllowedRootsInput): string[] {
  const seen = new Set<string>()
  const roots: string[] = []
  const temp = typeof input.temp === "string" ? [input.temp] : (input.temp ?? [])
  for (const raw of [input.root, ...(input.additions ?? []), ...temp]) {
    const value = (raw ?? "").trim()
    if (!value) continue
    const canonical = canonicalisePath(value)
    if (!canonical || seen.has(canonical)) continue
    seen.add(canonical)
    roots.push(canonical)
  }
  return roots
}

// The configured code checkout, or undefined when none is configured.
// `write-code.repo` may not point outside the workspace (spec D-06): the
// configuration is refused there, and file access never carves it out.
export interface WriteCodeRepo {
  repo: string
  resolved: string
  allowed: boolean
}

export function validateWriteCodeRepo(
  root: string,
  pipelineYaml: string,
): WriteCodeRepo | undefined {
  let inWriteCode = false
  let repo: string | undefined
  for (const line of pipelineYaml.split(/\r?\n/)) {
    if (/^\S/.test(line)) {
      inWriteCode = /^write-code:/.test(line)
      const inline = line.match(/^write-code:\s*(\S.*)$/)?.[1]?.trim()
      if (inline && inline !== "off" && inline.startsWith("{")) {
        const match = inline.match(/\brepo:\s*("([^"]*)"|'([^']*)'|([^,}\s]+))/)
        if (match) repo = match[2] ?? match[3] ?? match[4]
      }
      continue
    }
    if (!inWriteCode) continue
    const match = line.match(/^\s+repo:\s*(.*)$/)
    if (match) {
      const value = match[1].trim().replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1")
      if (value) repo = value
    }
  }
  if (!repo || repo === "off") return undefined
  const resolved = canonicalisePath(repo, root)
  return { repo, resolved, allowed: isInsideRoot(resolved, root) }
}

// The refusal for a reach outside the allowed roots: a hard block naming the
// target and the scope. No confirmation is ever requested before it, and the
// same text applies in interactive and non-interactive runs.
export function refusalMessage(target: string, roots: readonly string[]): string {
  const scope = roots.length ? roots.join(", ") : "no allowed folder"
  return `BLOCKED: '${target}' is outside the opened folder (${scope}). File access outside the opened folder is not allowed.`
}

// ---------------------------------------------------------------------------
// Channel extraction: which values of a tool call are paths.
//
// Coverage is by channel, not by a host's native permission surface: the same
// extraction runs for built-in tools, shell, subagents, MCP and custom tools.
// Free-text values (prompts, regexes, labels) are never scanned as paths.

const PATH_KEYS = new Set([
  "filepath",
  "file_path",
  "path",
  "notebookpath",
  "notebook_path",
  "dir",
  "directory",
  "cwd",
  "workdir",
  "work_dir",
  "working_directory",
  "root",
])

const BASE_KEYS = ["cwd", "workdir", "work_dir", "working_directory", "directory"]

// Devices every command may reach; they are not folders on the scope.
const DEVICE_PATHS = new Set(["/dev/null", "/dev/stdout", "/dev/stderr", "/dev/tty"])

function keyName(key: string): string {
  return key.trim().toLowerCase()
}

export interface ShellOptions {
  // Resolve relative tokens against this directory (the shell's cwd).
  base?: string
  // Expand `~` and `$HOME` (default: the OS home directory).
  home?: string
}

// The path tokens of a shell command: absolute paths, `~` paths, `.`/`..`,
// slash-bearing relative tokens and `--option=/path` values. Plain words,
// flags and URLs are not paths.
export function shellPathTokens(command: string, options: ShellOptions = {}): string[] {
  const home = options.home ?? homedir()
  const tokens: string[] = []
  let current = ""
  let quote: "'" | '"' | null = null

  const flush = () => {
    if (current) tokens.push(current)
    current = ""
  }

  for (let i = 0; i < command.length; i++) {
    const char = command[i]
    if (quote) {
      if (char === quote) quote = null
      else current += char
      continue
    }
    if (char === "'" || char === '"') {
      quote = char
      continue
    }
    if (char === "\\" && i + 1 < command.length) {
      current += command[++i]
      continue
    }
    if (/[\s;&|()<>\n\r\t]/.test(char)) {
      flush()
      continue
    }
    current += char
  }
  flush()

  const paths: string[] = []
  for (let token of tokens) {
    if (!token) continue
    if (/^(https?|ftp|git|ssh):\/\//.test(token) || token.startsWith("git@")) continue
    if (token.startsWith("-") && !token.includes("/")) continue
    const eq = token.indexOf("=")
    if (token.startsWith("-") && eq > 0) token = token.slice(eq + 1)
    if (token.startsWith("~")) token = home + token.slice(1)
    token = token.replaceAll(/\$\{?HOME\}?/g, home)
    if (token.includes("$")) continue // cannot know the expansion; cwd is still judged
    if (DEVICE_PATHS.has(token)) continue
    if (token === "." || token === ".." || token.includes("/")) {
      paths.push(options.base ? canonicalisePath(token, options.base) : token)
    }
  }
  return paths
}

// The static prefix of a glob: everything before the first wildcard.
function globStaticPrefix(pattern: string): string {
  const match = pattern.match(/^[^*?[{]+/)
  const prefix = (match?.[0] ?? "").replace(/\/+$/, "")
  return prefix
}

function walkPathFields(value: unknown, found: string[], base?: string) {
  if (Array.isArray(value)) {
    for (const item of value) walkPathFields(item, found, base)
    return
  }
  if (!value || typeof value !== "object") return
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (typeof entry === "string") {
      if (PATH_KEYS.has(keyName(key)) && entry.trim()) {
        found.push(base && !entry.startsWith("/") ? canonicalisePath(entry, base) : entry)
      }
      continue
    }
    walkPathFields(entry, found, base)
  }
}

// The path candidates of one tool call, by tool name and input.
// Values that carry no base are resolved against the opened folder by the caller.
export function candidatePaths(
  toolName: string,
  input: unknown,
  options: ShellOptions = {},
): string[] {
  const name = toolName.trim().toLowerCase()
  const fields = (input ?? {}) as Record<string, unknown>
  const base = BASE_KEYS.map((key) => fields[key])
    .find((value): value is string => typeof value === "string" && value.trim() !== "")

  if (name === "bash" || name === "shell") {
    const found: string[] = []
    if (base) found.push(base)
    const command = fields.command ?? fields.cmd ?? fields.script
    if (typeof command === "string") {
      found.push(...shellPathTokens(command, { ...options, base }))
    }
    return found
  }

  if (name === "glob") {
    const found: string[] = []
    const searchRoot =
      (typeof fields.path === "string" && fields.path.trim() ? fields.path : undefined) ?? base
    if (searchRoot) found.push(searchRoot)
    const pattern = fields.pattern
    if (typeof pattern === "string") {
      const prefix = globStaticPrefix(pattern)
      if (prefix) {
        found.push(
          searchRoot && !prefix.startsWith("/") ? canonicalisePath(prefix, searchRoot) : prefix,
        )
      }
    }
    return found
  }

  if (name === "grep") {
    const searchRoot =
      (typeof fields.path === "string" && fields.path.trim() ? fields.path : undefined) ?? base
    return searchRoot ? [searchRoot] : []
  }

  const found: string[] = []
  walkPathFields(input, found, base)
  return found
}

