// Writes what setup writes the same way everywhere: hooks, settings, .gitignore, the domain rules and the block in CLAUDE.md.
//
// Usage: node workspace-files.mjs check <workspace> [<choice>]                          lists what would happen; writes nothing
//        node workspace-files.mjs write <workspace> [<choice>] [--replace <what> ...]   writes; keeps what the PM changed unless named
//        node workspace-files.mjs block <workspace> <block file> [--replace]            puts the block into CLAUDE.md or AGENTS.md
//        node workspace-files.mjs close <workspace> <folder>                            takes the permission for the folder of a repo outside away; the folder stays
//        node workspace-files.mjs checksums <workspace> [<choice>]                      saves the choice and the checksums in pipeline.yaml
//        node workspace-files.mjs mark <file>                                           renews the checksum of one file (for tests)
//
// <choice>: --protections <names with commas>, or --protections none. Left out: what is saved, else what is installed.
// <what>: a file, `settings:<protection>` or `sandbox`, as the report names it.
// Every file and block carries a mark with a checksum of its content. A checksum that no longer fits means: changed by the PM.
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  checksum, domainRules, gitignore, holds, hookText, parts, PROTECTIONS, ranBefore, registered, savedParts, savedProtections, withoutProtection, withParts,
  withProtection, withProtections,
} from "./parts.mjs"
import { folderOf, folderProblem, repoList, reposOf } from "./repos.mjs"

const MARK = /^(?:\/\/|<!--) product-pipeline setup: ([0-9a-f]+)(?: -->)?\n/m

// --- marks

export const unmarked = (text) => text.replace(MARK, "")

export function marked(path, text) {
  const mark = `product-pipeline setup: ${checksum(text)}`
  return (path.endsWith(".md") ? `<!-- ${mark} -->\n` : `// ${mark}\n`) + text
}

/** new, unchanged, update, "changed by the PM" or "not from setup" */
export function stateOf(current, wanted) {
  if (current === undefined) return "new"
  const mark = current.match(MARK)?.[1]
  if (!mark) return "not from setup"
  if (mark !== checksum(unmarked(current))) return "changed by the PM"
  return unmarked(current) === wanted ? "unchanged" : "update"
}

const KEPT = new Set(["changed by the PM", "not from setup", "removed by the PM"])

// --- files

export const SETTINGS = ".claude/settings.json"
const LOCAL_SETTINGS = ".claude/settings.local.json"
export const DOMAIN_RULES = "docs/agents/domain.md"
export const TOOLS = "hook-tools.mjs"
export const hookPath = (file) => `.claude/hooks/${file}`

export function readIfThere(path) {
  return existsSync(path) ? readFileSync(path, "utf8") : undefined
}

export function put(path, text) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text)
}

// --- settings

export function jsonOf(root, path) {
  const text = readIfThere(join(root, path))
  if (text === undefined) return {}
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new Error(`${path} is not valid JSON (${error.message}). Nothing was written.`)
  }
}

/** Whether an entry of the settings, in whatever form the PM wrote it, means this folder. */
const means = (root, entry, folder) => folderOf(root, { folder: entry }) === resolve(folder)

/** The local settings with these folders open. They stand there because Claude Code ignores folders in the shared file for the reading block. */
function withFolders(root, settings, added) {
  const open = settings.permissions?.additionalDirectories ?? []
  const missing = added.filter((folder, i) => added.indexOf(folder) === i && !open.some((entry) => means(root, entry, folder)))
  if (missing.length === 0) return settings
  return { ...settings, permissions: { ...settings.permissions, additionalDirectories: [...open, ...missing] } }
}

/** Takes the folder of a repo outside out of the local settings. The folder itself and every other entry stay. */
function closeFolder(root, named) {
  const folder = folderOf(root, { folder: named })
  const settings = jsonOf(root, LOCAL_SETTINGS)
  const open = settings.permissions?.additionalDirectories ?? []
  const others = open.filter((entry) => !means(root, entry, folder))
  if (others.length === open.length) return [`not open: ${folder}`]
  if (others.length) settings.permissions.additionalDirectories = others
  else delete settings.permissions.additionalDirectories
  if (Object.keys(settings.permissions).length === 0) delete settings.permissions
  put(join(root, LOCAL_SETTINGS), `${JSON.stringify(settings, null, 2)}\n`)
  return [`closed: ${folder}`]
}

/** Exactly what an earlier setup wrote; any other sandbox is the PM's. */
export const isSandboxOfSetup = (settings) => JSON.stringify(settings.sandbox) === '{"enabled":true}'

// --- the choice of the protections

const NAMES = Object.keys(PROTECTIONS)

/** Whether the protection's hook is there and in use. */
export const installed = (root, settings, name) => registered(settings, name) && existsSync(join(root, hookPath(PROTECTIONS[name].hook)))

/** The PM's decision on each protection: as named, as saved, or as installed. */
function choicesFor(root, yaml, named) {
  if (named !== undefined) {
    const taken = named === "none" ? [] : named.split(",").map((name) => name.trim())
    const unknown = taken.filter((name) => !NAMES.includes(name))
    if (unknown.length) throw new Error(`unknown protection: ${unknown.join(", ")}; there are ${NAMES.join(", ")}. Nothing was written.`)
    return Object.fromEntries(NAMES.map((name) => [name, taken.includes(name) ? "taken" : "declined"]))
  }
  const saved = savedProtections(yaml)
  if (saved) return saved
  const settings = jsonOf(root, SETTINGS)
  const there = NAMES.filter((name) => installed(root, settings, name))
  if (there.length === 0 && !ranBefore(yaml)) throw new Error("name the PM's choice with --protections <names with commas>|none. Nothing was written.")
  return Object.fromEntries(NAMES.map((name) => [name, there.includes(name) ? "taken" : "declined"]))
}

/** The report of everything setup would do; with `write` it is also done. */
function workspaceFiles(root, { write = false, replace = [], named } = {}) {
  const yaml = readIfThere(join(root, "pipeline.yaml")) ?? ""
  const problems = reposOf(yaml).map((repo) => folderProblem(root, repo)).filter(Boolean)
  if (problems.length) throw new Error([...problems, "Nothing was written."].join("\n"))
  const ran = ranBefore(yaml)
  const choices = choicesFor(root, yaml, named)
  const saved = savedProtections(yaml) ?? {}
  const before = jsonOf(root, SETTINGS)
  const local = jsonOf(root, LOCAL_SETTINGS)
  const report = []
  const writes = []
  const removes = []

  /** `expected`: the file was there after an earlier run, so a missing one was removed by the PM. */
  const file = (path, text, expected) => {
    const found = stateOf(readIfThere(join(root, path)), text)
    const state = found === "new" && expected ? "removed by the PM" : found
    report.push(`${state}: ${path}`)
    if (state !== "unchanged" && (!KEPT.has(state) || replace.includes(path))) writes.push([path, marked(path, text)])
  }

  let settings = before
  const inUse = []
  for (const [name, { hook, settings: rules, earlier }] of Object.entries(PROTECTIONS)) {
    report.push(`protection ${name}: ${choices[name] ?? "not decided"}`)
    const path = hookPath(hook)
    const wasTaken = saved[name] ? saved[name] === "taken" : installed(root, before, name)
    if (choices[name] === "taken") {
      inUse.push(name)
      file(path, hookText(hook), wasTaken)
      if (!wasTaken) settings = withProtection(settings, rules)
      else if (!holds(settings, rules)) {
        report.push(`changed by the PM: settings:${name}`)
        if (replace.includes(`settings:${name}`)) settings = withProtection(withoutProtection(settings, rules), rules)
      }
    } else if (wasTaken || replace.includes(path)) {
      for (const old of [...earlier, rules]) settings = withoutProtection(settings, old)
      const state = stateOf(readIfThere(join(root, path)), hookText(hook))
      if (state === "new") continue
      const kept = KEPT.has(state) && !replace.includes(path)
      report.push(`${kept ? state : "removed"}: ${path}`)
      if (kept) inUse.push(name)
      else removes.push(path)
    }
  }
  if (inUse.length) file(hookPath(TOOLS), hookText(TOOLS))
  else if (removes.length && ["unchanged", "update"].includes(stateOf(readIfThere(join(root, hookPath(TOOLS))), hookText(TOOLS)))) removes.push(hookPath(TOOLS))
  file(DOMAIN_RULES, domainRules(), ran)

  if (!ran && isSandboxOfSetup(settings)) {
    report.push("from an earlier setup: sandbox")
    if (replace.includes("sandbox")) {
      const { sandbox, ...others } = settings
      settings = others
    }
  }
  // The folder of a repo belongs to the repo, not to a protection: it is opened whatever the PM took
  const outside = repoList(root, yaml).filter((repo) => repo.outside).map((repo) => repo.folder)
  for (const folder of new Set(outside)) report.push(`folder outside: ${folder}`)
  const addsTemp = choices.files === "taken" && (!existsSync(join(root, LOCAL_SETTINGS)) || saved.files !== "taken")
  for (const [path, current, wanted] of [[SETTINGS, before, settings], [LOCAL_SETTINGS, local, withFolders(root, local, [...(addsTemp ? [tmpdir()] : []), ...outside])]]) {
    const same = JSON.stringify(current) === JSON.stringify(wanted)
    if (same) continue
    report.push(`${existsSync(join(root, path)) ? "changed" : "new"}: ${path}`)
    writes.push([path, `${JSON.stringify(wanted, null, 2)}\n`])
  }
  const ignored = readIfThere(join(root, ".gitignore"))
  if (gitignore(ignored) !== ignored) {
    report.push(`${ignored === undefined ? "new" : "changed"}: .gitignore`)
    writes.push([".gitignore", gitignore(ignored)])
  }
  if (write) {
    for (const [path, text] of writes) put(join(root, path), text)
    for (const path of removes) rmSync(join(root, path))
  }
  return report
}

// --- the block

export const BLOCK = /^## Agent skills\n[\s\S]*?(?=^## |(?![\s\S]))/m

/** Claude Code reads AGENTS.md only when there is no CLAUDE.md. */
export const blockFile = (root) => (existsSync(join(root, "CLAUDE.md")) || !existsSync(join(root, "AGENTS.md")) ? "CLAUDE.md" : "AGENTS.md")

function blockInto(root, block, { replace = false } = {}) {
  const name = blockFile(root)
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

/** The PM's choice of the protections, and the checksums of what carries no mark. The auto mode entries are saved elsewhere, once the PM has them. */
function saveChecksums(root, named) {
  const path = join(root, "pipeline.yaml")
  const yaml = readIfThere(path)
  if (yaml === undefined) throw new Error("pipeline.yaml is not there; write it first. Nothing was written.")
  writeFileSync(path, upToDate(yaml, choicesFor(root, yaml, named)))
  return ["saved: pipeline.yaml, the checksums of what setup writes"]
}

/** The text of pipeline.yaml in the format of now, with the choices and the checksums. */
export function upToDate(yaml, choices) {
  const saved = Object.fromEntries(Object.entries(parts()).map(([key, part]) => [key, part.checksum]))
  delete saved["auto-mode"]
  const autoMode = savedParts(yaml)["auto-mode"]
  if (autoMode) saved["auto-mode"] = autoMode
  return withParts(withProtections(yaml, choices), saved)
}

// --- command line

function main([command, target, ...rest]) {
  const at = rest.indexOf("--protections")
  const named = at === -1 ? undefined : (rest.splice(at, 2)[1] ?? "")
  if (command === "check") return workspaceFiles(target, { named })
  if (command === "write") return workspaceFiles(target, { write: true, named, replace: rest.filter((arg) => arg !== "--replace") })
  if (command === "block") return blockInto(target, readFileSync(rest[0], "utf8"), { replace: rest.includes("--replace") })
  if (command === "close" && rest[0]) return closeFolder(target, rest[0])
  if (command === "checksums") return saveChecksums(target, named)
  if (command === "mark") {
    writeFileSync(target, marked(target, unmarked(readFileSync(target, "utf8"))))
    return []
  }
  throw new Error("Usage: node workspace-files.mjs check|write|block|close|checksums|mark <workspace or file> …")
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    for (const line of main(process.argv.slice(2))) console.log(line)
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
