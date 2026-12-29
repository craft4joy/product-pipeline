// Usage: node scripts/merge-change.ts <feature folder> <docs tree folder>
// Merges the feature's change.md into the docs tree mechanically (spec R10), and its tests.md next to it. Writes nothing if the change has problems.
// A missing docs tree folder counts as an empty docs tree and is created with the first document.
// A merge record in the feature folder lets the next merge undo this one first, so nothing is merged twice or left over.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { type Change, changeProblems, codeOf, entryLines, fileSlug, type Item, newCapabilities, parseChange } from "./change.ts"
import { followEntries } from "./entry-lists.ts"
import { findMerged, followsLines, type MergeRecord, newHead, ownTexts, planMerge, readRecord, RECORD_FILE, sameText, type Touched, withHistory } from "./merge-record.ts"
import { mergeTests } from "./merge-tests.ts"
import { type Behaviour, type Doc, readTree, renderDoc } from "./tree.ts"

/**
 * Merges the change. Returns the items it skipped because another feature changed their behaviour since, and those
 * it applied although another feature did.
 */
export function mergeChange(change: Change, treeDir: string, feature?: string): { skipped: Item[]; replaced: Item[] } {
  const tree = existsSync(treeDir) ? readTree(treeDir) : []
  const record = feature ? readRecord(feature) : undefined
  const earlier = record?.touched ?? []
  const { docs, rest, kept, skipped, replaced } = planMerge(change, tree, record)
  const problems = changeProblems(rest, docs)
  if (problems.length > 0) throw new Error(`The change was not merged:\n${problems.join("\n")}`)

  const touched = applyChange(rest, docs, tree, earlier)
  keepFollowedEntries(rest, docs, tree, earlier)
  const touchedIds = new Set([...earlier, ...touched].map((entry) => entry.id))
  const constitutionDir = join(treeDir, "..", "constitution")
  const lists = followEntries(docs, touchedIds, constitutionDir, record?.entryEdits ?? [])

  const textBefore = new Map(tree.map((doc) => [doc.file, renderDoc(doc)]))
  const changed = docs.filter((doc) => renderDoc(doc) !== textBefore.get(doc.file))
  if (changed.length > 0) mkdirSync(treeDir, { recursive: true })
  for (const doc of changed) writeFileSync(join(treeDir, doc.file), renderDoc(doc))
  for (const { file } of tree) if (!docs.some((doc) => doc.file === file)) rmSync(join(treeDir, file))
  for (const [file, text] of lists.files) writeFileSync(join(constitutionDir, file), text)
  if (feature) {
    const previous = new Map(earlier.map((entry) => [entry.id, entry]))
    const written = [...kept, ...touched.map((entry) => withHistory(previous.get(entry.id), entry))]
    const ids = new Set(written.map((entry) => entry.id))
    const dropped = earlier.filter((entry) => !ids.has(entry.id)).map((entry) => withHistory(entry))
    const next: MergeRecord = { touched: [...written, ...dropped], entryEdits: lists.edits }
    writeFileSync(join(feature, RECORD_FILE), JSON.stringify(next, null, 2) + "\n")
  }
  return { skipped, replaced }
}

/** Applies the change to `docs`, the tree without this feature, and returns what it touched. */
function applyChange(change: Change, docs: Doc[], tree: Doc[], earlier: Touched[]): Touched[] {
  const created = newCapabilities(change, docs)
  const locate = (id: string) => {
    const doc = docs.find((other) => other.behaviours.some((b) => b.id === id))!
    return { doc, index: doc.behaviours.findIndex((b) => b.id === id) }
  }
  const textOf = ({ id, name, body }: Item): Behaviour => ({ id, name, body })

  // The places before the change, for all items first: a removal moves the behaviours after it
  const touched: Touched[] = [...change.modified, ...change.removed].map(({ id }) => {
    const { doc, index } = locate(id)
    return { id, file: doc.file, index, before: doc.behaviours[index] }
  })
  for (const item of change.modified) {
    const { doc, index } = locate(item.id)
    doc.behaviours[index] = textOf(item)
    touched.find((entry) => entry.id === item.id)!.merged = textOf(item)
  }
  for (const item of change.removed) {
    const { doc, index } = locate(item.id)
    doc.behaviours.splice(index, 1)
    // In the order the tree already has, so a second merge moves no ID
    const retired = [...doc.retired, item.id]
    const before = tree.find((other) => other.file === doc.file)?.retired ?? []
    doc.retired = [...before.filter((id) => retired.includes(id)), ...retired.filter((id) => !before.includes(id))]
  }

  const entryOf = (item: Item) => earlier.find((entry) => entry.id === item.id && !entry.before)
  const lastPlace = (item: Item) => entryOf(item)?.index ?? Number.MAX_SAFE_INTEGER
  for (const item of [...change.added].sort((a, b) => lastPlace(a) - lastPlace(b))) {
    const code = codeOf(item.id)
    let doc = docs.find((other) => other.code === code)
    if (!doc) {
      const capability = created.get(code)!.name
      doc = { file: fileSlug(capability), capability, code, head: newHead(capability, code), behaviours: [], retired: [] }
      docs.push(doc)
    }
    doc.behaviours.splice(placeOf(doc, tree, entryOf(item)), 0, textOf(item))
  }
  for (const item of change.added) {
    const { doc, index } = locate(item.id)
    touched.push({ id: item.id, file: doc.file, index, merged: textOf(item) })
  }
  return touched
}

/** Where an added behaviour goes: before the one that follows it in the tree now, else to its recorded place, else to the end. */
function placeOf(doc: Doc, tree: Doc[], entry?: Touched): number {
  if (!entry) return doc.behaviours.length
  const found = findMerged(tree, entry)
  if (!found) return entry.index
  const after = new Set(found.doc.behaviours.slice(found.index + 1).map((b) => b.id))
  const next = doc.behaviours.findIndex((b) => after.has(b.id))
  return next < 0 ? doc.behaviours.length : next
}

/** Gives a behaviour back the constitution entries it follows since the last merge, except those the change removes. */
function keepFollowedEntries(change: Change, docs: Doc[], tree: Doc[], earlier: Touched[]): void {
  const items = [...change.added, ...change.modified]
  for (const entry of earlier) {
    const found = findMerged(tree, entry)
    const item = items.find((other) => other.id === entry.id)
    const behaviour = docs.flatMap((doc) => doc.behaviours).find((b) => b.id === entry.id)
    if (!found || !behaviour || !(item || entry.before)) continue
    const inTree = found.doc.behaviours[found.index]
    const known = [...ownTexts(entry).flatMap(followsLines), ...followsLines(behaviour), ...(item?.removes ?? [])]
    const since = followedSince(inTree, known)
    const lastFollows = behaviour.body.findLastIndex((line) => line.startsWith("Follows: "))
    const firstException = behaviour.body.findIndex((line) => line.startsWith("Exception: "))
    const at = lastFollows >= 0 ? lastFollows + 1 : firstException >= 0 ? firstException : behaviour.body.length
    const body = behaviour.body.toSpliced(at, 0, ...since)
    // The same text with the same entries stays line for line as the tree has it
    const same = sameText(inTree, { ...behaviour, body }) && followsLines(inTree).length === followsLines({ ...behaviour, body }).length
    behaviour.body = same ? inTree.body : body
  }
}

/** The `Follows:` lines of the tree without the known ones. What is left of one line stays one line: an entry's name may hold a comma. */
function followedSince(inTree: Behaviour, known: string[]): string[] {
  return inTree.body.flatMap((line) => {
    if (!line.startsWith("Follows: ")) return []
    const names = entryLines([line]).filter((part) => !known.includes(part)).map((part) => part.slice("Follows: ".length))
    return names.length > 0 ? [`Follows: ${names.join(", ")}`] : []
  })
}

if (import.meta.main) {
  const [feature, tree] = process.argv.slice(2)
  if (!feature || !tree) {
    console.error("Usage: node scripts/merge-change.ts <feature folder> <docs tree folder>")
    process.exit(2)
  }
  try {
    const change = parseChange(readFileSync(join(feature, "change.md"), "utf8"))
    const { skipped, replaced } = mergeChange(change, tree, feature)
    const tests = mergeTests(feature, change, tree, skipped.map(({ id }) => id))
    for (const { id, name } of skipped) console.log(`kept: ${id} ${name}, changed by another feature since`)
    for (const { id, name } of replaced) console.log(`replaced: ${id} ${name}, changed by another feature since`)
    for (const [from, to] of tests.renumbered) console.log(`renumbered: ${from} is now ${to}`)
    for (const { id, does, expected } of tests.replaced) console.log(`replaced: the test ${id} "${does} → ${expected}", from another feature`)
    for (const { id, does, expected } of tests.outdated) console.log(`not taken: the test ${id} "${does} → ${expected}", another feature has changed this behaviour since`)
    console.log("Merged.")
  } catch (error) {
    console.error((error as Error).message)
    process.exit(1)
  }
}
