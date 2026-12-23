// What setup writes into a workspace, and its checksums in pipeline.yaml.
// The setup reminder runs this at every session start: it depends only on the plugin's own files and prints nothing.
// Plain JavaScript on purpose: an old Node must be able to run it.
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const PLUGIN = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..")

const SHELL_TOOLS = "Bash|PowerShell|Monitor"
const FILE_TOOLS = "Read|Write|Edit|MultiEdit|NotebookEdit|Grep|Glob"
export const HOOKS = [
  { event: "PreToolUse", matcher: `${FILE_TOOLS}|LSP`, file: "folder-boundary.mjs" },
  { event: "PreToolUse", matcher: SHELL_TOOLS, file: "git-guardrails.mjs" },
  { event: "PreToolUse", matcher: `${SHELL_TOOLS}|${FILE_TOOLS}|mcp__.*`, file: "secrets-guard.mjs" },
  { event: "DirectoryAdded", file: "folder-boundary.mjs" },
]

/** Works without the hooks; covers fewer commands and only the workspace's own env files. */
const BACKSTOP = [
  "Bash(git push --force *)",
  "Bash(git push -f *)",
  "Bash(git reset --hard *)",
  "Read(./.env)",
  "Read(./.env.local)",
  "Edit(./.env)",
  "Edit(./.env.local)",
]

/** The pipeline's entries for Claude Code's auto mode. The PM saves them in the user settings; setup only offers them. */
export const ENTRIES = {
  environment: [
    "A pipeline workspace is a folder with a pipeline.yaml at its root. pipeline.yaml lists its repos in repos/ with their roles",
    "In a pipeline workspace, reading a cloned repo in repos/ is routine; opening a link listed in pipeline.yaml needs the user's yes",
    "In a pipeline workspace, a build works in a worktree under .worktrees/ of a code repo, on a feature branch; commits there are routine",
    "In a pipeline workspace, env files (.env, .env.<suffix>, <name>.env) hold secrets; .example, .sample and .template files do not",
  ],
  soft_deny: [
    "In a pipeline workspace, no force push, mirror push, push --prune or deleting a remote branch",
    "In a pipeline workspace, no git reset --hard, forced git clean, forced branch delete, or discarding all changes with checkout or restore",
    "In a pipeline workspace, no push to the main or default branch of a repo in repos/, and no merging of a merge request",
    "In a pipeline workspace, no changes to a repo in repos/ whose role is read-only or external-source",
    "In a pipeline workspace, no reading of personal files and no writing outside the workspace, except temp folders, folders the user added, Claude Code's settings, plans and memory, and reading installed plugins",
  ],
  hard_deny: ["In a pipeline workspace, never read, write, copy, move or delete an env file"],
}

export const checksum = (text) => createHash("sha256").update(text).digest("hex").slice(0, 12)

/** A file of the plugin, with the same line ends in every checkout. */
const pluginFile = (...path) => readFileSync(join(PLUGIN, ...path), "utf8").replaceAll("\r\n", "\n")
export const hookText = (name) => pluginFile("skills", "setup", "hooks", name)
export const domainRules = () => pluginFile("references", "domain.md")

// --- settings and .gitignore: added to what is there, nothing is taken away

export function sharedSettings(settings, notes = []) {
  const result = structuredClone(settings)
  const turnOn = (group, key) => {
    result[group] ??= {}
    if (result[group][key] === false) notes.push(`kept: ${group}.${key} is false in .claude/settings.json`)
    result[group][key] ??= true
  }
  turnOn("permissions", "blockReadsOutsideWorkingDirectories")
  turnOn("sandbox", "enabled")
  const deny = (result.permissions.deny ??= [])
  deny.push(...BACKSTOP.filter((rule) => !deny.includes(rule)))
  result.hooks ??= {}
  for (const { event, matcher, file } of HOOKS) {
    const entries = (result.hooks[event] ??= [])
    if (entries.some((entry) => entry.hooks?.some((hook) => hook.command?.includes(`/.claude/hooks/${file}`)))) continue
    const command = `node "$CLAUDE_PROJECT_DIR"/.claude/hooks/${file}`
    entries.push({ ...(matcher && { matcher }), hooks: [{ type: "command", command }] })
  }
  return result
}

export function gitignore(text = "") {
  const lines = text.split("\n").map((line) => line.trim())
  const missing = ["repos/", ".claude/settings.local.json"].filter((line) => !lines.includes(line))
  if (missing.length === 0) return text
  return `${text}${text && !text.endsWith("\n") ? "\n" : ""}${missing.join("\n")}\n`
}

// --- parts

/** Every part setup would write now: its words for the PM and its checksum. */
export function parts() {
  const part = (words, ...texts) => ({ words, checksum: checksum(texts.join("\n")) })
  const tools = hookText("hook-tools.mjs")
  return {
    "folder-boundary": part("the folder boundary", hookText("folder-boundary.mjs"), tools),
    "git-guardrails": part("the git guardrails", hookText("git-guardrails.mjs"), tools),
    "secrets-guard": part("the secrets guard", hookText("secrets-guard.mjs"), tools),
    settings: part("the settings", JSON.stringify(sharedSettings({})), gitignore()),
    "domain-rules": part("the domain rules", domainRules()),
    block: part("the block of instructions for the AI", pluginFile("skills", "setup", "templates", "agent-skills-block.md")),
    "pipeline-yaml": part("the format of `pipeline.yaml`", pluginFile("skills", "setup", "templates", "pipeline.yaml")),
    "auto-mode": part("the auto mode entries", JSON.stringify(ENTRIES)),
  }
}

// --- the sections of pipeline.yaml that scripts write, read line by line so that the PM's lines and line ends stay

/** The lines of a section: from `<key>:` to its last indented line or closing bracket. Undefined when there is none. */
function sectionOf(lines, key) {
  const start = lines.findIndex((line) => new RegExp(`^${key}:(\\s|$)`).test(line))
  if (start === -1) return undefined
  let end = start + 1
  for (let i = end; i < lines.length && !/^[^\s#}\]]/.test(lines[i]); i++) if (/^(\s+\S|[}\]])/.test(lines[i])) end = i + 1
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
