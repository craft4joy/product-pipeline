// Lines of a docs tree that name a global entry that is renamed or gone. The docs tree check changes or removes these
// lines, so whatever is not certain is left out.
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { globalRepo } from "../skills/setup/scripts/newest-state.mjs"
import { addedOn, entriesIn, type Entry, isConnected, type Known, mergedLevels, nameIn, openFeatures, readState, settledState } from "./check-state.ts"
import { CONSTITUTION, linesOf, readFolder } from "./constitution-files.ts"
import { featureFiles } from "./constitution-items.ts"
import { baseRefOf, commitOf, git, isMerged } from "./own-branch.ts"

/** `now`: its new name; without one it is gone. */
type Lost = { name: string; now?: string }

export function goneLines(workspace: string, worktree: string): string[] {
  const levels = mergedLevels(workspace)
  if (levels.globalProblem !== undefined) return []
  const features = openFeatures(workspace)
  const { global: known = {} } = settledState(levels, readState(workspace), features)
  const global = levels.global ? entriesIn(levels.global, "global") : []
  const others = [
    // the worktree can be older than what is merged
    ...entriesIn(levels.product, "product"),
    ...entriesIn(readFolder(join(worktree, CONSTITUTION)), "product"),
    ...features.flatMap((feature) => (["product", "global"] as const).flatMap((level) => entriesIn(featureFiles(feature, level), level))),
    ...(levels.global ? waitingIn(workspace) : []),
  ]
  const live = [...new Set([...global, ...others].map(({ name }) => name))]
  const lost = lostEntries(known, global, isConnected(levels)).filter(({ name }) => !live.includes(name))
  return linesIn(worktree).flatMap(({ file, number, text }) => lost.filter(({ name }) => isNamed(text, name, live)).map(({ name, now }) =>
    `${now === undefined ? `gone: ${name}` : `renamed: ${name}, now ${now}`}: ${file}:${number}: ${text}`))
}

/** What the pipeline's branches in the global constitution's repo add to it before their merge. */
function waitingIn(workspace: string): Entry[] {
  const { folder } = globalRepo(workspace, readFileSync(join(workspace, "pipeline.yaml"), "utf8"))!
  const base = baseRefOf(folder!)
  const branches = git(folder!, ["for-each-ref", "--format=%(refname)", "refs/heads/constitution/", "refs/remotes/origin/constitution/"]).split("\n").filter(Boolean)
  return branches.map((branch) => commitOf(folder!, branch)!).filter((tip) => !isMerged(folder!, base, tip)).flatMap((tip) => addedOn(folder!, tip, "global"))
}

function lostEntries(known: { [key: string]: Known }, global: Entry[], isConnected: boolean): Lost[] {
  const isThere = (name: string) => global.some((entry) => entry.name === name)
  const all = Object.entries(known).map(([key, entry]) => ({ ...entry, key, old: nameIn(key) })).filter(({ old }) => !isThere(old))
  const lost = all.flatMap((entry): (Lost & { isDoubtful?: true })[] => {
    const now = newName(entry, all, isThere)
    if (now) return [{ name: entry.old, now }]
    if (!isConnected) return [{ name: entry.old }]
    const same = global.filter(({ checksum, text }) => text !== "" && checksum === entry.checksum)
    // many tokens have the same value, so there it says nothing
    if (same.length === 1 && same[0].part !== "design-system") return [{ name: entry.old, now: same[0].name }]
    return [{ name: entry.old, ...((same.length > 0 || entry.waits) && { isDoubtful: true }) }]
  })
  // the line names no part: a name that stood in two of them has to say the same for both
  return lost.filter((entry, index) => lost.findIndex(({ name }) => name === entry.name) === index
    && lost.every((other) => other.name !== entry.name || (!other.isDoubtful && other.now === entry.now)))
}

/** The name it has now, also after several renames; undefined when the last one is gone too. */
function newName(entry: Known & { old: string }, all: (Known & { old: string })[], isThere: (name: string) => boolean): string | undefined {
  const passed = [entry.old]
  for (let { name } = entry; !passed.includes(name); ) {
    if (isThere(name)) return name
    passed.push(name)
    name = all.find(({ old }) => old === name)?.name ?? name
  }
  return undefined
}

function linesIn(worktree: string): { file: string; number: number; text: string }[] {
  const behaviour = "docs/behaviour"
  const docs = existsSync(join(worktree, behaviour)) ? readdirSync(join(worktree, behaviour)).filter((name) => name.endsWith(".md")).sort() : []
  const read = (file: string, isWanted: RegExp) => (existsSync(join(worktree, file)) ? linesOf(readFileSync(join(worktree, file), "utf8")) : [])
    .map(({ text, inCode }, index) => ({ file, number: index + 1, text: text.trimEnd(), inCode })).filter(({ text, inCode }) => !inCode && isWanted.test(text))
  return [...docs.flatMap((name) => read(`${behaviour}/${name}`, /^(?:Follows|Exception): /)), ...read(`${CONSTITUTION}/EXCEPTIONS.md`, /^### +\S/)]
}

/** Whether the line names the entry. A name can hold a comma or a colon, and stand within the name of another entry. */
function isNamed(line: string, name: string, live: string[]): boolean {
  if (line.startsWith("###")) return line.replace(/^### +/, "") === name
  if (line.startsWith("Exception: ")) {
    const isStart = (name: string) => `${line.slice("Exception: ".length)}: `.startsWith(`${name}: `)
    return isStart(name) && !live.some((other) => other.startsWith(`${name}: `) && isStart(other))
  }
  if (name.includes(", ") && name.split(", ").every((part) => live.includes(part))) return false
  const longer = live.filter((other) => `, ${other}, `.includes(`, ${name}, `))
  const names = longer.reduce((text, other) => text.replaceAll(`, ${other}, `, ", "), `, ${line.slice("Follows: ".length)}, `)
  return names.includes(`, ${name}, `)
}
