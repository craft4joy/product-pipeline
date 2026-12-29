// Finds out which entries of the constitution are new or changed and have to be compared with what the product already has,
// and opens the feature that collects what does not fit. The usage below names the commands.
// `due` prints `due: <level> <part>: <name>`, `overruled: global <part>: <name>, by the product's <name>` and
// `out of date: <repo>: <path>`, for a file made from an older design system. It saves only what needs no look: the
// product's entries at the first run, renamed ones, and marked ones that are merged now.
// The lines `due:` and `overruled:` end with ` [<mark>]`; a mark holds the level, the entry and the checksum of its text.
// `save` takes { checked: ["<mark>", …], findings: [{ level, part, entry, kind, place, text }], import? }. An entry whose mark
// is missing, or whose text is another one by now, stays due.
// `mark` runs before the merge of a branch whose entries are only moved. `gone` prints nothing where it is not certain.
import { existsSync, readFileSync } from "node:fs"
import { addFindings, type Finding, isKnownOutOfDate, KINDS, split } from "./alignment.ts"
import { goneLines } from "./check-gone.ts"
import { outOfDate, type Pattern, search } from "./check-search.ts"
import { changeState, type Entry, levelKeyOf, mark, markedEntries, markOf, mergedLevels, openFeatures, readState, settledState, shownText, since, snapshot, type State, type Verdict, verdictsOf } from "./check-state.ts"
import { DESIGN_FOLDER, type Files, PARTS } from "./constitution-files.ts"
import { designChecksum } from "./levels.ts"

const USAGE = `Usage: node scripts/constitution-check.ts <command> <workspace> …
  due <workspace>
  search <workspace> (--text "<text>" | --regex "<regex>")... [--in <repo> <commit range>]
  save <workspace> <result.json>
  notice <workspace>
  mark <workspace> product|global <repo folder> <branch>
  snapshot <workspace> <feature folder>
  since <workspace> <feature folder>
  split <workspace> <feature folder> "<entry name>"...
  gone <workspace> <worktree>`

const named = ({ level, part, name }: Entry): string => `${level} ${part}: ${name}`

function due(workspace: string): string[] {
  const levels = mergedLevels(workspace)
  const features = openFeatures(workspace)
  const state = readState(workspace)
  const lines = verdictsOf(levels, state, features).flatMap((verdict) => {
    const { entry, say, by } = verdict
    if (say === "nothing") return []
    const line = say === "due" ? `due: ${named(entry)}`
      : say === "overruled" ? `overruled: ${named(entry)}, by the product's ${by!.name}`
      : `due: ${entry.level} design system: import ${importIn(levels[entry.level]!)}`
    return [`${line} [${markOf(verdict)}]`]
  })
  let compared: string | undefined
  // without the global constitution it is not known which design system counts
  if (levels.globalProblem === undefined) {
    const designSystem = designChecksum(levels)
    if (designSystem !== state.designSystem) {
      const { files, isComplete } = outOfDate(workspace, designSystem)
      lines.push(...files.map(({ repo, path }) => `out of date: ${repo}: ${path}`))
      if (files.length === 0 && isComplete) compared = designSystem
    }
  }
  changeState(workspace, (now) => withDesign(settledState(levels, now, features), state, compared))
  return lines
}

/** `compared`: the design system the product's files were compared with. What another session noted since `read` stays. */
const withDesign = (now: State, read: State, compared?: string): State =>
  compared !== undefined && now.designSystem === read.designSystem ? { ...now, designSystem: compared } : now

function importIn(files: Files): string {
  try {
    const { name, version } = JSON.parse(files.get(`${DESIGN_FOLDER}import.json`)!.toString())
    return [name, version].filter((word) => ["string", "number"].includes(typeof word)).join(" ")
  } catch {
    return "(its import.json can't be read)"
  }
}

type Result = { checked: string[]; findings: Finding[]; import?: string }

function readResult(file: string): Result {
  const wrong = (what: string) => new Error(`${file}: ${what}`)
  let result: Result
  try {
    result = JSON.parse(readFileSync(file, "utf8"))
  } catch (error) {
    throw wrong((error as Error).message)
  }
  const { checked, findings } = result ?? {}
  if (!Array.isArray(checked) || !Array.isArray(findings)) throw wrong("checked and findings must be lists")
  const isLevel = (level: unknown) => level === "product" || level === "global"
  const isText = (text: unknown) => text === undefined || typeof text === "string"
  for (const mark of checked) if (typeof mark !== "string") throw wrong(`not a mark: ${JSON.stringify(mark)}`)
  for (const item of findings)
    if (!isLevel(item?.level) || !Object.hasOwn(PARTS, item.part) || typeof item.entry !== "string" || !item.entry.trim() || !KINDS.includes(item.kind) || !isText(item.place) || !isText(item.text)) throw wrong(`not a finding: ${JSON.stringify(item)}`)
  if (!isText(result.import)) throw wrong("import must be a text")
  return result
}

/** The feature folder comes first and the state last, so that a check that is cut off stays due. */
function save(workspace: string, file: string): string[] {
  const result = readResult(file)
  const levels = mergedLevels(workspace)
  const features = openFeatures(workspace)
  const state = readState(workspace)
  const marked = markedEntries(result.checked, levels)
  const isChecked = (verdict: Verdict) => result.checked.includes(markOf(verdict))
  const verdicts = verdictsOf(levels, state, features)
  // also with another text by now: what was found is newer than what stands there
  const renewed = verdicts.filter(({ entry, say }) => say !== "nothing" && marked.has(levelKeyOf(entry))).map(({ entry }) => ({ ...entry, entry: entry.name }))

  const findings = result.findings.map((finding): Finding => {
    const over = finding.kind === "overruled" && verdicts.find(({ entry, by }) => by && entry.level === finding.level && entry.part === finding.part && entry.name === finding.entry)
    if (!over) return finding
    return { ...finding, below: [`the global ${over.entry.name}: ${shownText(levels.global!, over.entry)}`, `the product's ${over.by!.name}: ${shownText(levels.product, over.by!)}`] }
  })
  const alignment = addFindings(workspace, findings, renewed, result.import)

  const designSystem = levels.globalProblem === undefined ? designChecksum(levels) : state.designSystem
  let compared: string | undefined
  if (designSystem !== state.designSystem) {
    const { files, isComplete } = outOfDate(workspace, designSystem!)
    // a file the check did not name comes again with the next `due`
    if (isComplete && files.every(isKnownOutOfDate(workspace))) compared = designSystem
  }
  const notice = alignment && findings.length > 0 && `The check of the constitution found something in the product that does not fit yet: ${alignment.id}, "Constitution alignment: ${alignment.title}". It stands in the list of open features, to start whenever you want.`
  changeState(workspace, (now) => ({ ...withDesign(settledState(levels, now, features, isChecked), state, compared), ...(notice && { notice }) }))
  return alignment ? [`${alignment.isNew ? "opened" : "changed"}: ${alignment.id}`] : []
}

function notice(workspace: string): string[] {
  const { notice } = readState(workspace)
  if (notice === undefined) return []
  changeState(workspace, ({ notice: now, ...state }) => ({ ...state, ...(now !== notice && { notice: now }) }))
  return [notice]
}

// The command line

type Search = { patterns: Pattern[]; within?: { repo: string; range: string } }

/** Undefined when they don't fit. */
function searchOf(args: string[]): Search | undefined {
  const found: Search = { patterns: [] }
  for (let at = 0; at < args.length; at += 2) {
    const [flag, value, range] = args.slice(at, at + 3)
    if (!value) return undefined
    if (flag === "--text") found.patterns.push({ text: value })
    else if (flag === "--regex") found.patterns.push({ regex: value })
    else if (flag === "--in" && range && !found.within) {
      found.within = { repo: value, range }
      at++
    } else return undefined
  }
  return found.patterns.length > 0 ? found : undefined
}

/** What the command prints; undefined for a wrong call. */
function run([command, workspace, ...args]: string[]): string[] | undefined {
  if (!workspace || !existsSync(workspace)) return undefined
  const [path, ...rest] = args
  const isPath = path !== undefined && existsSync(path)
  if (command === "due" && args.length === 0) return due(workspace)
  if (command === "notice" && args.length === 0) return notice(workspace)
  if (command === "search") {
    const wanted = searchOf(args)
    return wanted && search(workspace, wanted.patterns, wanted.within)
  }
  if (command === "mark" && args.length === 3 && (path === "product" || path === "global") && existsSync(rest[0])) {
    mark(workspace, path, rest[0], rest[1])
    return []
  }
  if (command === "split" && isPath && rest.length > 0) return [split(workspace, path, rest)]
  if (!isPath || rest.length > 0) return undefined
  if (command === "save") return save(workspace, path)
  if (command === "since") return since(workspace, path).map((entry) => `since: ${named(entry)}`)
  if (command === "gone") return goneLines(workspace, path)
  if (command !== "snapshot") return undefined
  snapshot(workspace, path)
  return []
}

try {
  const lines = run(process.argv.slice(2))
  if (lines === undefined) {
    console.error(USAGE)
    process.exitCode = 2
  } else if (lines.length > 0) console.log(lines.join("\n"))
} catch (error) {
  console.error((error as Error).message)
  process.exitCode = 2
}
