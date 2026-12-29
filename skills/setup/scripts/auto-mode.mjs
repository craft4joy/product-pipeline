// The offer of entries for Claude Code's auto mode. The PM saves them in the user settings; nothing here reads or writes those.
//
// Usage: node auto-mode.mjs entries <workspace> <repos file>   prints the saved choice, the entries, and which are new or outdated
//        node auto-mode.mjs line <proposal file>               prints the line the PM pastes to save exactly this file
//        node auto-mode.mjs saved <workspace> <entries file>   writes the choice, the entries and their checksum into pipeline.yaml
//
// Repos file: a JSON list of { name, url, role, visibility }; where each repo lies comes from pipeline.yaml. Entries file: the output of `entries` with `choice` set.
import { createHash } from "node:crypto"
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { isAbsolute, join, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { ENTRIES, parts, savedParts, sectionLines, withParts, withSection } from "./parts.mjs"
import { repoList, reposOf } from "./repos.mjs"

export { ENTRIES }

const LISTS = ["environment", "soft_deny", "hard_deny"]
const DEFAULTS = "$defaults"

const perList = (textsOf) => Object.fromEntries(LISTS.map((list) => [list, textsOf(list)]))
const isTexts = (value) => Array.isArray(value) && value.every((text) => typeof text === "string")

// --- entries

/** `<owner>/<name>` of a hosted repo; a local path says nothing to others and may hold a person's name. */
function fullName({ name, url = "", outside }) {
  const hosted = url.match(/^(?:(?:https?|ssh|git):\/\/[^/]+\/|(?:[^@/\\:]+@)?[^@/\\:]{2,}:\/?(?!\/))([^\\]+?)(?:\.git)?\/*$/)
  if (hosted) return hosted[1]
  return outside ? name : `repos/${name}`
}

const trusted = (repo) =>
  `**Trusted repo**: ${fullName(repo)} (${repo.visibility ?? "visibility unknown"}), a code repo of a pipeline workspace`
const TRUSTED = /^\*\*Trusted repo\*\*: .+ \((public|private|visibility unknown)\), a code repo of a pipeline workspace$/

const folderStart = (folder) => `**Folder of a pipeline workspace**: ${folder} (`
const folderOutside = (repo) => `${folderStart(repo.folder)}${fullName(repo)})`

/** The pipeline's entries with one line per code-writing repo, the global constitution's too, and one per folder outside the workspace. */
export function entriesFor(repos) {
  const isTrusted = (repo) => repo.role === "code-writing" || repo.globalConstitution
  const lines = [...repos.filter(isTrusted).map(trusted), ...repos.filter((repo) => repo.outside).map(folderOutside)]
  return { ...ENTRIES, environment: [...ENTRIES.environment, ...lines] }
}

// --- the proposal

const EMPTY = ["allow", "remove_from_permissions_allow", "notes"]
const FIXED = { mode: "append", scope: "all" }

/** What Claude Code would refuse, or what would do more than add the entries. */
export function proposalProblems(proposal) {
  if (proposal === null || typeof proposal !== "object" || Array.isArray(proposal)) return ["the proposal must be one JSON object"]
  if (!LISTS.some((list) => list in proposal)) {
    const wrapper = Object.keys(proposal).find((key) => LISTS.some((list) => Array.isArray(proposal[key]?.[list])))
    if (wrapper) return [`the proposal stands inside "${wrapper}"; its lists must stand at the top level`]
  }
  const problems = []
  for (const list of LISTS) {
    const texts = proposal[list]
    if (!isTexts(texts)) problems.push(`${list}: must be a list of texts`)
    else if (list === "environment") {
      if (texts.includes(DEFAULTS)) problems.push(`${list}: must not hold "${DEFAULTS}"`)
    } else if (texts.length && texts[0] !== DEFAULTS) problems.push(`${list}: "${DEFAULTS}" must stand first`)
  }
  for (const key of EMPTY) {
    if (key in proposal && !(Array.isArray(proposal[key]) && proposal[key].length === 0)) problems.push(`${key}: must be an empty list`)
  }
  for (const [key, value] of Object.entries(FIXED)) {
    if (key in proposal && proposal[key] !== value) problems.push(`${key}: must be "${value}"`)
  }
  const known = [...LISTS, ...EMPTY, ...Object.keys(FIXED)]
  for (const key of Object.keys(proposal)) if (!known.includes(key)) problems.push(`${key}: does not belong in a proposal`)
  return problems
}

/** What a file still needs before it can be saved. An empty block list could take Claude Code's own rules away. */
function missingIn(proposal) {
  const empty = ["soft_deny", "hard_deny"].filter((list) => proposal[list].length === 0)
  const missing = [...EMPTY, ...Object.keys(FIXED)].filter((key) => !(key in proposal))
  return [...empty.map((list) => `${list}: "${DEFAULTS}" must stand first, also when nothing follows`), ...missing.map((key) => `${key}: is missing`)]
}

function pathProblem(file) {
  if (!isAbsolute(file)) return `${file}: the path must be absolute`
  // How the command reads quotes in a path is not known, so no line is given that may break
  if (/[\s"'`]/.test(file)) return `${file}: the path must not hold a space or a quote; put the file elsewhere in the temp folder`
  if (!existsSync(file)) return `${file} is not there`
  const temps = [tmpdir(), process.env.CLAUDE_CODE_TMPDIR, "/tmp"].filter((folder) => folder && existsSync(folder))
  const real = realpathSync(file)
  if (!temps.some((folder) => real.startsWith(realpathSync(folder) + sep))) return `${file}: the file must lie in the temp folder`
}

function line(file) {
  const problem = pathProblem(file)
  if (problem) throw new Error(problem)
  const bytes = readFileSync(file)
  const proposal = parsed(bytes.toString("utf8"), file)
  const found = proposalProblems(proposal)
  const problems = found.length ? found : missingIn(proposal)
  if (problems.length) throw new Error(problems.join("\n"))
  const sha256 = createHash("sha256").update(bytes).digest("hex")
  return `/auto-mode-setup --apply-target user --expect-sha256 ${sha256} --apply-file ${file}`
}

// --- the choice in pipeline.yaml

/** The choice and the entries that `saved` wrote; the choice is null when there is none. */
export function savedChoice(yaml) {
  const [head = "", ...lines] = sectionLines(yaml, "auto-mode")
  const saved = { choice: null, ...perList(() => []) }
  if (/^auto-mode:\s*["']?(no|false)\b/i.test(head)) return { ...saved, choice: "no" }
  let list
  for (const text of lines) {
    saved.choice ??= text.match(/^\s+choice:\s*["']?(pipeline|scan)\b/)?.[1] ?? null
    list = text.match(/^\s+(\w+):/)?.[1] ?? list
    const entry = text.match(/^\s+- (".*")$/)?.[1]
    if (entry && LISTS.includes(list)) saved[list].push(JSON.parse(entry))
  }
  return saved
}

/**
 * How a line about a folder outside is saved: with the folder as pipeline.yaml writes it, so that the line fits every computer.
 * What the PM pastes holds the absolute folder. The function returned gives undefined for every other text.
 */
function savedFolderLines(root, yaml) {
  const written = new Map(reposOf(yaml).map((repo) => [repo.name, repo.folder]))
  const starts = repoList(root, yaml)
    .filter((repo) => repo.outside)
    .map((repo) => [folderStart(repo.folder), folderStart(written.get(repo.name))])
    .sort(([a], [b]) => b.length - a.length) // "/lib (old)" before "/lib"
  return (text) => {
    const [absolute, saved] = starts.find(([start]) => text.startsWith(start) && text.endsWith(")")) ?? []
    return absolute && saved + text.slice(absolute.length)
  }
}

function entries(root, reposFile) {
  const yaml = yamlOf(root)
  const saved = savedChoice(yaml)
  const places = new Map(repoList(root, yaml).map(({ name, globalConstitution, outside, folder }) => [name, { globalConstitution, outside, folder }]))
  const wanted = entriesFor(parsed(readFileSync(reposFile, "utf8"), reposFile).map((repo) => ({ ...repo, ...places.get(repo.name) })))
  const savedLine = savedFolderLines(root, yaml)
  const asSaved = (text) => savedLine(text) ?? text
  const added = perList((list) => wanted[list].filter((text) => !saved[list].includes(asSaved(text))))
  const outdated = perList((list) => saved[list].filter((text) => !wanted[list].map(asSaved).includes(text)))
  return JSON.stringify({ choice: saved.choice, ...wanted, new: added, outdated }, null, 2)
}

/** Only the pipeline's own entries, and all of them: nothing from a scan belongs into the workspace. */
function entriesProblems(content, savedLine) {
  return LISTS.flatMap((list) => {
    if (!isTexts(content[list])) return [`${list}: must be a list of texts`]
    const foreign = content[list].filter((text) => !ENTRIES[list].includes(text) && !(list === "environment" && (TRUSTED.test(text) || savedLine(text))))
    const missing = ENTRIES[list].filter((text) => !content[list].includes(text))
    return [...foreign.map((text) => `${list}: not an entry of the pipeline: ${text}`), ...missing.map((text) => `${list}: is missing: ${text}`)]
  })
}

function saveChoice(root, entriesFile) {
  const yaml = yamlOf(root)
  const content = parsed(readFileSync(entriesFile, "utf8"), entriesFile)
  if (!["no", "pipeline", "scan"].includes(content?.choice)) throw new Error('choice: must be "no", "pipeline" or "scan". Nothing was written.')
  const checksums = savedParts(yaml)
  if (content.choice === "no") {
    // Without its checksum, changed entries bring no reminder after a no
    const { "auto-mode": before, ...others } = checksums
    const text = before ? withParts(yaml, others) : yaml
    writeFileSync(join(root, "pipeline.yaml"), withSection(text, "auto-mode: no", []))
    return "saved: pipeline.yaml, no entries for auto mode"
  }
  const savedLine = savedFolderLines(root, yaml)
  const problems = entriesProblems(content, savedLine)
  if (problems.length) throw new Error([...problems, "Nothing was written."].join("\n"))
  // JSON's quoting is valid YAML
  const lists = LISTS.flatMap((list) => [`  ${list}:`, ...content[list].map((text) => `    - ${JSON.stringify(savedLine(text) ?? text)}`)])
  const text = withSection(yaml, "auto-mode:", [`  choice: ${content.choice}`, ...lists])
  writeFileSync(join(root, "pipeline.yaml"), withParts(text, { ...checksums, "auto-mode": parts()["auto-mode"].checksum }))
  return "saved: pipeline.yaml, the choice about auto mode and the pipeline's entries"
}

function yamlOf(root) {
  const path = join(root, "pipeline.yaml")
  if (!existsSync(path)) throw new Error("pipeline.yaml is not there; write it first. Nothing was written.")
  return readFileSync(path, "utf8")
}

function parsed(text, path) {
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new Error(`${path} is not valid JSON (${error.message})`)
  }
}

// --- command line

function main([command, ...args]) {
  if (command === "entries" && args.length === 2) return entries(...args)
  if (command === "line" && args.length === 1) return line(...args)
  if (command === "saved" && args.length === 2) return saveChoice(...args)
  throw new Error("Usage: node auto-mode.mjs entries <workspace> <repos file> | line <proposal file> | saved <workspace> <entries file>")
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(main(process.argv.slice(2)))
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
