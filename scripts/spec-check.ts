// The checks of finished code against its tests: what to check, the runs with their verdicts, the PM's decisions (references/spec-check.md).
//
// <where> is a feature folder, or the workspace for released behaviours. The tests are its tests.md, or those next to the
// docs tree; the runs and decisions lie in <where>/checks/.
//
// Usage: node spec-check.ts code <repo folder> [<branch or commit>]       a copy of the newest state in the temp folder; without a branch the base branch
//        node spec-check.ts todo <where> <docs tree> [<which>]            the tests to check now
//        node spec-check.ts save <where> <docs tree> <draft>… --state "<repo>, <branch>, <commit>" [<which>]   checks the drafts and writes the next run
//        node spec-check.ts open <where> <docs tree> [--look]             the counts, the numbered gaps and questions, the tests by hand; --look: only to read, `decide` keeps the numbers from before
//        node spec-check.ts hand-over <feature folder> <workspace> <docs tree>   at the release: the last verdicts and decisions of the lasting tests go to the workspace
//        node spec-check.ts decide <where> <docs tree> [--own] 1=spec 2=build 3=overruled …   by the numbers of the last `open`; --own: a gap of an own build stays open until its fix has passed
// <which>: --all, --only "<capabilities, behaviour IDs or test IDs with commas>", --touched <file with the changed paths, one per line>
//
// Exits 1 on a problem, 2 on a wrong call.
import { execFileSync } from "node:child_process"
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { parseArgs } from "node:util"
import { baseOf, reasonOf } from "../skills/setup/scripts/newest-state.mjs"
import { isLasting } from "./merge-tests.ts"
import { behaviourOf, fingerprint, parseList, renderSection, type Section, sectionsOf, type Test, type TestList, testsDir, testsOf } from "./test-list.ts"

class WrongCall extends Error {}
class Problems extends Error {}

const GAPS = ["deviation", "partly", "not built"]
const BY_HAND = "can't be told from the code"
const UNCLEAR = "spec unclear"
const VERDICTS = ["as expected", ...GAPS, UNCLEAR, BY_HAND]
/** A line that belongs to no test: the code does something the spec does not say. */
const MORE = "more than the spec"
const PARTS = ["Says", "Does", "Means", "Suggestion"] as const
type Parts = Record<(typeof PARTS)[number], string>
type Verdict = { id: string; mark?: string; verdict: string; place: string; parts: Partial<Parts> }
type Decision = { id: string; mark: string; choice: string; run: number }
export type Point = { id: string; kind: "gap" | "question"; verdict: string; place: string; parts: Partial<Parts> }

// --- the tests

function listOf(where: string, treeDir: string): TestList {
  const file = join(where, "tests.md")
  if (existsSync(file)) return parseList(readFileSync(file, "utf8"))
  const dir = testsDir(treeDir)
  const files = existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith(".md")).sort() : []
  if (files.length === 0) throw new Problems(`no tests: neither ${file} nor a file in ${dir}`)
  const lists = files.map((name) => parseList(readFileSync(join(dir, name), "utf8")))
  return { ...lists[0], capabilities: lists.flatMap((list) => list.capabilities) }
}

/** The groups a check goes by: the capabilities, and the tests that belong to none. */
function groupsOf(list: TestList): { name: string; sections: Section[] }[] {
  const alone = (id: string, name: string, tests: Test[]) => ({ name, sections: tests.length ? [{ id, name: "", says: [], tests, used: [] }] : [] })
  return [...list.capabilities, alone("", "Acceptance criteria", list.alone), alone("", "Left out", list.leftOut)].filter(({ sections }) => sections.length)
}

// --- runs and decisions

const LINE = /^- ([A-Z]+-\d+-[CO]?\d+|more than the spec)(?: @([0-9a-f]{8}))? — (.+)$/

/** The verdicts of a run or a draft, and the lines that are none. */
function verdictsIn(text: string): { verdicts: Verdict[]; unread: string[] } {
  const verdicts: Verdict[] = []
  const unread: string[] = []
  for (const line of text.split(/\r?\n/).map((line) => line.trimEnd()).filter(Boolean)) {
    const [, id, mark, rest] = line.match(LINE) ?? []
    const [, part, words] = line.match(/^\s+(Says|Does|Means|Suggestion): (.+)$/) ?? []
    if (id === MORE) verdicts.push({ id: "", mark, verdict: MORE, place: rest, parts: {} })
    else if (id) {
      const at = rest.indexOf(" — ")
      verdicts.push({ id, mark, verdict: at < 0 ? rest : rest.slice(0, at), place: at < 0 ? "" : rest.slice(at + 3), parts: {} })
    } else if (part && verdicts.length) verdicts.at(-1)!.parts[part as "Says"] = words
    else if (!/^(# |Date: |Checked: )/.test(line)) unread.push(line)
  }
  return { verdicts, unread }
}

const checksDir = (where: string) => join(where, "checks")
const numberOf = (name: string) => Number(name.match(/^run-(\d+)\.md$/)?.[1])

function runsOf(where: string): { number: number; verdicts: Verdict[] }[] {
  const dir = checksDir(where)
  const numbers = existsSync(dir) ? readdirSync(dir).map(numberOf).filter(Boolean).sort((a, b) => a - b) : []
  return numbers.map((number) => ({ number, verdicts: verdictsIn(readFileSync(join(dir, `run-${number}.md`), "utf8")).verdicts }))
}

const decisionsFile = (where: string) => join(checksDir(where), "decisions.md")
function decisionsOf(where: string): Decision[] {
  const text = existsSync(decisionsFile(where)) ? readFileSync(decisionsFile(where), "utf8") : ""
  return [...text.matchAll(/^- \S+ after run (\d+): (\S+) @([0-9a-f]{8}) — (.+)$/gm)].map(([, run, id, mark, choice]) => ({ run: Number(run), id, mark, choice }))
}

/** A point beyond the spec has no test: it goes by what the product does. */
const markOfMore = ({ parts }: Verdict) => fingerprint({ id: "", marks: [], does: parts.Does ?? "", expected: "" })

/** By behaviour and text, not by number: a test can get another number when two features are merged. */
const isOf = (one: { id: string; mark?: string }, id: string, mark: string) => one.mark === mark && behaviourOf(one.id) === behaviourOf(id)

type State = "unchecked" | "skipped" | "as expected" | "by hand" | "with the devs" | "settled" | "open"
type Standing = { test?: Test; state: State; overruled: boolean; last?: Verdict }

/** Where each test stands: its last verdict for the text it has now, then the last decision after it. An overruled test stays so while its text stays. */
function standings(where: string, list: TestList, upTo = Infinity): Standing[] {
  const runs = runsOf(where).filter(({ number }) => number <= upTo)
  const decisions = decisionsOf(where).filter(({ run }) => run <= upTo)
  const of = (id: string, mark: string, fresh: State): Pick<Standing, "state" | "overruled"> => {
    const mine = decisions.filter((decision) => isOf(decision, id, mark))
    if (mine.some(({ choice }) => choice === "overruled")) return { state: "as expected", overruled: true }
    const lastRun = runs.findLast(({ verdicts }) => verdicts.some((one) => isOf(one, id, mark)))?.number ?? 0
    const last = mine.at(-1)
    // "The build is right" holds while the text stays; "the spec is right" only until the fix was checked
    const decided: State = last?.choice === "build" ? "settled" : last?.choice === "spec" && last.run >= lastRun ? "with the devs" : "open"
    const state = fresh === "open" ? decided : fresh
    return { state, overruled: false }
  }
  const tests = testsOf(list).map((test): Standing => {
    const mark = fingerprint(test)
    const last = runs.flatMap(({ verdicts }) => verdicts).findLast((one) => isOf(one, test.id, mark))
    const fresh: State = !last ? (test.marks.includes("skipped") ? "skipped" : "unchecked") : last.verdict === "as expected" ? "as expected" : last.verdict === BY_HAND ? "by hand" : "open"
    return { test, last, ...of(test.id, mark, test.marks.includes("skipped") ? "skipped" : fresh) }
  })
  const more = new Map(runs.flatMap(({ verdicts }) => verdicts.filter(({ verdict }) => verdict === MORE).map((one) => [markOfMore(one), one] as const)))
  // A run that names it again does not open what the PM has settled
  const beyond = [...more].map(([mark, last]): Standing => {
    const decided = decisions.findLast((one) => one.id === "-" && one.mark === mark)
    const choice = decided?.choice
    // What has to go gets a test of its own as something left out; the next run takes it over
    const isWaiting = choice?.startsWith("spec") && !runs.some(({ number }) => number > decided!.run)
    return { last, state: !choice ? "open" : !isWaiting ? "settled" : choice === "spec" ? "with the devs" : "open", overruled: choice === "overruled" }
  })
  return [...tests, ...beyond]
}

const pointOf = ({ test, last }: Standing): Point => ({ id: test?.id ?? "", kind: GAPS.includes(last!.verdict) ? "gap" : "question", verdict: last!.verdict, place: last!.place, parts: last!.parts })

/** Everything that waits for the PM: the gaps, then the questions. */
export function openPoints(where: string, treeDir: string): Point[] {
  const points = standings(where, listOf(where, treeDir)).filter(({ state }) => state === "open").map(pointOf)
  return [...points.filter(({ kind }) => kind === "gap"), ...points.filter(({ kind }) => kind === "question")]
}

/** How each test was settled, for the comparison with the functional tests. */
export function settledTests(where: string, list: TestList): Map<string, "verdict" | "by hand" | "overruled"> {
  return new Map(standings(where, list).flatMap(({ test, last, overruled }) => (test && (last || overruled) ? [[test.id, overruled ? "overruled" : last!.verdict === BY_HAND ? "by hand" : "verdict"] as const] : [])))
}

// --- what to check

type Which = { all?: boolean; only?: string; touched?: string }

function chosen(where: string, list: TestList, { all, only, touched }: Which): Test[] {
  const groups = groupsOf(list)
  const wanted = only?.split(",").map((name) => name.trim()).filter(Boolean)
  const isNamed = (wish: string, group: string, id = "") => wish.toLowerCase() === group.toLowerCase() || wish === id
  for (const wish of wanted ?? [])
    if (!groups.some(({ name, sections }) => isNamed(wish, name) || sections.some(({ id, tests }) => (id && isNamed(wish, name, id)) || tests.some((test) => test.id === wish)))) throw new Problems(`${wish}: there is no such part; there are ${groups.map(({ name }) => name).join(", ")}`)
  const inPart = new Set(groups.flatMap(({ name, sections }) => sections.flatMap(({ id, tests }) => tests.filter((test) => !wanted || wanted.some((wish) => isNamed(wish, name, id) || wish === test.id)).map((test) => test.id))))
  const paths = touched ? readFileSync(touched, "utf8").split(/\r?\n/).filter(Boolean) : undefined

  const isTouched = (place = "") => place.split(/[\s,;]+|:/).some((word) => paths!.some((path) => word === path || word.endsWith(`/${path}`)))
  return standings(where, list).flatMap(({ test, state, overruled, last }) => {
    if (!test || !inPart.has(test.id) || overruled || state === "skipped") return []
    const hadGap = GAPS.includes(last?.verdict ?? "")
    const isDue = all || (paths ? hadGap || isTouched(last?.place) : !["as expected", "settled"].includes(state))
    return isDue ? [test] : []
  })
}

function todo(where: string, treeDir: string, which: Which): string {
  const list = listOf(where, treeDir)
  const ids = new Set(chosen(where, list, which).map(({ id }) => id))
  if (ids.size === 0) return "Nothing to check."
  const parts = groupsOf(list).flatMap(({ name, sections }) => {
    const texts = sections.map((section) => ({ ...section, used: [], tests: section.tests.filter(({ id }) => ids.has(id)) })).filter(({ tests }) => tests.length).map((section) => renderSection(section).replace(/^### {2}\n\n/, ""))
    return texts.length ? [`## ${name}`, ...texts] : []
  })
  const asked = standings(where, list).filter(({ test, state }) => !test && state === "open").map(({ last }) => `- ${last!.parts.Does}`)
  if (asked.length) parts.push(`Asked already:\n${asked.join("\n")}`)
  return parts.join("\n\n")
}

const today = () => new Date().toLocaleDateString("sv")

function save(where: string, treeDir: string, drafts: string[], state: string, which: Which): string {
  const list = listOf(where, treeDir)
  const tests = new Map(testsOf(list).map((test) => [test.id, test]))
  const read = drafts.map((draft) => verdictsIn(readFileSync(draft, "utf8")))
  const verdicts = read.flatMap((one) => one.verdicts)
  const problems = read.flatMap(({ unread }) => unread.map((line) => `not understood: ${line}`))
  const seen = new Set<string>()
  for (const { id, verdict, place, parts } of verdicts) {
    const name = id || MORE
    if (id && seen.has(id)) problems.push(`${id}: stands twice`)
    seen.add(id)
    if (id && !tests.has(id)) problems.push(`${id}: there is no such test`)
    if (id && !VERDICTS.includes(verdict)) problems.push(`${id}: "${verdict}" is no verdict; there are ${VERDICTS.join(", ")}`)
    if (!place && verdict !== BY_HAND) problems.push(`${name}: names no place in the code, or where it was searched; without one it is "${BY_HAND}"`)
    if (verdict !== "as expected" && verdict !== BY_HAND) for (const part of PARTS) if (!parts[part]) problems.push(`${name}: the line "${part}:" is missing`)
    if (tests.get(id)?.marks.includes("unclear") && ![UNCLEAR, BY_HAND].includes(verdict)) problems.push(`${id}: has no expected result; its verdict is "${UNCLEAR}", with what the code does`)
  }
  for (const { id } of chosen(where, list, which)) if (!seen.has(id)) problems.push(`${id}: has no verdict`)
  if (problems.length) throw new Problems(problems.join("\n"))

  const number = writeRun(where, state, verdicts.map((one) => ({ ...one, mark: one.id ? fingerprint(tests.get(one.id)!) : markOfMore(one) })))
  return `Saved: run ${number}, ${verdicts.length} verdicts.`
}

function writeRun(where: string, state: string, verdicts: Verdict[]): number {
  const number = (runsOf(where).at(-1)?.number ?? 0) + 1
  const lines = verdicts.map((one) => {
    const { mark } = one
    const head = one.id ? `- ${one.id} @${mark} — ${one.verdict}${one.place ? ` — ${one.place}` : ""}` : `- ${MORE} @${mark} — ${one.place}`
    return [head, ...PARTS.flatMap((part) => (one.parts[part] ? [`  ${part}: ${one.parts[part]}`] : []))].join("\n")
  })
  mkdirSync(checksDir(where), { recursive: true })
  writeFileSync(join(checksDir(where), `run-${number}.md`), `# Check ${number}\n\nDate: ${today()}\nChecked: ${state}\n\n${lines.join("\n")}\n`)
  return number
}

function addDecisions(where: string, lines: string[]): void {
  if (!existsSync(decisionsFile(where))) writeFileSync(decisionsFile(where), "# What the PM decided about the checks\n\n")
  appendFileSync(decisionsFile(where), `${lines.join("\n")}\n`)
}

// --- what the PM sees and decides

/** The numbers the PM saw last, so that an answer in a later turn still fits. */
const numbersFile = (where: string) => join(checksDir(where), "numbers.json")
type Numbered = { id: string; mark: string }

function open(where: string, treeDir: string, isLook = false): string {
  const list = listOf(where, treeDir)
  const tests = new Map(testsOf(list).map((test) => [test.id, test]))
  const names = new Map(sectionsOf(list).map(({ id, name }) => [id, `${id} ${name}`]))
  const nameOf = (id: string) => names.get(behaviourOf(id)) ?? id
  const textOf = ({ id, does, expected }: Test) => `${nameOf(id)}: ${does} → ${expected}`
  const all = standings(where, list)
  const having = (state: State) => all.filter((one) => one.state === state)
  const points = openPoints(where, treeDir)

  const lines = [
    `as expected: ${having("as expected").length}`,
    `points open: ${points.length}`,
    `with the devs: ${having("with the devs").length}`,
    `not checked: ${having("unchecked").length}`,
    `skipped: ${having("skipped").length}`,
  ]
  points.forEach(({ id, kind, verdict, place, parts }, index) => {
    const test = tests.get(id)
    lines.push("", `${index + 1}. ${kind}, ${verdict}${test ? ` — ${nameOf(id)}` : ""}`)
    if (test) lines.push(`   Test: ${test.does} → ${test.expected}`)
    lines.push(...PARTS.flatMap((part) => (parts[part] ? [`   ${part}: ${parts[part]}`] : [])), `   Place: ${place}`)
  })
  const titled = (title: string, some: string[]) => some.length && lines.push("", title, ...some.map((text) => `- ${text}`))
  const forDevs = ({ test, last }: Standing) =>
    [test ? textOf(test) : last!.parts.Does, ...(["Says", "Does"] as const).map((part) => `  ${part}: ${last!.parts[part]}`), `  Place: ${last!.place}`].join("\n")
  titled("With the devs:", having("with the devs").map(forDevs))
  const lastRun = runsOf(where).at(-1)?.number ?? 0
  const before = new Set(lastRun > 1 ? standings(where, list, lastRun - 1).filter(({ state }) => state === "open" || state === "with the devs").map(({ test }) => test?.id) : [])
  titled("Closed since the last run:", all.filter(({ test, state, overruled }) => test && state === "as expected" && !overruled && before.has(test.id)).map(({ test }) => textOf(test!)))
  titled("Test by hand:", having("by hand").map(({ test }) => textOf(test!)))

  if (!isLook && existsSync(checksDir(where))) {
    const numbered: Numbered[] = points.map((point) => ({ id: point.id || "-", mark: point.id ? fingerprint(tests.get(point.id)!) : markOfMore({ ...point }) }))
    writeFileSync(numbersFile(where), `${JSON.stringify(numbered)}\n`)
  }
  return lines.join("\n")
}

function decide(where: string, choices: string[], own: boolean): string {
  const numbered: Numbered[] = existsSync(numbersFile(where)) ? JSON.parse(readFileSync(numbersFile(where), "utf8")) : []
  const read = choices.map((text) => text.match(/^(\d+)=(spec|build|overruled)$/) ?? undefined)
  if (choices.length === 0 || read.includes(undefined)) throw new WrongCall("Name each decision as <number>=spec, build or overruled.")
  const run = runsOf(where).at(-1)?.number ?? 0
  const problems: string[] = []
  const lines = read.flatMap((match) => {
    const [, number, choice] = match!
    const point = numbered[Number(number) - 1]
    if (!point) problems.push(`${number}: there is no such point; there are ${numbered.map((_, index) => index + 1).join(", ") || "none"}`)
    return point ? [`- ${today()} after run ${run}: ${point.id} @${point.mark} — ${own && choice === "spec" ? "spec, the build fixes it" : choice}`] : []
  })
  if (lines.length) addDecisions(where, lines)
  if (problems.length) throw new Problems(problems.join("\n"))
  return `Saved: ${lines.length} decisions.`
}

/** What the feature's checks found out stays known for the released behaviours. */
function handOver(feature: string, workspace: string, treeDir: string): string {
  const runs = runsOf(feature)
  const isKnown = runs.length > 0 || decisionsOf(feature).length > 0
  if (!isKnown || !existsSync(join(feature, "tests.md"))) return "Nothing to hand over."
  const list = listOf(feature, treeDir)
  const there = new Map(standings(workspace, list).flatMap((one) => (one.test ? [[one.test.id, one] as const] : [])))
  const news = standings(feature, list).filter(({ test, state, overruled, last }) => {
    const old = test && there.get(test.id)
    return test && isLasting(test) && (last || overruled) && !(old?.state === state && old.overruled === overruled && old.last?.verdict === last?.verdict && old.last?.place === last?.place)
  })
  if (news.length === 0) return "Nothing to hand over."
  const checked = runs.length ? readFileSync(join(checksDir(feature), `run-${runs.at(-1)!.number}.md`), "utf8").match(/^Checked: (.+)$/m)?.[1] : undefined
  const verdicts = news.flatMap(({ test, last }) => (last ? [{ ...last, id: test!.id, mark: fingerprint(test!) }] : []))
  const number = writeRun(workspace, [list.feature, checked].filter(Boolean).join(", "), verdicts)
  const choices: Partial<Record<State, string>> = { "with the devs": "spec", settled: "build" }
  const decided = news.flatMap(({ test, state, overruled }) => {
    const choice = overruled ? "overruled" : choices[state]
    return choice ? [`- ${today()} after run ${number}: ${test!.id} @${fingerprint(test!)} — ${choice}`] : []
  })
  if (decided.length) addDecisions(workspace, decided)
  return `Handed over: ${news.length} tests.`
}

// --- the code to check

const git = (repo: string, ...args: string[]) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim()

function code(repo: string, wish?: string): string {
  const attempt = (...args: string[]) => {
    try {
      return git(repo, ...args)
    } catch {
      return undefined
    }
  }
  const hasRemote = git(repo, "remote").split("\n").includes("origin")
  if (hasRemote) git(repo, "fetch", "-q", "origin")
  const base = wish ? undefined : baseOf(repo)
  const branch = wish ?? base!.branch
  const commit = [`origin/${branch}`, branch].map((ref) => attempt("rev-parse", "-q", "--verify", `${ref}^{commit}`)).find(Boolean)
  if (!commit) {
    const branches = git(repo, "for-each-ref", "--format=%(refname:lstrip=2)", "refs/heads", "refs/remotes").split("\n").map((name) => name.replace(/^origin\//, "")).filter((name) => name && name !== "HEAD" && name !== "origin")
    throw new Problems(`${branch}: no such branch; there are ${[...new Set(branches)].join(", ")}`)
  }
  const folder = mkdtempSync(join(tmpdir(), "product-pipeline-code-"))
  try {
    // A clone of its own: a worktree would leave an entry in the repo, and an archive leaves files out
    execFileSync("git", ["clone", "-q", "--shared", "--no-checkout", repo, folder], { stdio: ["ignore", "ignore", "pipe"] })
    git(folder, "checkout", "-q", "--detach", commit)
  } catch (error) {
    rmSync(folder, { recursive: true, force: true })
    throw error
  }
  return [`branch: ${branch}`, `commit: ${commit}`, `folder: ${folder}`].join("\n")
}

// --- command line

const USAGE = "Usage: node spec-check.ts code <repo folder> [<branch>], or todo|save|open|decide <where> <docs tree> …"

function main(argv: string[]): string {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { all: { type: "boolean" }, only: { type: "string" }, touched: { type: "string" }, state: { type: "string" }, own: { type: "boolean" }, look: { type: "boolean" } },
  })
  const [command, where, treeDir, ...rest] = positionals
  if (command === "code" && where) return code(where, treeDir)
  if (!where || !treeDir) throw new WrongCall(USAGE)
  if (command === "hand-over" && rest.length === 1) return handOver(where, treeDir, rest[0])
  if (command === "todo") return todo(where, treeDir, values)
  if (command === "save" && rest.length && values.state) return save(where, treeDir, rest, values.state, values)
  if (command === "open") return open(where, treeDir, values.look)
  if (command === "decide") return decide(where, rest, values.own ?? false)
  throw new WrongCall(USAGE)
}

if (import.meta.main) {
  try {
    console.log(main(process.argv.slice(2)))
  } catch (error) {
    if (error instanceof Problems) console.log(error.message)
    else console.error(error instanceof WrongCall ? error.message : reasonOf(error))
    process.exitCode = error instanceof WrongCall ? 2 : 1
  }
}
