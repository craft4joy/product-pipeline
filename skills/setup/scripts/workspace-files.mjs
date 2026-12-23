// Writes what setup writes the same way everywhere: hooks, settings, .gitignore, the domain rules and the block in CLAUDE.md.
//
// Usage: node workspace-files.mjs check <workspace>                          lists what would happen; writes nothing
//        node workspace-files.mjs write <workspace> [--replace <file> ...]   writes; keeps what the PM changed unless named
//        node workspace-files.mjs block <workspace> <block file> [--replace] puts the block into CLAUDE.md or AGENTS.md
//        node workspace-files.mjs checksums <workspace>                      saves the checksums of what setup writes in pipeline.yaml
//        node workspace-files.mjs mark <file>                                renews the checksum of one file (for tests)
//
// Every file and block carries a mark with a checksum of its content. A checksum that no longer fits means: changed by the PM.
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { delimiter, dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { checksum, domainRules, gitignore, HOOKS, hookText, parts, savedParts, sharedSettings, withParts } from "./parts.mjs"

const MARK = /^(?:\/\/|<!--) product-pipeline setup: ([0-9a-f]+)(?: -->)?\n/m

// --- marks

const unmarked = (text) => text.replace(MARK, "")

function marked(path, text) {
  const mark = `product-pipeline setup: ${checksum(text)}`
  return (path.endsWith(".md") ? `<!-- ${mark} -->\n` : `// ${mark}\n`) + text
}

/** new, unchanged, update, "changed by the PM" or "not from setup" */
function stateOf(current, wanted) {
  if (current === undefined) return "new"
  const mark = current.match(MARK)?.[1]
  if (!mark) return "not from setup"
  if (mark !== checksum(unmarked(current))) return "changed by the PM"
  return unmarked(current) === wanted ? "unchanged" : "update"
}

const KEPT = new Set(["changed by the PM", "not from setup"])

// --- files

function files() {
  const hooks = ["hook-tools.mjs", ...new Set(HOOKS.map((hook) => hook.file))]
  return [
    ...hooks.map((name) => ({ path: `.claude/hooks/${name}`, text: hookText(name) })),
    { path: "docs/agents/domain.md", text: domainRules() },
  ]
}

function readIfThere(path) {
  return existsSync(path) ? readFileSync(path, "utf8") : undefined
}

function put(path, text) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text)
}

// --- settings and .gitignore: added to what is there, nothing is taken away

function jsonOf(root, path) {
  const text = readIfThere(join(root, path))
  if (text === undefined) return {}
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new Error(`${path} is not valid JSON (${error.message}). Nothing was written.`)
  }
}

/** The temp folder stands in the local file: Claude Code ignores folders in the shared one for the reading block. */
function localSettings(settings) {
  const result = structuredClone(settings)
  result.permissions ??= {}
  const folders = (result.permissions.additionalDirectories ??= [])
  if (!folders.includes(tmpdir())) folders.push(tmpdir())
  return result
}

export function missingSandboxTools(platform = process.platform, isThere = onPath) {
  if (platform === "win32") return ["a system with a sandbox (WSL2)"]
  if (platform !== "linux") return []
  return [["bwrap", "bubblewrap"], ["socat", "socat"]].filter(([command]) => !isThere(command)).map(([, name]) => name)
}

function onPath(command) {
  return (process.env.PATH ?? "").split(delimiter).some((dir) => dir && existsSync(join(dir, command)))
}

/** The report of everything setup would do; with `write` it is also done. */
function workspaceFiles(root, { write = false, replace = [] } = {}) {
  const report = []
  const writes = []
  for (const { path, text } of files()) {
    const state = stateOf(readIfThere(join(root, path)), text)
    report.push(`${state}: ${path}`)
    if (state !== "unchanged" && (!KEPT.has(state) || replace.includes(path))) writes.push([path, marked(path, text)])
  }
  const notes = []
  const merged = [
    [".claude/settings.json", sharedSettings(jsonOf(root, ".claude/settings.json"), notes)],
    [".claude/settings.local.json", localSettings(jsonOf(root, ".claude/settings.local.json"))],
  ].map(([path, settings]) => [path, `${JSON.stringify(settings, null, 2)}\n`])
  for (const [path, text] of [...merged, [".gitignore", gitignore(readIfThere(join(root, ".gitignore")))]]) {
    const current = readIfThere(join(root, path))
    const same = current === text || (path.endsWith(".json") && current !== undefined && JSON.stringify(JSON.parse(current)) === JSON.stringify(JSON.parse(text)))
    report.push(`${current === undefined ? "new" : same ? "unchanged" : "added to"}: ${path}`)
    if (!same) writes.push([path, text])
  }
  const missing = missingSandboxTools()
  if (missing.length) notes.push(`the sandbox needs: ${missing.join(", ")}; without it, the reading block and the hooks still apply`)
  if (write) for (const [path, text] of writes) put(join(root, path), text)
  return [...report, ...notes]
}

// --- the block

const BLOCK = /^## Agent skills\n[\s\S]*?(?=^## |(?![\s\S]))/m

function blockInto(root, block, { replace = false } = {}) {
  const name = existsSync(join(root, "CLAUDE.md")) || !existsSync(join(root, "AGENTS.md")) ? "CLAUDE.md" : "AGENTS.md"
  const text = readIfThere(join(root, name)) ?? ""
  const current = text.match(BLOCK)?.[0]
  const wanted = block.replace(/^## Agent skills\n/, "").trim() + "\n"
  const inside = current?.replace(/^## Agent skills\n/, "").trimEnd()
  const state = stateOf(inside === undefined ? undefined : `${inside.trimStart()}\n`, wanted)
  const report = `${state}: ${name}, "Agent skills"`
  if (state === "unchanged" || (KEPT.has(state) && !replace)) return [report]

  const written = `## Agent skills\n\n${marked("block.md", wanted)}`
  if (current) {
    const rest = text.slice(text.indexOf(current) + current.length)
    put(join(root, name), text.slice(0, text.indexOf(current)) + written + (rest ? `\n${rest}` : ""))
  } else put(join(root, name), text ? `${text.trimEnd()}\n\n${written}` : written)
  return [report]
}

// --- checksums in pipeline.yaml

/** The plugin's version counts, also where the PM kept their own. The auto mode entries are saved elsewhere, once the PM has them. */
function saveChecksums(root) {
  const path = join(root, "pipeline.yaml")
  const yaml = readIfThere(path)
  if (yaml === undefined) throw new Error("pipeline.yaml is not there; write it first. Nothing was written.")
  const saved = Object.fromEntries(Object.entries(parts()).map(([key, part]) => [key, part.checksum]))
  delete saved["auto-mode"]
  const autoMode = savedParts(yaml)["auto-mode"]
  if (autoMode) saved["auto-mode"] = autoMode
  writeFileSync(path, withParts(yaml, saved))
  return ["saved: pipeline.yaml, the checksums of what setup writes"]
}

// --- command line

function main([command, target, ...rest]) {
  if (command === "check") return workspaceFiles(target)
  if (command === "write") return workspaceFiles(target, { write: true, replace: rest.filter((arg) => arg !== "--replace") })
  if (command === "block") return blockInto(target, readFileSync(rest[0], "utf8"), { replace: rest.includes("--replace") })
  if (command === "checksums") return saveChecksums(target)
  if (command === "mark") {
    writeFileSync(target, marked(target, unmarked(readFileSync(target, "utf8"))))
    return []
  }
  throw new Error("Usage: node workspace-files.mjs check|write|block|checksums|mark <workspace or file> …")
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    for (const line of main(process.argv.slice(2))) console.log(line)
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
