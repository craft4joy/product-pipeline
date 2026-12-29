// The repos of pipeline.yaml: where each one lies, and which one is the docs home or the global constitution.
//
// Usage: node repos.mjs list <workspace>   a JSON list of { name, role, docsHome, globalConstitution, outside, folder }
//
// Plain JavaScript on purpose, like parts.mjs: it also runs at a session start.
import { existsSync, readFileSync, realpathSync } from "node:fs"
import { homedir } from "node:os"
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { sectionLines } from "./parts.mjs"

const withoutMark = (yaml) => yaml.replace(/^\uFEFF/, "")

/** A value as YAML means it: without its quotes, or without the comment behind it. Undefined when it is empty; a bare ~ is YAML's word for that. */
function valueOf(text = "") {
  const quoted = text.match(/^(["'])(.*?)\1\s*(?:#.*)?$/)
  const value = quoted ? quoted[2] : text.replace(/(^|\s+)#.*$/, "").trim()
  return value === "" || (value === "~" && !quoted) ? undefined : value
}

/** Every repo under `repos:`. Only the keys of the entry itself count, not what the PM nested below them. */
export function reposOf(yaml) {
  const entries = []
  let dash // where the entries of the list start
  let indent // where the keys of the current entry start
  for (let line of sectionLines(withoutMark(yaml), "repos").slice(1)) {
    const start = line.match(/^(\s*)-(\s+|$)/)
    if (start && (dash ??= start[1].length) === start[1].length) {
      entries.push({})
      indent = undefined
      line = " ".repeat(start[0].length) + line.slice(start[0].length)
    }
    const key = line.match(/^(\s+)([\w-]+):(?:\s+(.*))?$/)
    if (!key || entries.length === 0) continue
    indent ??= key[1].length
    if (key[1].length === indent) entries.at(-1)[key[2]] = valueOf(key[3])
  }
  return entries
    .filter((entry) => entry.name)
    .map((entry) => ({ name: entry.name, url: entry.url, role: entry.role, docsHome: entry["docs-home"] === "true", folder: entry.folder }))
}

/** The absolute folder of a repo. The folder boundary reads a path in the settings in the same way. */
export const folderOf = (workspace, { name, folder }) => resolve(workspace, folder?.replace(/^~(?=$|\/)/, homedir()) ?? join("repos", name))

function isOutside(root, path) {
  const way = relative(resolve(root), resolve(path))
  return way.split(/[/\\]/)[0] === ".." || isAbsolute(way)
}

/** Follows links, also when the last parts of the path do not exist yet. */
function realPath(path) {
  if (existsSync(path)) return realpathSync(path)
  const parent = dirname(path)
  return parent === path ? path : join(realPath(parent), basename(path))
}

/** What is wrong with the `folder:` of a repo. Its permission must open one repo, never the workspace or the home folder with everything in it. */
export function folderProblem(workspace, repo) {
  if (repo.folder === undefined) return undefined
  const folder = folderOf(workspace, repo)
  const isOrHolds = (path) => !isOutside(folder, path) || !isOutside(realPath(folder), realPath(resolve(path)))
  const held = isOrHolds(workspace) ? "the workspace" : isOrHolds(homedir()) ? "the home folder" : undefined
  return held && `the folder of the repo "${repo.name}" in pipeline.yaml, ${repo.folder} (${folder}), is or holds ${held}; name the folder of the repo itself`
}

/** The name of the global constitution's repo, or "none"; undefined when the PM was never asked. */
export function globalConstitutionOf(yaml) {
  const line = withoutMark(yaml).split("\n").find((text) => /^global-constitution:(\s|$)/.test(text))
  return line && valueOf(line.slice(line.indexOf(":") + 1).trim())
}

const ofTheProduct = (yaml) => reposOf(yaml).filter((repo) => repo.name !== globalConstitutionOf(yaml))

/** The repo that holds the docs tree; undefined when there is none yet. */
export const docsHomeOf = (yaml) => ofTheProduct(yaml).find((repo) => repo.docsHome)

export const codeReposOf = (yaml) => ofTheProduct(yaml).filter((repo) => ["code-writing", "read-only"].includes(repo.role))

/** Owner and name of a repo on GitHub; undefined for an address elsewhere. */
export function gitHubOf(url = "") {
  const [, owner, name] = url.match(/^(?:https?:\/\/(?:[^/@]+@)?|ssh:\/\/git@|git@)github\.com[/:]([^/]+)\/([^/]+?)(?:\.git)?\/?$/) ?? []
  return owner && { owner, name }
}

/** The repos that get the offer of the test run in GitHub. */
export const offeredRepos = (yaml) =>
  ofTheProduct(yaml).filter((repo) => repo.role === "code-writing" && gitHubOf(repo.url)).map(({ name, url }) => ({ name, url }))

/** Every repo with its folder on this computer. */
export function repoList(workspace, yaml) {
  const docsHome = docsHomeOf(yaml)?.name
  const globalConstitution = globalConstitutionOf(yaml)
  return reposOf(yaml).map((repo) => {
    const folder = folderOf(workspace, repo)
    return {
      name: repo.name,
      role: repo.role,
      docsHome: repo.name === docsHome,
      globalConstitution: repo.name === globalConstitution,
      outside: isOutside(workspace, folder),
      folder,
    }
  })
}

// --- command line

function main([command, workspace]) {
  if (command !== "list" || !workspace) throw new Error("Usage: node repos.mjs list <workspace>")
  const path = join(workspace, "pipeline.yaml")
  if (!existsSync(path)) throw new Error("pipeline.yaml is not there; run /setup first.")
  return JSON.stringify(repoList(workspace, readFileSync(path, "utf8")), null, 2)
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(main(process.argv.slice(2)))
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
