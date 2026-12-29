// The tests of existing behaviours, next to the docs tree: which are missing, a new draft, the points nobody asks about again
// (references/missing-tests.md). Called by tests.ts.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { writeTreeTests } from "./merge-tests.ts"
import { draftProblems, numberOf, parseList, readTreeTests, renderSection, saysOf, type Section, sectionsOf, type TestList } from "./test-list.ts"
import { type Behaviour, type Doc, readTree } from "./tree.ts"

export class Problems extends Error {}

function docsOf(treeDir: string): Doc[] {
  const docs = existsSync(treeDir) ? readTree(treeDir) : []
  if (docs.length === 0) throw new Problems(`${treeDir}: there is no docs tree`)
  return docs
}

/** The documents with the behaviours that are named, by capability or by ID; without a name all. */
function chosen(treeDir: string, names: string[]): Doc[] {
  const docs = docsOf(treeDir)
  const isNamed = (name: string, { capability }: Doc) => name.toLowerCase() === capability.toLowerCase()
  const unknown = names.filter((name) => !docs.some((doc) => isNamed(name, doc) || doc.behaviours.some(({ id }) => id === name)))
  if (unknown.length) throw new Problems(`${unknown.join(", ")}: there is no such capability; there are ${docs.map(({ capability }) => capability).join(", ")}`)
  if (names.length === 0) return docs
  return docs.map((doc) => ({ ...doc, behaviours: doc.behaviours.filter(({ id }) => names.some((name) => isNamed(name, doc) || name === id)) })).filter((doc) => doc.behaviours.length || names.some((name) => isNamed(name, doc)))
}

export const namesIn = (text: string) => (text === "all" ? [] : text.split(",").map((name) => name.trim()).filter(Boolean))

const hasTests = (sections: Map<string, Section>, id: string) => (sections.get(id)?.tests.length ?? 0) > 0

export function count(treeDir: string, names: string[]): string {
  const sections = readTreeTests(treeDir)
  const line = (name: string, behaviours: Behaviour[]) => {
    const having = behaviours.filter(({ id }) => hasTests(sections, id)).length
    return `${name}: ${having} with tests, ${behaviours.length - having} without`
  }
  const docs = chosen(treeDir, names)
  return [...docs.map((doc) => line(doc.capability, doc.behaviours)), line("in all", docs.flatMap(({ behaviours }) => behaviours))].join("\n")
}

const ignoredFile = (workspace: string) => join(workspace, "checks", "ignored.md")
const ignoredIn = (workspace: string) => (existsSync(ignoredFile(workspace)) ? readFileSync(ignoredFile(workspace), "utf8").split("\n").filter((line) => line.startsWith("- ")) : [])

export function ignore(workspace: string, id: string, point: string): string {
  const line = `- ${id}: ${point.replace(/\s+/g, " ").trim()}`
  if (ignoredIn(workspace).includes(line)) return "Noted already."
  mkdirSync(join(workspace, "checks"), { recursive: true })
  if (!existsSync(ignoredFile(workspace))) writeFileSync(ignoredFile(workspace), "# Points about existing behaviours that are not asked again\n\n")
  appendFileSync(ignoredFile(workspace), `${line}\n`)
  return "Noted."
}

/** The behaviours without tests. One named by its ID comes with the tests it has. */
export function due(treeDir: string, names: string[], workspace: string): string {
  const sections = readTreeTests(treeDir)
  const docs = chosen(treeDir, names).map((doc) => ({ ...doc, behaviours: doc.behaviours.filter(({ id }) => names.includes(id) || !hasTests(sections, id)) }))
  const parts = docs.flatMap(({ capability, behaviours }) => behaviours.map(({ id, name, body }) => `${capability}:\n${renderSection({ id, name, says: saysOf(body), tests: sections.get(id)?.tests ?? [], used: sections.get(id)?.used ?? [] })}`))
  if (parts.length === 0) return "Nothing to write."
  const ids = docs.flatMap(({ behaviours }) => behaviours.map(({ id }) => id))
  const ignored = ignoredIn(workspace).filter((line) => ids.some((id) => line.startsWith(`- ${id}: `)))
  if (ignored.length) parts.push(`Not to ask:\n${ignored.join("\n")}`)
  return parts.join("\n\n")
}

/** Checks a draft, numbers its tests and writes them next to the docs tree. Writes nothing when it has a problem. */
export function takeIntoTree(treeDir: string, draftFile: string): string {
  const draft = parseList(readFileSync(draftFile, "utf8"))
  const behaviours = new Map(docsOf(treeDir).flatMap((doc) => doc.behaviours).map((behaviour) => [behaviour.id, behaviour]))
  const sections = readTreeTests(treeDir)
  const drafted = sectionsOf(draft)
  const problems = draftProblems(draft)
  if (draft.criteria.length + draft.alone.length + draft.leftOut.length) problems.push("acceptance criteria and points left out are only for a feature")

  for (const [index, { id, tests }] of drafted.entries()) {
    const behaviour = behaviours.get(id)
    if (!behaviour) {
      problems.push(`${id}: the docs tree does not know this behaviour`)
      continue
    }
    const problem = (text: string) => problems.push(`${id} ${behaviour.name}: ${text}`)
    const says = saysOf(behaviour.body)
    const old = sections.get(id)
    if (drafted.findIndex((one) => one.id === id) < index) problem("stands twice")
    if (old?.tests.length && old.says.join("\n") === says.join("\n")) problem("has tests already, for this text")
    if (tests.length === 0) problem("has no test")
    const known = old?.tests.map((test) => test.id) ?? []
    const used = [...(old?.used ?? []), ...known.map(numberOf)]
    let last = Math.max(0, ...used)
    const numbered = tests.map((test) => {
      const wrong = test.marks.filter((mark) => mark !== "performance")
      if (wrong.length) problem(`"${test.does}" is ${wrong.join(", ")}; only settled tests of the product stand here`)
      if (!test.does || !test.expected) problem(`"${test.does}" has no expected result after "→"`)
      if (test.id.startsWith("new")) return { ...test, id: `${id}-${++last}` }
      if (!known.includes(test.id)) problem(`the test ${test.id} is not there; write **new**`)
      return test
    })
    const own = numbered.map((test) => numberOf(test.id))
    sections.set(id, { id, name: behaviour.name, says, tests: numbered, used: [...new Set(used)].filter((number) => !own.includes(number)).sort((a, b) => a - b) })
  }
  if (problems.length) throw new Problems(problems.join("\n"))
  writeTreeTests(treeDir, sections)
  return `Written: ${drafted.flatMap(({ tests }) => tests).length} tests.`
}

/** The tests next to the docs tree as a list, for the named capabilities. */
export function listOfTree(treeDir: string, names: string[]): TestList {
  const sections = readTreeTests(treeDir)
  const capabilities = chosen(treeDir, names).map(({ capability, behaviours }) => ({ name: capability, sections: behaviours.flatMap(({ id }) => sections.get(id) ?? []) }))
  return { title: "", capabilities, criteria: [], alone: [], leftOut: [], used: [], fresh: [] }
}
