// The list of tests of a feature, `tests.md`, and the tests next to the docs tree (references/test-list.md).
import { createHash } from "node:crypto"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { type Change, codeOf, newCapabilities, specSection } from "./change.ts"
import type { Doc } from "./tree.ts"

export const MARKS = ["performance", "gone", "left out", "unclear", "decided by the build", "skipped"] as const
export type Mark = (typeof MARKS)[number]
export type Test = { id: string; marks: Mark[]; does: string; expected: string }
export type Section = { id: string; name: string; says: string[]; affected?: string; tests: Test[]; used: number[] }
export type Criterion = { text: string; tests: string[] }
export type TestList = {
  title: string
  feature?: string
  version?: number
  capabilities: { name: string; sections: Section[] }[]
  criteria: Criterion[]
  /** Tests of a criterion that no behaviour's test covers. */
  alone: Test[]
  leftOut: Test[]
  /** IDs of tests that are gone and whose section is gone too, or that never had one. */
  used: string[]
  /** Tests that are new in this feature: another feature can have given the same number meanwhile. */
  fresh: string[]
  /** What the out-of-scope list said when the tests were written. */
  outOfScope?: string
}
/** A list as it was read, with the lines that are neither a test nor anything else the form knows. */
export type ReadList = TestList & { unread: string[] }

const TEST = /^- \*\*([A-Z]+-\d+(?:-[CO]?\d+)?|new(?:-\d+)?)\*\*(?: \(([^)]*)\))?(?: (.*))?$/
const TEST_ID = String.raw`(?:[A-Z]+-\d+-[CO]?\d+|new-\d+)`
const CRITERION = new RegExp(`^- (.+) — (${TEST_ID}(?:, ${TEST_ID})*)$`)
const ARROW = " → "
const CRITERIA = "Acceptance criteria"
const ALONE = "Tests of a criterion alone"
const LEFT_OUT = "Left out"
const USED = "Numbers used before: "

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim()
export const numberOf = (testId: string) => Number(testId.slice(testId.lastIndexOf("-") + 1).replace(/^[CO]/, ""))
export const behaviourOf = (testId: string) => testId.slice(0, testId.lastIndexOf("-"))
export const sectionsOf = (list: TestList) => list.capabilities.flatMap(({ sections }) => sections)
/** Every test of the list. */
export const testsOf = (list: TestList): Test[] => [...sectionsOf(list).flatMap(({ tests }) => tests), ...list.alone, ...list.leftOut]
/** Tests that hold for this feature only: they stay in its folder and are never made runnable. */
export const isForFeatureOnly = ({ id, marks }: Test) => marks.includes("gone") || /-[CO]\d+$/.test(id)

export const emptyList = (title: string): ReadList => ({ title, capabilities: [], criteria: [], alone: [], leftOut: [], used: [], fresh: [], unread: [] })

/** Goes by what is done and what must come out; a mark the build sets changes nothing in it. */
export function fingerprint({ does, expected }: Test): string {
  return createHash("sha256").update(oneLine(`${does}${ARROW}${expected}`)).digest("hex").slice(0, 8)
}

export function parseList(text: string): ReadList {
  const list = emptyList("")
  let part: "tests" | "criteria" | "alone" | "left out" = "tests"
  let section: Section | undefined
  for (const line of joined(text)) {
    const [, version] = line.match(/^Feature: F-\d+ · Spec version: (\d+)$/) ?? []
    const heading = line.match(/^## (.+)$/)?.[1]
    const behaviour = line.match(/^### ([A-Z]+-\d+)(?: (.+))?$/)
    if (line === "") continue
    if (line.startsWith("# ")) list.title = line.replace(/^# (?:Tests: )?/, "")
    else if (version) Object.assign(list, { feature: line.match(/F-\d+/)![0], version: Number(version) })
    else if (heading) {
      part = heading === CRITERIA ? "criteria" : heading === LEFT_OUT ? "left out" : "tests"
      section = undefined
      if (part === "tests") list.capabilities.push({ name: heading, sections: [] })
    } else if (line === `### ${ALONE}`) part = "alone"
    else if (behaviour) {
      part = "tests"
      section = { id: behaviour[1], name: behaviour[2] ?? "", says: [], tests: [], used: [] }
      if (list.capabilities.length === 0) list.capabilities.push({ name: list.title, sections: [] })
      list.capabilities.at(-1)!.sections.push(section)
    } else if (line.startsWith("<!-- out of scope: ")) list.outOfScope = line.match(/: (\w+) -->$/)?.[1]
    else if (line.startsWith("<!-- new here: ")) list.fresh = line.slice("<!-- new here: ".length, -" -->".length).split(", ")
    else if (line.startsWith(USED)) {
      const used = line.slice(USED.length).split(", ")
      if (used.every((id) => /^\d+$/.test(id)) && section) section.used = used.map(Number)
      else list.used = used
    } else if (part === "criteria" && line.startsWith("- ")) {
      const [, criterion, tests] = line.match(CRITERION) ?? []
      list.criteria.push(criterion ? { text: criterion, tests: tests.split(", ") } : { text: line.slice(2), tests: [] })
    } else if (section && part === "tests" && line.startsWith("> ")) section.says.push(line.slice(2))
    else if (section && part === "tests" && line.startsWith("Affected: ")) section.affected = line.slice("Affected: ".length)
    else {
      const test = testIn(line)
      const target = part === "alone" ? list.alone : part === "left out" ? list.leftOut : section?.tests
      if (test && target) target.push(test)
      else list.unread.push(line)
    }
  }
  return list
}

/** The lines, with those that only go on with the item before joined to it. */
function joined(text: string): string[] {
  const lines: string[] = []
  for (const line of text.split(/\r?\n/)) {
    if (/^\s+\S/.test(line) && lines.at(-1)?.startsWith("- ")) lines.push(`${lines.pop()} ${line.trim()}`)
    else lines.push(line.trimEnd())
  }
  return lines
}

function testIn(line: string): Test | undefined {
  const [, id, inBrackets, rest = ""] = line.match(TEST) ?? []
  if (!id) return undefined
  const named = inBrackets?.split(", ") ?? []
  const areMarks = named.every((mark) => (MARKS as readonly string[]).includes(mark))
  const text = inBrackets !== undefined && !areMarks ? `(${inBrackets}) ${rest}` : rest
  const at = text.indexOf(ARROW)
  return { id, marks: areMarks ? (named as Mark[]) : [], does: at < 0 ? text : text.slice(0, at), expected: at < 0 ? "" : text.slice(at + ARROW.length) }
}

export function renderList(list: TestList): string {
  const parts = [`# Tests: ${list.title}`, `Feature: ${list.feature} · Spec version: ${list.version}`]
  if (list.outOfScope) parts.push(`<!-- out of scope: ${list.outOfScope} -->`)
  if (list.fresh.length) parts.push(`<!-- new here: ${list.fresh.join(", ")} -->`)
  for (const { name, sections } of list.capabilities) parts.push(`## ${name}`, ...sections.map(renderSection))
  if (list.criteria.length) parts.push(`## ${CRITERIA}`, list.criteria.map(({ text, tests }) => `- ${text}${tests.length ? ` — ${tests.join(", ")}` : ""}`).join("\n"))
  if (list.alone.length) parts.push(`### ${ALONE}`, testLines(list.alone))
  if (list.leftOut.length) parts.push(`## ${LEFT_OUT}`, testLines(list.leftOut))
  if (list.used.length) parts.push(USED + list.used.join(", "))
  return parts.join("\n\n") + "\n"
}

/** A file next to the docs tree: the tests of one capability. */
export function renderTreeTests(capability: string, sections: Section[]): string {
  return [`# Tests: ${capability}`, ...sections.map(renderSection)].join("\n\n") + "\n"
}

export function renderSection({ id, name, says, affected, tests, used }: Section): string {
  const parts = [[`### ${id} ${name}`, ...says.map((line) => `> ${line}`)].join("\n")]
  if (affected) parts.push(`Affected: ${affected}`)
  if (tests.length) parts.push(testLines(tests))
  if (used.length) parts.push(USED + used.join(", "))
  return parts.join("\n\n")
}

export const testLines = (tests: Test[]) => tests.map(({ id, marks, does, expected }) => `- **${id}** ${marks.length ? `(${marks.join(", ")}) ` : ""}${does}${ARROW}${expected}`).join("\n")

// --- the tests next to the docs tree

export const testsDir = (treeDir: string) => join(treeDir, "tests")

/** The sections next to the docs tree, by behaviour ID. */
export function readTreeTests(treeDir: string): Map<string, Section> {
  const dir = testsDir(treeDir)
  const files = existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith(".md")).sort() : []
  return new Map(files.flatMap((name) => sectionsOf(parseList(readFileSync(join(dir, name), "utf8")))).map((section) => [section.id, section]))
}

// --- what a feature needs

/** What the spec asks for. `tree` is the docs tree without this feature. */
export type Needs = { title: string; feature: string; version: number; change: Change; tree: Doc[]; treeTests: Map<string, Section>; criteria: string[]; outOfScope: string[] }
type Wanted = { id: string; name: string; says: string[]; capability: string; kind: "added" | "changed" | "removed" | "unchanged" }

/** What a behaviour says, without the lines that only tell why or what it follows. */
export const saysOf = (body: string[]) => body.filter((line) => line.trim() && !/^(Reason|Added value|Follows|Exception): /.test(line))

/** A spec template can ask for another form of list. */
const asBullets = (lines: string[]) => lines.map((line) => line.replace(/^(?:[*+]|\d+[.)]) /, "- "))
export const criteriaOf = (spec: string) => joined(asBullets(specSection(spec, CRITERIA)).join("\n")).filter((line) => line.startsWith("- ")).map((line) => oneLine(line.slice(2)))

/** Every behaviour the change or the docs tree knows, those of the change first. */
export function wantedOf({ change, tree }: Needs): Map<string, Wanted> {
  const created = newCapabilities(change, tree)
  const docOf = (id: string) => tree.find((doc) => doc.code === codeOf(id))
  const capabilityOf = (id: string) => docOf(id)?.capability ?? created.get(codeOf(id))?.name ?? codeOf(id)
  const inTree = new Map(tree.flatMap((doc) => doc.behaviours).map((behaviour) => [behaviour.id, behaviour]))
  const all = new Map<string, Wanted>()
  const add = (kind: Wanted["kind"], { id, name, body }: { id: string; name: string; body: string[] }) => all.has(id) || all.set(id, { id, name, says: saysOf(body), capability: capabilityOf(id), kind })
  for (const item of change.added) add("added", item)
  for (const item of change.modified) add("changed", item)
  for (const item of change.removed) add("removed", { ...item, body: inTree.get(item.id)?.body ?? [] })
  for (const behaviour of inTree.values()) add("unchanged", behaviour)
  return all
}

/** Whether the section says something although no criterion was found in it. */
export const hasUnreadCriteria = (spec: string) => criteriaOf(spec).length === 0 && specSection(spec, CRITERIA).some((line) => line.trim() && !/^\s*(#|<!--)|^\W*none\W*$/i.test(line))

const scopeMark = (points: string[]) => (points.length ? createHash("sha256").update(points.join("\n")).digest("hex").slice(0, 8) : undefined)

export type Due = { behaviours: Wanted[]; affected: Wanted[]; criteria: string[]; outOfScope: boolean }
/** Stands after "Affected: " in a draft when the change no longer touches the behaviour. */
const NO_LONGER = "no longer"

/** What has no tests yet, or tests for an older text. `affected`: whether they still are can have changed with the rest. */
export function dueOf(needs: Needs, current?: TestList): Due {
  const written = new Map((current ? sectionsOf(current) : []).map((section) => [section.id, section]))
  const covered = new Set(current?.criteria.filter(({ tests }) => tests.length).map(({ text }) => text))
  const isWritten = ({ id, name, says, kind }: Wanted) => {
    const section = written.get(id)
    // One that is unchanged and not affected either has left the change: it leaves the list without a draft
    if (kind === "unchanged" && !section?.affected) return true
    if (!section) return false
    const isGone = section.tests.some(({ marks }) => marks.includes("gone"))
    return section.name === name && oneLine(section.says.join(" ")) === oneLine(says.join(" ")) && isGone === (kind === "removed")
  }
  const wanted = wantedOf(needs)
  const behaviours = [...wanted.values()].filter((one) => !isWritten(one))
  const hasLeft = [...written.values()].some(({ id, affected }) => !affected && (wanted.get(id)?.kind ?? "unchanged") === "unchanged")
  const isAffected = ({ id, kind }: Wanted) => kind === "unchanged" && written.get(id)?.affected && !behaviours.some((one) => one.id === id)
  return {
    behaviours,
    affected: behaviours.length || hasLeft ? [...wanted.values()].filter(isAffected) : [],
    criteria: needs.criteria.filter((text) => !covered.has(text)),
    outOfScope: current?.outOfScope !== scopeMark(needs.outOfScope),
  }
}

/** What is wrong with the form of a draft, whatever it is for. */
export const draftProblems = (draft: ReadList): string[] => [
  ...draft.unread.map((line) => `not understood: ${line}`),
  ...testsOf(draft).filter(({ expected }) => expected.includes(ARROW)).map(({ does, expected }) => `"${does}${ARROW}${expected}": has more than one "→"; write a way through the product with ">"`),
]

/** Puts the sections of a draft into the list, and gives every new test its number. Nothing may be written when there are problems. */
export function take(draft: ReadList, needs: Needs, current?: TestList): { list: TestList; problems: string[] } {
  const wanted = wantedOf(needs)
  const problems = draftProblems(draft)
  const nameOf = (id: string) => [id, wanted.get(id)?.name].filter(Boolean).join(" ")
  const drafted = new Map<string, Section>()
  for (const section of sectionsOf(draft)) {
    if (drafted.has(section.id)) problems.push(`${nameOf(section.id)}: stands twice in the draft`)
    if (!wanted.has(section.id)) problems.push(`${section.id}: neither the change nor the docs tree knows this behaviour`)
    drafted.set(section.id, section)
  }
  for (const { id } of dueOf(needs, current).behaviours) if (!drafted.has(id)) problems.push(`${nameOf(id)}: not written`)

  const labels = new Map<string, string>()
  const used = new Set(current?.used ?? [])
  /** The tests with their IDs. `prefix` is what comes before the number, `known` holds the IDs that are there. */
  const numbered = (tests: Test[], prefix: string, known: string[], place: string): Test[] => {
    const mine = [...known, ...[...used].filter((id) => id.startsWith(prefix) && /^\d+$/.test(id.slice(prefix.length)))]
    let last = Math.max(0, ...mine.map(numberOf))
    return tests.map((test) => {
      if (!test.id.startsWith("new")) {
        if (!known.includes(test.id)) problems.push(`${place}: the test ${test.id} is not there; write **new**`)
        return test
      }
      const id = `${prefix}${++last}`
      if (test.id !== "new") {
        if (labels.has(test.id)) problems.push(`${place}: ${test.id} stands twice`)
        labels.set(test.id, id)
      }
      return { ...test, id }
    })
  }
  /** What was there and is there no longer. */
  const retire = (before: string[], after: Test[]) => before.filter((id) => !after.some((test) => test.id === id)).forEach((id) => used.add(id))

  const before = new Map((current ? sectionsOf(current) : []).map((section) => [section.id, section]))
  const sections: (Section & { capability: string })[] = []
  for (const { id, name, says, capability, kind } of wanted.values()) {
    const [old, inTree, section] = [before.get(id), needs.treeTests.get(id), drafted.get(id)]
    if (!section || (kind === "unchanged" && section.affected === NO_LONGER)) {
      // An unchanged behaviour leaves the list with the reason it stood there for
      if (old && (kind !== "unchanged" || (old.affected && !section))) sections.push({ ...old, capability })
      else if (old) retire([...old.tests.map((test) => test.id), ...old.used.map((number) => `${id}-${number}`)], inTree?.tests ?? [])
      continue
    }
    const ids = [...(old?.tests ?? []), ...(inTree?.tests ?? [])].map((test) => test.id)
    const goneBefore = [...(old?.used ?? []), ...(inTree?.used ?? [])].map((number) => `${id}-${number}`)
    for (const one of goneBefore) used.add(one)
    const tests = numbered(section.tests, `${id}-`, [...new Set(ids)].filter((one) => !goneBefore.includes(one)), nameOf(id))
    const numbers = [...new Set([...ids, ...goneBefore])].filter((one) => !tests.some((test) => test.id === one)).map(numberOf)
    for (const one of goneBefore) used.delete(one)
    if (kind === "unchanged" && !section.affected) problems.push(`${nameOf(id)}: is unchanged; say why it is affected, as "Affected: …"`)
    sections.push({ id, name, says, ...(section.affected && kind === "unchanged" && { affected: section.affected }), tests, used: numbers.sort((a, b) => a - b), capability })
  }
  for (const [id, old] of before) if (!wanted.has(id)) [...old.tests.map((test) => test.id), ...old.used.map((number) => `${id}-${number}`)].forEach((one) => used.add(one))

  const alone = draft.alone.length ? numbered(draft.alone, `${needs.feature}-C`, (current?.alone ?? []).map(({ id }) => id), ALONE) : []
  const allAlone = [...(current?.alone ?? []).filter(({ id }) => !alone.some((test) => test.id === id)), ...alone]
  const newLeftOut = draft.leftOut.length ? numbered(draft.leftOut, `${needs.feature}-O`, (current?.leftOut ?? []).map(({ id }) => id), LEFT_OUT) : undefined
  const leftOut = newLeftOut ?? (needs.outOfScope.length ? current?.leftOut : undefined) ?? []

  const criteria = needs.criteria.map((text) => {
    const { tests } = draft.criteria.find((one) => oneLine(one.text) === text && one.tests.length) ?? current?.criteria.find((one) => one.text === text) ?? { tests: [] }
    return { text, tests: tests.map((id) => labels.get(id) ?? id) }
  })
  const keptAlone = allAlone.filter(({ id }) => criteria.some(({ tests }) => tests.includes(id)))
  retire((current?.alone ?? []).map(({ id }) => id), keptAlone)
  retire((current?.leftOut ?? []).map(({ id }) => id), leftOut)

  const names = [...new Set(sections.map(({ capability }) => capability))]
  const outOfScope = scopeMark(needs.outOfScope)
  const list: TestList = {
    title: needs.title,
    feature: needs.feature,
    version: needs.version,
    ...(outOfScope && { outOfScope }),
    capabilities: names.map((name) => ({ name, sections: sections.filter(({ capability }) => capability === name).map(({ capability, ...section }) => section) })),
    criteria,
    alone: keptAlone,
    leftOut,
    fresh: sections.flatMap(({ id, tests }) => tests.filter((test) => current?.fresh.includes(test.id) || !needs.treeTests.get(id)?.tests.some((one) => one.id === test.id)).map((test) => test.id)),
    used: [...used].filter((id) => !sections.some((section) => section.id === behaviourOf(id) && section.used.includes(numberOf(id)))),
  }
  return { list, problems: [...problems, ...listProblems(list, needs)] }
}

/** What the list lacks for its spec, one line each. */
export function listProblems(list: TestList, needs: Needs): string[] {
  const problems: string[] = []
  const wanted = wantedOf(needs)
  const sections = new Map(sectionsOf(list).map((section) => [section.id, section]))
  for (const { id, name, kind } of wanted.values()) {
    const tests = sections.get(id)?.tests ?? []
    if (kind !== "unchanged" && tests.length === 0) problems.push(`${id} ${name}: has no test`)
    else if (kind === "removed" && !tests.some(({ marks }) => marks.includes("gone"))) problems.push(`${id} ${name}: needs a test that it is gone, marked (gone)`)
  }
  const seen = new Set<string>()
  for (const test of testsOf(list)) {
    if (seen.has(test.id)) problems.push(`${test.id}: this ID stands twice`)
    seen.add(test.id)
    if (!test.does || !test.expected) problems.push(`${[test.id, wanted.get(behaviourOf(test.id))?.name].filter(Boolean).join(" ")}: has no expected result after "→"`)
  }
  for (const text of needs.criteria) {
    const tests = list.criteria.find((one) => one.text === text)?.tests ?? []
    if (tests.length === 0) problems.push(`the criterion "${text}": has no test`)
    for (const id of tests) if (!seen.has(id)) problems.push(`the criterion "${text}": names ${id}, which is not there`)
  }
  return problems
}
