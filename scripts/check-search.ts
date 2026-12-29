// Searches the code of all code repos of the workspace, in their last merged state.
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { reasonOf } from "../skills/setup/scripts/newest-state.mjs"
import { codeReposOf, folderOf } from "../skills/setup/scripts/repos.mjs"
import { baseRefOf, commitOf } from "./own-branch.ts"

/** A text as it stands, or a regular expression. */
export type Pattern = { text: string } | { regex: string }
type Place = { path: string; line: number; text: string }

const MOST_PLACES = 50
const LONGEST_LINE = 200
/** How much of a long line stands before the place. */
const LEAD = 60
/** Where the entries themselves and what follows them stand. */
const LEFT_OUT = ["docs/constitution", "docs/behaviour"]

const reposIn = (workspace: string): { name: string; folder: string }[] =>
  codeReposOf(readFileSync(join(workspace, "pipeline.yaml"), "utf8")).map((repo) => ({ name: repo.name, folder: folderOf(workspace, repo) }))

function grep(folder: string, commit: string, options: string[]): Place[] {
  const args = ["-C", folder, "grep", "-I", "-n", "-z", "--full-name", "--no-color", "--no-column", "--no-heading", "--no-break", ...options, commit, "--", ":(top)", ...LEFT_OUT.map((path) => `:(top,exclude)${path}`)]
  let found: string
  try {
    found = execFileSync("git", args, { encoding: "utf8", stdio: "pipe", maxBuffer: 1024 * 1024 * 1024 })
  } catch (error) {
    // nothing found
    if ((error as { status?: number }).status === 1) return []
    throw error
  }
  return found.split("\n").filter(Boolean).map((line) => {
    const [path, number, ...text] = line.split("\0")
    return { path: path.slice(commit.length + 1), line: Number(number), text: text.join("\0").replace(/\r$/, "") }
  })
}

function placesOf(folder: string, commit: string, pattern: Pattern): Place[] {
  if ("text" in pattern) return grep(folder, commit, ["-F", "-e", pattern.text])
  try {
    return grep(folder, commit, ["-P", "-e", pattern.regex])
  } catch {
    // some builds of git have no Perl expressions; the others don't know \d, and would look for a "d"
    return grep(folder, commit, ["-E", "-e", pattern.regex.replaceAll("\\d", "[0-9]")])
  }
}

/** A line of usual length is one place. In a longer one, such as in a minified file, each hit is one, with what stands around it. */
function shown({ text }: Place, pattern: Pattern): string[] {
  const line = text.trim()
  if (line.length <= LONGEST_LINE) return [line]
  const starts = hitsIn(line, pattern)
  return (starts.length > 0 ? starts : [0]).map((at) => {
    const start = Math.max(0, Math.min(at - LEAD, line.length - LONGEST_LINE))
    return line.slice(start, start + LONGEST_LINE)
  })
}

function hitsIn(line: string, pattern: Pattern): number[] {
  if ("text" in pattern) {
    const starts: number[] = []
    for (let at = line.indexOf(pattern.text); at >= 0; at = line.indexOf(pattern.text, at + pattern.text.length)) starts.push(at)
    return starts
  }
  try {
    return [...line.matchAll(new RegExp(pattern.regex, "g"))].filter(([hit]) => hit !== "").map((hit) => hit.index)
  } catch {
    // git knows expressions that JavaScript doesn't: the line is one place then
    return []
  }
}

/** The end of a commit range, and the files it changed. */
function changedIn(folder: string, range: string): { commit: string; paths: Set<string> } {
  const end = range.match(/^[^-].*?\.{2,3}(.*)$/)?.[1]
  const commit = end === undefined ? undefined : commitOf(folder, end || "HEAD")
  if (!commit) throw new Error(`${range} is no commit range of ${folder}`)
  const paths = execFileSync("git", ["-C", folder, "diff", "--name-only", "--no-renames", "-z", range, "--"], { encoding: "utf8", stdio: "pipe", maxBuffer: 1024 * 1024 * 1024 })
  return { commit, paths: new Set(paths.split("\0").filter(Boolean)) }
}

/** One line for each place, up to 50 for each pattern. `within`: only the files that a commit range of one repo changed. */
export function search(workspace: string, patterns: Pattern[], within?: { repo: string; range: string }): string[] {
  const repos = reposIn(workspace).filter(({ name }) => !within || name === within.repo)
  if (within && repos.length === 0) throw new Error(`${within.repo} is no code repo in pipeline.yaml`)
  const problems: string[] = []
  const searched = repos.flatMap(({ name, folder }) => {
    try {
      return [{ name, folder, ...(within ? changedIn(folder, within.range) : { commit: baseRefOf(folder), paths: undefined }) }]
    } catch (error) {
      if (within) throw error
      problems.push(`${name}: not searched: ${(error as Error).message}`)
      return []
    }
  })
  const lines = patterns.flatMap((pattern) => {
    const found = searched.flatMap(({ name, folder, commit, paths }) => patternPlaces(folder, commit, pattern)
      .filter(({ path }) => !paths || paths.has(path))
      .flatMap((place) => shown(place, pattern).map((text) => `${name}: ${place.path}:${place.line}: ${text}`)))
    const more = found.length - MOST_PLACES
    return more > 0 ? [...found.slice(0, MOST_PLACES), `… and ${more} more`] : found
  })
  return [...problems, ...lines]
}

/** An expression that git does not understand ends the search with git's reason. */
function patternPlaces(folder: string, commit: string, pattern: Pattern): Place[] {
  try {
    return placesOf(folder, commit, pattern)
  } catch (error) {
    throw new Error(`${folder}: ${reasonOf(error as Error)}`)
  }
}

const MARKER = "product-pipeline design system: "

/** Files that were made from another state of the design system. `isComplete`: every code repo could be read. */
export function outOfDate(workspace: string, designSystem: string): { files: { repo: string; path: string }[]; isComplete: boolean } {
  let isComplete = true
  const files = reposIn(workspace).flatMap(({ name, folder }) => {
    try {
      const marked = grep(folder, baseRefOf(folder), ["-F", "-e", MARKER]).filter(({ line }) => line <= 5)
      const isOld = ({ text }: Place) => (text.match(/product-pipeline design system: (\w+)/)?.[1] ?? designSystem) !== designSystem
      return [...new Set(marked.filter(isOld).map(({ path }) => path))].map((path) => ({ repo: name, path }))
    } catch {
      isComplete = false
      return []
    }
  })
  return { files, isComplete }
}
