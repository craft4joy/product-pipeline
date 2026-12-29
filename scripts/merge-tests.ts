// Puts a feature's list of tests next to the docs tree, one file per capability. Called by merge-change.ts after the change itself.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import type { Change } from "./change.ts"
import { fingerprint, isForFeatureOnly, numberOf, parseList, readTreeTests, renderList, renderSection, renderTreeTests, saysOf, type Section, sectionsOf, type Test, testsDir } from "./test-list.ts"
import { type Doc, readTree } from "./tree.ts"

const RECORD_FILE = "tests-record.json"
/** The section before the feature's merge and the one the merge wrote; missing where there was or is none. */
type Entry = { id: string; before?: Section; written?: Section }

const isSame = (a?: Section, b?: Section) => (a ? renderSection(a) : "") === (b ? renderSection(b) : "")
/** What stays for good: settled, and not only for this feature. */
export const isLasting = (test: Test) => !isForFeatureOnly(test) && !test.marks.includes("unclear") && !test.marks.includes("skipped")

function readTestsRecord(feature: string): Entry[] {
  const file = join(feature, RECORD_FILE)
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : []
}

/** The tests next to the docs tree as they were without this feature. What another feature changed since is left alone. */
export function treeTestsWithout(treeDir: string, feature: string): Map<string, Section> {
  const sections = readTreeTests(treeDir)
  for (const { id, before, written } of readTestsRecord(feature)) {
    if (!isSame(sections.get(id), written)) continue
    if (before) sections.set(id, before)
    else sections.delete(id)
  }
  return sections
}

/** `replaced`: tests of another feature that went; `outdated`: tests of this one that were written for a text another feature has changed since. */
type Merged = { renumbered: [string, string][]; replaced: Test[]; outdated: Test[] }

/** Merges the list, and gives a new test the next number when another feature took its own. `skipped` names the behaviours the merge left to another feature. */
export function mergeTests(feature: string, change: Change, treeDir: string, skipped: string[]): Merged {
  const renumbered: Merged["renumbered"] = []
  const replaced: Test[] = []
  const outdated: Test[] = []
  const file = join(feature, "tests.md")
  if (!existsSync(file)) return { renumbered, replaced, outdated }
  const list = parseList(readFileSync(file, "utf8"))
  const now = readTreeTests(treeDir)
  const sections = treeTestsWithout(treeDir, feature)
  const earlier = readTestsRecord(feature)
  const record: Entry[] = []

  // A changed behaviour that was not built left the change; the tree still says the old, and so do its tests
  const inChange = new Set([...change.added, ...change.modified, ...change.removed].map(({ id }) => id))
  const notBuilt = sectionsOf(list).filter(({ id, tests }) => !inChange.has(id) && tests.some(({ marks }) => marks.includes("skipped"))).map(({ id }) => id)

  for (const id of skipped) {
    const inTree = now.get(id)
    if (inTree) sections.set(id, inTree)
    record.push(...earlier.filter((entry) => entry.id === id))
  }
  for (const { id } of change.removed) {
    record.push({ id, before: sections.get(id) })
    sections.delete(id)
  }
  const behaviours = new Map(readTree(treeDir).flatMap(({ behaviours }) => behaviours).map((behaviour) => [behaviour.id, behaviour]))
  for (const section of sectionsOf(list)) {
    const { id } = section
    if (skipped.includes(id) || notBuilt.includes(id) || change.removed.some((item) => item.id === id)) continue
    const before = sections.get(id)
    const taken = new Set([...(before?.tests ?? []).map((test) => numberOf(test.id)), ...(before?.used ?? [])])
    let last = Math.max(0, ...taken, ...section.tests.map((test) => numberOf(test.id)), ...section.used)
    const known = new Set([...section.tests.filter((test) => !list.fresh.includes(test.id)).map((test) => numberOf(test.id)), ...section.used])
    const isAffected = !inChange.has(id)
    if (!isAffected) replaced.push(...(before?.tests ?? []).filter((test) => !known.has(numberOf(test.id))))
    // A number an earlier merge of this feature wrote is its own, also where another feature has retired it since
    const mine = earlier.find((entry) => entry.id === id)?.written?.tests.map((test) => test.id) ?? []
    const newNumbers = new Set<string>()
    for (const test of section.tests) {
      if (!list.fresh.includes(test.id) || mine.includes(test.id) || !taken.has(numberOf(test.id))) continue
      const next = `${id}-${++last}`
      renumbered.push([test.id, next])
      newNumbers.add(next)
      test.id = next
    }
    // An affected behaviour is not this feature's own: its text and what other features tested stay
    const behaviour = isAffected ? behaviours.get(id) : undefined
    const says = behaviour ? saysOf(behaviour.body) : section.says
    const isNew = (test: Test) => list.fresh.includes(test.id) || newNumbers.has(test.id)
    const mineToo = new Set(section.tests.filter(isNew).map((test) => test.id))
    const hasMoved = says.join("\n") !== section.says.join("\n")
    const others = isAffected ? (before?.tests ?? []).filter((test) => !mineToo.has(test.id) && (hasMoved || !known.has(numberOf(test.id)))) : []
    const old = hasMoved && before ? section.tests.filter((test) => !isNew(test)) : []
    outdated.push(...old.filter((test) => !others.some((one) => one.id === test.id && fingerprint(one) === fingerprint(test))))
    const own = new Set([...section.tests, ...others].map((test) => numberOf(test.id)))
    section.used = [...new Set([...section.used, ...taken])].filter((number) => !own.has(number)).sort((a, b) => a - b)

    const mineNow = section.tests.filter((test) => !old.includes(test))
    const tests = [...others, ...mineNow.filter(isLasting)].sort((a, b) => numberOf(a.id) - numberOf(b.id))
    const used = [...section.used, ...mineNow.filter((test) => !isLasting(test)).map((test) => numberOf(test.id))].sort((a, b) => a - b)
    const written: Section | undefined = tests.length + used.length ? { id, name: behaviour?.name ?? section.name, says, tests, used } : undefined
    if (written) sections.set(id, written)
    else sections.delete(id)
    record.push({ id, before, written })
  }

  const names = new Map(renumbered)
  list.fresh = list.fresh.map((id) => names.get(id) ?? id)
  for (const criterion of list.criteria) criterion.tests = criterion.tests.map((id) => names.get(id) ?? id)
  writeFileSync(file, renderList(list))
  writeFileSync(join(feature, RECORD_FILE), `${JSON.stringify(record, null, 2)}\n`)
  writeTreeTests(treeDir, sections)
  return { renumbered, replaced, outdated }
}

/** Writes the sections in the order of the docs tree; a file without a section goes, one without a change is not touched. */
export function writeTreeTests(treeDir: string, sections: Map<string, Section>): void {
  const dir = testsDir(treeDir)
  const textOf = (doc: Doc) => {
    const mine = doc.behaviours.flatMap(({ id }) => sections.get(id) ?? [])
    return mine.length ? renderTreeTests(doc.capability, mine) : undefined
  }
  const docs = readTree(treeDir)
  for (const name of existsSync(dir) ? readdirSync(dir) : []) if (name.endsWith(".md") && !docs.some(({ file }) => file === name)) rmSync(join(dir, name))
  for (const doc of docs) {
    const file = join(dir, doc.file)
    const text = textOf(doc)
    const before = existsSync(file) ? readFileSync(file, "utf8") : undefined
    if (text === before) continue
    mkdirSync(dir, { recursive: true })
    if (text === undefined) rmSync(file)
    else writeFileSync(file, text)
  }
}
