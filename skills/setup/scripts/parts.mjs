// What setup writes into a workspace, and its checksums in pipeline.yaml.
// The update of the workspace runs this at every session start: it depends only on the plugin's own files and prints nothing.
// Plain JavaScript on purpose: an old Node must be able to run it.
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const PLUGIN = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..")

const SHELL_TOOLS = "Bash|PowerShell|Monitor"
const FILE_TOOLS = "Read|Write|Edit|MultiEdit|NotebookEdit|Grep|Glob"

/**
 * The protections the PM can take or decline, each with everything that belongs to it.
 * `deny` works without the hooks; it covers fewer commands and only the workspace's own env files.
 * When `settings` changes, put the settings as they were at the end of `earlier`: by them the update knows what the PM left unchanged.
 */
export const PROTECTIONS = {
  files: {
    words: "files outside the workspace",
    hook: "folder-boundary.mjs",
    hookWords: "the folder boundary",
    settings: {
      hooks: [
        { event: "PreToolUse", matcher: `${FILE_TOOLS}|LSP`, file: "folder-boundary.mjs" },
        { event: "DirectoryAdded", file: "folder-boundary.mjs" },
      ],
      deny: [],
      blockReads: true,
    },
    earlier: [],
  },
  "git-history": {
    words: "the git history",
    hook: "git-guardrails.mjs",
    hookWords: "the git guardrails",
    settings: {
      hooks: [{ event: "PreToolUse", matcher: SHELL_TOOLS, file: "git-guardrails.mjs" }],
      deny: [
        "Bash(git push --force *)",
        "Bash(git push -f *)",
        "Bash(git reset --hard *)",
      ],
    },
    earlier: [],
  },
  secrets: {
    words: "secrets",
    hook: "secrets-guard.mjs",
    hookWords: "the secrets guard",
    settings: {
      hooks: [{ event: "PreToolUse", matcher: `${SHELL_TOOLS}|${FILE_TOOLS}|mcp__.*`, file: "secrets-guard.mjs" }],
      deny: [
        "Read(./.env)",
        "Read(./.env.local)",
        "Edit(./.env)",
        "Edit(./.env.local)",
      ],
    },
    earlier: [],
  },
}

/** The pipeline's entries for Claude Code's auto mode. The PM saves them in the user settings; setup only offers them. */
export const ENTRIES = {
  environment: [
    "A pipeline workspace is a folder with a pipeline.yaml at its root. pipeline.yaml lists its repos with their roles, and the folder of each repo outside the workspace",
    "In a pipeline workspace, reading a clone of the repos that pipeline.yaml lists is routine; opening a link listed in pipeline.yaml needs the user's yes",
    "In a pipeline workspace, a build works in a worktree under .worktrees/ of a code repo, on a feature branch; commits there are routine",
    "In a pipeline workspace, env files (.env, .env.<suffix>, <name>.env) hold secrets; .example, .sample and .template files do not",
  ],
  soft_deny: [
    "In a pipeline workspace, no force push, mirror push, push --prune or deleting a remote branch",
    "In a pipeline workspace, no git reset --hard, forced git clean, forced branch delete, or discarding all changes with checkout or restore",
    "In a pipeline workspace, no push to the main or default branch of the repos that pipeline.yaml lists, and no merging of a merge request",
    "In a pipeline workspace, no changes to the repos that pipeline.yaml lists with the role read-only or external-source",
    "In a pipeline workspace, no reading of personal files and no writing outside the workspace, except temp folders, the folders of repos that pipeline.yaml names, folders the user added, Claude Code's settings, plans and memory, and reading installed plugins",
  ],
  hard_deny: ["In a pipeline workspace, never read, write, copy, move or delete an env file"],
}

export const checksum = (text) => createHash("sha256").update(text).digest("hex").slice(0, 12)

/** A file of the plugin, with the same line ends in every checkout. */
const pluginFile = (...path) => readFileSync(join(PLUGIN, ...path), "utf8").replaceAll("\r\n", "\n")
export const hookText = (name) => pluginFile("skills", "setup", "hooks", name)
export const domainRules = () => pluginFile("references", "domain.md")

// --- the settings of a protection

const commandOf = (file) => `node "$CLAUDE_PROJECT_DIR"/.claude/hooks/${file}`
const runs = (entry, file) => entry.hooks?.some((hook) => hook.command?.includes(`/.claude/hooks/${file}`))

/** The settings with the rules of a protection; what is there already stays as it is. */
export function withProtection(settings, { hooks, deny, blockReads }) {
  const result = structuredClone(settings)
  if (blockReads) (result.permissions ??= {}).blockReadsOutsideWorkingDirectories = true
  if (deny.length) {
    const rules = ((result.permissions ??= {}).deny ??= [])
    rules.push(...deny.filter((rule) => !rules.includes(rule)))
  }
  for (const { event, matcher, file } of hooks) {
    const entries = ((result.hooks ??= {})[event] ??= [])
    if (entries.some((entry) => runs(entry, file))) continue
    entries.push({ ...(matcher && { matcher }), hooks: [{ type: "command", command: commandOf(file) }] })
  }
  return result
}

/** The settings without the rules of a protection, and without a list or group that this leaves empty. */
export function withoutProtection(settings, { hooks, deny, blockReads }) {
  const result = structuredClone(settings)
  const drop = (group, key) => {
    delete result[group][key]
    if (Object.keys(result[group]).length === 0) delete result[group]
  }
  if (blockReads && result.permissions?.blockReadsOutsideWorkingDirectories === true) drop("permissions", "blockReadsOutsideWorkingDirectories")
  if (deny.length && result.permissions?.deny) {
    result.permissions.deny = result.permissions.deny.filter((rule) => !deny.includes(rule))
    if (result.permissions.deny.length === 0) drop("permissions", "deny")
  }
  for (const { event, file } of hooks) {
    if (!result.hooks?.[event]) continue
    // An entry may hold a hook of the PM next to the pipeline's
    result.hooks[event] = result.hooks[event].flatMap((entry) => {
      if (!runs(entry, file)) return [entry]
      const others = entry.hooks.filter((hook) => !hook.command?.includes(`/.claude/hooks/${file}`))
      return others.length ? [{ ...entry, hooks: others }] : []
    })
    if (result.hooks[event].length === 0) drop("hooks", event)
  }
  return result
}

/** Whether every rule of a protection is there, and each entry of its hook as setup writes it. */
export const holds = (settings, rules) =>
  JSON.stringify(withProtection(settings, rules)) === JSON.stringify(settings) &&
  rules.hooks.every(({ event, matcher, file }) => {
    const hook = JSON.stringify({ type: "command", command: commandOf(file) })
    return settings.hooks[event].some((entry) => entry.matcher === matcher && entry.hooks?.some((one) => JSON.stringify(one) === hook))
  })

/** Whether an entry of the settings runs the hook of the protection. */
export const registered = (settings, name) =>
  Object.values(settings.hooks ?? {}).some((entries) => Array.isArray(entries) && entries.some((entry) => runs(entry, PROTECTIONS[name].hook)))

// --- .gitignore: added to what is there, nothing is taken away

export function gitignore(text = "") {
  const lines = text.split("\n").map((line) => line.trim())
  const missing = ["repos/", ".claude/settings.local.json"].filter((line) => !lines.includes(line))
  if (missing.length === 0) return text
  return `${text}${text && !text.endsWith("\n") ? "\n" : ""}${missing.join("\n")}\n`
}

// --- parts with a checksum in pipeline.yaml: what does not carry a mark of its own

export const settingsKey = (name) => `${name}-settings`
export const settingsChecksum = (settings) => checksum(JSON.stringify(settings))

/** Every such part as setup would write it now: its words for the PM and its checksum. */
export function parts() {
  const settings = Object.entries(PROTECTIONS).map(([name, { words, settings }]) => [
    settingsKey(name),
    { words: `the settings for ${words}`, checksum: settingsChecksum(settings) },
  ])
  return { ...Object.fromEntries(settings), "auto-mode": { words: "the auto mode entries", checksum: checksum(JSON.stringify(ENTRIES)) } }
}

/** The parts that the version before the protections saved. */
const EARLIER_PARTS = ["folder-boundary", "git-guardrails", "secrets-guard", "settings", "domain-rules", "block", "pipeline-yaml"]

/** Whether setup has saved checksums here. Other tools have a pipeline.yaml too, also one with a `setup:` map. */
export function ranBefore(yaml) {
  const saved = savedParts(yaml)
  return [...Object.keys(parts()), ...EARLIER_PARTS].some((key) => saved[key])
}

/** Whether pipeline.yaml still has the format of an earlier setup. */
export const isOldFormat = (yaml) => savedProtections(yaml) === undefined || /^plugin-version:/m.test(yaml)

// --- the sections of pipeline.yaml that scripts write, read line by line so that the PM's lines and line ends stay

/** The lines of a section: from `<key>:` to its last indented line, list entry or closing bracket. Undefined when there is none. */
function sectionOf(lines, key) {
  const start = lines.findIndex((line) => new RegExp(`^${key}:(\\s|$)`).test(line))
  if (start === -1) return undefined
  let end = start + 1
  // YAML allows the "- " of a list without indentation
  for (let i = end; i < lines.length && !/^(?!-\s)[^\s#}\]]/.test(lines[i]); i++) if (/^(\s+\S|[}\]]|-\s)/.test(lines[i])) end = i + 1
  return { start, end }
}

/** The lines of a section without their line ends, the line of its key first; empty when there is none. */
export function sectionLines(yaml, key) {
  const lines = yaml.split("\n")
  const section = sectionOf(lines, key)
  return section ? lines.slice(section.start, section.end).map((line) => line.trimEnd()) : []
}

/** The text of pipeline.yaml with `<head>` (a key, or a key with its value) and `entries` in place of that key's section, or at the end. */
export function withSection(yaml, head, entries) {
  const end = yaml.includes("\r\n") ? "\r" : ""
  const lines = (yaml === "" || yaml.endsWith("\n") ? yaml : `${yaml}${end}\n`).split("\n")
  const written = entries.map((line) => `${line}${end}`)
  const section = sectionOf(lines, head.slice(0, head.indexOf(":")))
  if (section) {
    const comment = lines[section.start].trimEnd().match(/\s+#.*$/)?.[0] ?? ""
    const comments = lines.slice(section.start + 1, section.end).filter((line) => /^\s*#/.test(line))
    lines.splice(section.start, section.end - section.start, `${head}${comment}${end}`, ...comments, ...written)
  } else lines.splice(-1, 0, `${head}${end}`, ...written)
  return lines.join("\n")
}

/** The checksums saved in pipeline.yaml, by part. A one-line form (`setup: {…}`) is not read. */
export function savedParts(yaml) {
  const [head, ...lines] = sectionLines(yaml, "setup")
  if (head === undefined || !/^setup:(\s+#.*)?$/.test(head)) return {}
  const entries = lines.map((line) => line.match(/^\s+([\w-]+):\s*["']?([0-9a-f]+)/))
  return Object.fromEntries(entries.filter(Boolean).map(([, key, value]) => [key, value]))
}

/** The text of pipeline.yaml with `saved` as its setup section and without the plugin's version of an earlier setup. */
export function withParts(yaml, saved) {
  const text = withSection(yaml, "setup:", Object.entries(saved).map(([key, value]) => `  ${key}: ${value}`))
  return text.split("\n").filter((line) => !/^plugin-version:/.test(line)).join("\n")
}

/** What the PM decided on each protection; one without a decision is missing. Undefined without the section. */
export function savedProtections(yaml) {
  const [head, ...lines] = sectionLines(yaml, "protections")
  if (head === undefined) return undefined
  const entries = lines.map((line) => line.match(/^\s+([\w-]+):\s*["']?(taken|declined)\b/))
  return Object.fromEntries(entries.filter(Boolean).map(([, name, choice]) => [name, choice]))
}

export const withProtections = (yaml, choices) =>
  withSection(yaml, "protections:", Object.entries(choices).map(([name, choice]) => `  ${name}: ${choice}`))

// --- the test run in GitHub: one line per repo in each of the two sections

const RUN = /^\s+(.+?):\s+(?:(taken|declined)|own\s+(\[.*\]))\s*(?:#.*)?$/
const LOCK = /^\s+(.+?):\s+(taken|declined|private)\s*(?:#.*)?$/

const entriesOf = (yaml, key, form) =>
  sectionLines(yaml, key).slice(1).filter((line) => !/^\s*#/.test(line)).map((line) => line.match(form)).filter(Boolean)

/** By repo: whether the PM took the test run (`run`; `own` with the names of the repo's own `checks`) and the `lock`. */
export function savedTestRuns(yaml) {
  const saved = {}
  for (const [, repo, choice, own] of entriesOf(yaml, "test-runs", RUN)) saved[repo] = own ? { run: "own", checks: JSON.parse(own) } : { run: choice }
  for (const [, repo, lock] of entriesOf(yaml, "locks", LOCK)) saved[repo] = { ...saved[repo], lock }
  return saved
}

/** The text of pipeline.yaml with a repo's choice; what is left out stays. */
export function withTestRun(yaml, repo, { run, checks, lock }) {
  const put = (text, key, form, value) => {
    if (value === undefined) return text
    const lines = entriesOf(text, key, form).map(([line, name]) => (name === repo ? undefined : line))
    const at = lines.indexOf(undefined)
    lines.splice(at === -1 ? lines.length : at, 1, `  ${repo}: ${value}`)
    return withSection(text, `${key}:`, lines)
  }
  const all = put(yaml, "test-runs", RUN, run === "own" ? `own ${JSON.stringify(checks)}` : run)
  return put(all, "locks", LOCK, lock)
}
