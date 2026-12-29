// The list of tests of a feature: what is due, a new draft, the check that nothing is without a test (references/test-list.md).
//
// Usage: node tests.ts due <feature folder> <docs tree>                 what the test engineer has to write
//                                                                       --again "<behaviour IDs, or IDs of tests of a criterion alone or left out>": these too, although their text is the same, because a test is wrong
//        node tests.ts take <feature folder> <docs tree> <draft>        checks the draft, numbers its tests and writes tests.md; writes nothing when it has a problem
//        node tests.ts check <feature folder> <docs tree>               every problem of tests.md
//        node tests.ts mark <feature folder> <test ID> skipped | "decided by the build" ["<expected result>"]
//        node tests.ts unmark <feature folder> <test ID>                a skipped test is built after all
//        node tests.ts discard <feature folder>                         after a discarded build: takes off what it marked and decided, and puts its runs aside
//        node tests.ts compare <feature folder> <docs tree> <where>…     every test without a functional or performance test, a verdict or a decision, and every functional test on no list;
//                                                                       <where>: the folders, files or patterns that hold the functional and performance tests, and only these
//                                                                       --again "<behaviour IDs>": also names their tests that an AI has to judge again after a round of changes
// For existing behaviours, next to the docs tree (references/missing-tests.md); <names> are capabilities or behaviour IDs with commas, or "all":
//        node tests.ts count <docs tree> [<capability>…]                 how many behaviours have tests
//        node tests.ts due --tree <docs tree> "<names>" <workspace>      the behaviours without tests, and the points not to ask
//        node tests.ts take --tree <docs tree> <draft>                   checks the draft and writes its tests next to the docs tree
//        node tests.ts ignore <workspace> <behaviour ID> "<point>"       notes a point the PM ignored
//        node tests.ts compare --tree <docs tree> <workspace> "<names>" <where>…
//
// Exits 1 on a problem, 2 on a wrong call.
import { existsSync, globSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { parseChange } from "./change.ts"
import { planMerge, readRecord } from "./merge-record.ts"
import { treeTestsWithout } from "./merge-tests.ts"
import { behaviourOf, criteriaOf, dueOf, emptyList, hasUnreadCriteria, isForFeatureOnly, listProblems, type Needs, parseList, readTreeTests, type ReadList, renderList, renderSection, sectionsOf, take, type Test, testLines, type TestList, testsOf, wantedOf } from "./test-list.ts"
import { settledTests } from "./spec-check.ts"
import { count, due as dueInTree, ignore, listOfTree, namesIn, Problems, takeIntoTree } from "./tree-tests.ts"
import { readTree } from "./tree.ts"

class WrongCall extends Error {}
const USAGE = "Usage: node tests.ts due|take|check <feature folder> <docs tree> [<draft>], compare <feature folder> <docs tree> <where>…, mark <feature folder> <test ID> <mark> [<expected result>], unmark <feature folder> <test ID>, discard <feature folder>, or for existing behaviours count <docs tree> [<capability>…], due|take|compare --tree <docs tree> …, ignore <workspace> <behaviour ID> <point>"

const readIfThere = (path: string) => (existsSync(path) ? readFileSync(path, "utf8") : undefined)

function needsOf(feature: string, treeDir: string): Needs {
  const spec = readIfThere(join(feature, "spec.md"))
  if (spec === undefined) throw new Problems("spec.md: missing")
  if (hasUnreadCriteria(spec)) throw new Problems('spec.md: its acceptance criteria can\'t be read; each one is an item of a list and starts with "- "')
  const change = parseChange(readIfThere(join(feature, "change.md")) ?? "")
  const tree = existsSync(treeDir) ? readTree(treeDir) : []
  return {
    title: spec.match(/^# (?:[^:\n]+: )?(.+)$/m)?.[1] ?? "",
    feature: spec.match(/\bF-\d+/)?.[0] ?? "F-0",
    version: Number(spec.match(/^Feature: .*?(\d+)\s*$/m)?.[1] ?? 0),
    change,
    tree: planMerge(change, tree, readRecord(feature)).docs,
    treeTests: treeTestsWithout(treeDir, feature),
    criteria: criteriaOf(spec),
    outOfScope: (readIfThere(join(feature, "out-of-scope.md")) ?? "").split("\n").filter((line) => line.startsWith("- ")),
  }
}

function currentList(feature: string): ReadList | undefined {
  const text = readIfThere(join(feature, "tests.md"))
  return text === undefined ? undefined : parseList(text)
}

function due(feature: string, treeDir: string, again: string[] = []): string {
  const needs = needsOf(feature, treeDir)
  const current = currentList(feature)
  const wanted = wantedOf(needs)
  const ofFeature = [...(current?.alone ?? []), ...(current?.leftOut ?? [])].filter(({ id }) => again.includes(id))
  const isTest = (id: string) => /-[CO]\d+$/.test(id)
  const lost = again.filter((id) => isTest(id) && !ofFeature.some((test) => test.id === id))
  if (lost.length) throw new Problems(lost.map((id) => `${id}: no such test in tests.md`).join("\n"))
  const unknown = again.filter((id) => !isTest(id) && !wanted.has(id))
  if (unknown.length) throw new Problems(unknown.map((id) => `${id}: neither the change nor the docs tree knows this behaviour`).join("\n"))
  const { behaviours: open, affected, criteria, outOfScope } = dueOf(needs, current)
  const behaviours = [...open, ...again.filter((id) => !isTest(id) && ![...open, ...affected].some((one) => one.id === id)).map((id) => wanted.get(id)!)]
  if (behaviours.length + affected.length + criteria.length + ofFeature.length === 0 && !outOfScope) {
    // What left the change leaves the list too, without a draft
    const { list, problems } = take(emptyList(""), needs, current)
    if (problems.length === 0) writeFileSync(join(feature, "tests.md"), renderList(list))
    return "Nothing to write."
  }
  const sections = new Map([...needs.treeTests, ...(current ? sectionsOf(current).map((section) => [section.id, section] as const) : [])])
  const parts = [...behaviours, ...affected].map((one) => {
    const { id, name, says, capability, kind } = one
    const { tests = [], used = [], affected: reason } = sections.get(id) ?? {}
    const head = affected.includes(one) ? 'affected until now; no longer: "Affected: no longer", without tests' : kind
    return `${capability}, ${head}:\n${renderSection({ id, name, says, tests, used, ...(reason && { affected: reason }) })}`
  })
  if (criteria.length) parts.push(`Acceptance criteria without a test:\n${criteria.map((text) => `- ${text}`).join("\n")}`)
  const alone = ofFeature.filter((test) => current!.alone.includes(test))
  const itsCriteria = (current?.criteria ?? []).filter(({ tests }) => alone.some(({ id }) => tests.includes(id)))
  if (alone.length) parts.push(`Tests of a criterion alone, to correct:\n${itsCriteria.map(({ text, tests }) => `- ${text} — ${tests.join(", ")}`).join("\n")}\n\n${testLines(alone)}`)
  const isLeftOutAgain = ofFeature.length > alone.length
  if (isLeftOutAgain) parts.push(`Tests "left out", to correct; the draft holds all of them:\n${testLines(current!.leftOut)}`)
  if (outOfScope || isLeftOutAgain) parts.push(`Out of scope, for tests "left out":\n${needs.outOfScope.join("\n")}`)
  return parts.join("\n\n")
}

function takeDraft(feature: string, treeDir: string, draft: string): string {
  const { list, problems } = take(parseList(readFileSync(draft, "utf8")), needsOf(feature, treeDir), currentList(feature))
  if (problems.length) throw new Problems(problems.join("\n"))
  writeFileSync(join(feature, "tests.md"), renderList(list))
  return `Written: ${testsOf(list).length} tests.`
}

function check(feature: string, treeDir: string): string {
  const list = currentList(feature)
  if (!list) throw new Problems("tests.md: missing")
  const needs = needsOf(feature, treeDir)
  const names = wantedOf(needs)
  const old = dueOf(needs, list).behaviours.filter(({ id }) => sectionsOf(list).some((section) => section.id === id))
  const problems = [...list.unread.map((line) => `not understood: ${line}`), ...listProblems(list, needs), ...old.map(({ id }) => `${id} ${names.get(id)!.name}: its tests are for an older text`)]
  if (problems.length) throw new Problems(problems.join("\n"))
  return ""
}

function mark(feature: string, id: string, mark: string, expected?: string): string {
  if (mark !== "skipped" && mark !== "decided by the build") throw new WrongCall(USAGE)
  const list = currentList(feature)
  const test = list && testsOf(list).find((one) => one.id === id)
  if (!list || !test) throw new Problems(`${id}: no such test in tests.md`)
  test.marks = [...test.marks.filter((one) => one !== mark && !(mark === "decided by the build" && one === "unclear")), mark]
  if (expected) test.expected = expected
  writeFileSync(join(feature, "tests.md"), renderList(list))
  return `marked: ${id}, ${mark}`
}

/** A result the build decided is open again, unless the PM overruled the test; its text stays as the suggestion. */
function withoutBuild(test: Test, isOverruled: boolean): void {
  if (!isOverruled && test.marks.includes("decided by the build")) Object.assign(test, { marks: [...test.marks, "unclear"], expected: `? ${test.expected}` })
  test.marks = test.marks.filter((one) => one !== "skipped" && one !== "decided by the build")
}

function unmark(feature: string, id: string): string {
  const list = currentList(feature)
  const test = list && testsOf(list).find((one) => one.id === id)
  if (!list || !test) throw new Problems(`${id}: no such test in tests.md`)
  test.marks = test.marks.filter((one) => one !== "skipped")
  writeFileSync(join(feature, "tests.md"), renderList(list))
  return `no longer skipped: ${id}`
}

function discard(feature: string): string {
  const list = currentList(feature)
  if (list) {
    const settled = settledTests(feature, list)
    for (const test of testsOf(list)) withoutBuild(test, settled.get(test.id) === "overruled")
    writeFileSync(join(feature, "tests.md"), renderList(list))
  }
  const dir = join(feature, "checks")
  const old = existsSync(dir) ? readdirSync(dir).filter((name) => /^run-\d+\.md$|^numbers\.json$/.test(name)) : []
  if (old.length === 0) return "No runs to put aside."
  const count = readdirSync(dir).filter((name) => name.startsWith("discarded-")).length + 1
  mkdirSync(join(dir, `discarded-${count}`))
  for (const name of old) renameSync(join(dir, name), join(dir, `discarded-${count}`, name))
  return `Put aside: ${old.length} files.`
}

/** A test ID in the name of a test, also where a name takes no hyphen, such as test_LINK_4_2_opens. */
const ID_IN_NAME = /(?<![A-Z0-9-])([A-Z]+)[-_](\d+)[-_](\d+)(?!\d)/g

/** The test IDs in the files, each with the first file that holds it. */
function idsIn(wheres: string[]): Map<string, string> {
  const files = wheres.flatMap((where) => {
    if (!existsSync(where)) {
      const fitting = globSync(where)
      if (fitting.length === 0) throw new Problems(`${where}: no such folder, and no file fits`)
      return fitting
    }
    return statSync(where).isDirectory() ? readdirSync(where, { recursive: true, encoding: "utf8" }).map((name) => join(where, name)) : [where]
  })
  const found = new Map<string, string>()
  for (const file of files.filter((name) => statSync(name).isFile()).sort())
    for (const [, code, behaviour, number] of readFileSync(file, "utf8").matchAll(ID_IN_NAME)) {
      const id = `${code}-${behaviour}-${number}`
      if (!found.has(id)) found.set(id, file)
    }
  return found
}

type Comparison = { text: string; isComplete: boolean }

function compare(feature: string, treeDir: string, wheres: string[], again: string[] = []): Comparison {
  const list = currentList(feature)
  if (!list) throw new Problems("tests.md: missing")
  const { inCode, missing, ways } = ranAndJudged(feature, list, wheres)
  const open = dirname(feature)
  const lists = [list, ...readdirSync(open).flatMap((name) => currentList(join(open, name)) ?? [])]
  const listed = new Set([...lists.flatMap(testsOf), ...[...readTreeTests(treeDir).values()].flatMap(({ tests }) => tests)].map(({ id }) => id))
  const sections = [...lists.flatMap(sectionsOf), ...readTreeTests(treeDir).values()]
  const codes = new Set([...sections.map(({ id }) => id), ...(existsSync(treeDir) ? readTree(treeDir).map(({ code }) => code) : [])].map((id) => id.split("-")[0]))
  const strangers = [...inCode].filter(([id]) => codes.has(id.split("-")[0]) && !listed.has(id)).map(([id, file]) => `on no list: ${id} ${file}`)
  const toJudge = testsOf(list).filter(({ id, marks }) => again.includes(behaviourOf(id)) && !inCode.has(id) && !marks.includes("skipped"))
  return { text: [...missing, ...(toJudge.length ? [`to judge again: ${idsOf(toJudge)}`] : []), ...strangers, ...ways].join("\n"), isComplete: missing.length === 0 }
}

/** For existing behaviours. An older verdict counts, so the tests to judge again are named on their own. */
function compareTree(treeDir: string, workspace: string, names: string[], wheres: string[]): Comparison {
  const list = listOfTree(treeDir, names)
  const { inCode, missing, ways } = ranAndJudged(workspace, list, wheres)
  const toJudge = testsOf(list).filter(({ id }) => !inCode.has(id))
  return { text: [...missing, ...(toJudge.length ? [`without a functional test: ${idsOf(toJudge)}`] : []), ...ways].join("\n"), isComplete: missing.length === 0 }
}

const idsOf = (tests: Test[]) => tests.map(({ id }) => id).join(",")

/** How each test of the list got its result. `where` holds the checks. */
function ranAndJudged(where: string, list: TestList, wheres: string[]) {
  const inCode = idsIn(wheres)
  const settled = settledTests(where, list)
  const ways = { "run by a computer": 0, "judged by an AI": 0, "by hand": 0, overruled: 0, skipped: 0 }
  const missing = testsOf(list).filter((test) => {
    const result = settled.get(test.id)
    const way = test.marks.includes("skipped") ? "skipped" : result === "overruled" ? "overruled" : !isForFeatureOnly(test) && inCode.has(test.id) ? "run by a computer" : result === "by hand" ? "by hand" : result ? "judged by an AI" : undefined
    if (way) ways[way]++
    return !way
  })
  const lines = missing.length ? [...missing.map(({ id, does, expected }) => `missing: ${id} ${does} → ${expected}`), `without a result: ${idsOf(missing)}`] : []
  return { inCode, missing: lines, ways: Object.entries(ways).map(([way, count]) => `${way}: ${count}`) }
}

function complete({ text, isComplete }: Comparison): string {
  if (!isComplete) throw new Problems(text)
  return text
}

function forTree(command: string, [treeDir, ...args]: string[]): string {
  if (command === "due" && args.length === 2) return dueInTree(treeDir, namesIn(args[0]), args[1])
  if (command === "take" && args.length === 1) return takeIntoTree(treeDir, args[0])
  if (command === "compare" && args.length >= 2) return complete(compareTree(treeDir, args[0], namesIn(args[1]), args.slice(2)))
  throw new WrongCall(USAGE)
}

function main([command, ...words]: string[]): string {
  const at = words.indexOf("--again")
  const args = at < 0 ? words : words.toSpliced(at, 2)
  const again = at < 0 ? [] : (words[at + 1] ?? "").split(",").map((id) => id.trim()).filter(Boolean)
  if (at >= 0 && (again.length === 0 || !["due", "compare"].includes(command))) throw new WrongCall(USAGE)
  if (args[0] === "--tree") return forTree(command, args.slice(1))
  if (command === "count" && args.length >= 1) return count(args[0], args.slice(1))
  if (command === "ignore" && args.length === 3 && /^[A-Z]+-\d+$/.test(args[1])) return ignore(args[0], args[1], args[2])
  if (command === "due" && args.length === 2) return due(args[0], args[1], again)
  if (command === "take" && args.length === 3) return takeDraft(args[0], args[1], args[2])
  if (command === "check" && args.length === 2) return check(args[0], args[1])
  if (command === "compare" && args.length >= 2) return complete(compare(args[0], args[1], args.slice(2), again))
  if (command === "unmark" && args.length === 2) return unmark(args[0], args[1])
  if (command === "discard" && args.length === 1) return discard(args[0])
  if (command === "mark" && args.length >= 3 && args.length <= 4) return mark(args[0], args[1], args[2], args[3])
  throw new WrongCall(USAGE)
}

try {
  const text = main(process.argv.slice(2))
  if (text) console.log(text)
} catch (error) {
  if (error instanceof Problems) console.log(error.message)
  else console.error((error as Error).message)
  process.exitCode = error instanceof WrongCall ? 2 : 1
}
