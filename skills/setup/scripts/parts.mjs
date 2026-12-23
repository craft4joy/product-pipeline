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
  }
}

// --- the setup section of pipeline.yaml, read line by line so that the PM's lines and line ends stay

/** The lines of the section: from `setup:` to its last indented line or closing bracket. Undefined when there is none. */
function sectionOf(lines) {
  const start = lines.findIndex((line) => /^setup:(\s|$)/.test(line))
  if (start === -1) return undefined
  let end = start + 1
  for (let i = end; i < lines.length && !/^[^\s#}\]]/.test(lines[i]); i++) if (/^(\s+\S|[}\]])/.test(lines[i])) end = i + 1
  return { start, end }
}

/** The checksums saved in pipeline.yaml, by part. A one-line form (`setup: {…}`) is not read. */
export function savedParts(yaml) {
  const lines = yaml.split("\n")
  const section = sectionOf(lines)
  if (!section || !/^setup:(\s+#.*)?$/.test(lines[section.start].trimEnd())) return {}
  const entries = lines.slice(section.start + 1, section.end).map((line) => line.match(/^\s+([\w-]+):\s*["']?([0-9a-f]+)/))
  return Object.fromEntries(entries.filter(Boolean).map(([, key, value]) => [key, value]))
}

/** The text of pipeline.yaml with `saved` as its setup section and without the plugin's version of an earlier setup. */
export function withParts(yaml, saved) {
  const end = yaml.includes("\r\n") ? "\r" : ""
  const text = yaml === "" || yaml.endsWith("\n") ? yaml : `${yaml}${end}\n`
  const lines = text.split("\n").filter((line) => !/^plugin-version:/.test(line))
  const entries = Object.entries(saved).map(([key, value]) => `  ${key}: ${value}${end}`)
  const section = sectionOf(lines)
  if (section) {
    const comment = lines[section.start].trimEnd().match(/\s+#.*$/)?.[0] ?? ""
    const comments = lines.slice(section.start + 1, section.end).filter((line) => /^\s*#/.test(line))
    lines.splice(section.start, section.end - section.start, `setup:${comment}${end}`, ...comments, ...entries)
  } else lines.splice(-1, 0, `setup:${end}`, ...entries)
  return lines.join("\n")
}
