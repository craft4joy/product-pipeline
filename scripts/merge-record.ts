import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { type Change, type Item, ruleLines } from "./change.ts"
import type { Behaviour, Doc } from "./tree.ts"

/**
 * One behaviour the feature's change touched: its text before the merge and the text the merge wrote.
 * `before` is missing for an added behaviour, `merged` for a removed one.
 * `index` is its place in the document: after the merge for an added behaviour, before it for the others.
 */
export type Touched = { id: string; file: string; index: number; before?: Behaviour; merged?: Behaviour }

/** A list line taken out of a rule. */
export type RuleEdit = { file: string; index: number; line: string }

/** What a feature's last merge did to the docs tree; stored in the feature folder, so the next merge can undo it. */
export type MergeRecord = { touched: Touched[]; ruleEdits: RuleEdit[] }

export const RECORD_FILE = "merge-record.json"

export function readRecord(feature: string): MergeRecord | undefined {
  const file = join(feature, RECORD_FILE)
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : undefined
}

/** The `Follows:` lines of a behaviour, one per rule. */
export function followsLines(behaviour: Behaviour): string[] {
  return ruleLines(behaviour.body).filter((line) => line.startsWith("Follows: "))
}

/** Same name and body; `Follows:` lines the tree holds beyond the merged text do not count. */
export function sameText(inTree: Behaviour, merged: Behaviour): boolean {
  const text = (b: Behaviour) => [b.name, ...b.body.filter((line) => !line.startsWith("Follows: "))].join("\n")
  const followed = new Set(followsLines(inTree))
  return text(inTree) === text(merged) && followsLines(merged).every((line) => followed.has(line))
}

/** Where the tree holds the text this feature merged; with two behaviours of the same ID, the one that fits. */
export function findMerged(tree: Doc[], { id, merged }: Touched): { doc: Doc; index: number } | undefined {
  if (!merged) return undefined
  for (const doc of tree) {
    const index = doc.behaviours.findIndex((b) => b.id === id && sameText(b, merged))
    if (index >= 0) return { doc, index }
  }
  return undefined
}

/** The first lines of a document the merge creates. */
export function newHead(capability: string, code: string): string[] {
  return [`# ${capability}`, "", `Code: ${code}`]
}

/** A copy of the tree without this feature's change. A behaviour that does not hold the recorded text is left alone. */
export function withoutFeature(tree: Doc[], record?: MergeRecord): Doc[] {
  let docs = structuredClone(tree)
  const touched = record?.touched ?? []
  for (const entry of touched) {
    const found = findMerged(docs, entry)
    if (!found) continue
    const { doc, index } = found
    if (entry.before) doc.behaviours[index] = structuredClone(entry.before)
    else {
      doc.behaviours.splice(index, 1)
      if (isEmptyNewDoc(doc)) docs = docs.filter((other) => other !== doc)
    }
  }
  const removed = touched.filter((entry) => !entry.merged).sort((a, b) => a.index - b.index)
  for (const { id, index, before } of removed) {
    const doc = docs.find((other) => other.retired.includes(id))
    if (!doc || !before) continue
    doc.retired = doc.retired.filter((other) => other !== id)
    doc.behaviours.splice(index, 0, structuredClone(before))
  }
  return docs
}

/** Nothing is left in the document but the lines a merge creates it with. */
function isEmptyNewDoc(doc: Doc): boolean {
  return doc.behaviours.length === 0 && doc.retired.length === 0 && doc.head.join("\n") === newHead(doc.capability, doc.code).join("\n")
}

/**
 * What a merge works with, for the check and the merge alike: `docs`, the tree without this feature, and `rest`, the change
 * without the `skipped` items: those that are unchanged while another feature changed their behaviour since. `kept` holds their entries.
 * `replaced` holds the items that are applied although another feature changed their behaviour since.
 */
export function planMerge(change: Change, tree: Doc[], record?: MergeRecord): { docs: Doc[]; rest: Change; kept: Touched[]; skipped: Item[]; replaced: Item[] } {
  const kept: Touched[] = []
  const skipped: Item[] = []
  const replaced: Item[] = []
  for (const entry of record?.touched ?? []) {
    if (!changedByOthers(tree, entry)) continue
    const unchanged = unchangedItem(change, entry)
    if (unchanged) {
      kept.push(entry)
      skipped.push(unchanged)
    } else replaced.push(...[...change.added, ...change.modified, ...change.removed].filter((item) => item.id === entry.id))
  }
  const open = (item: Item) => !skipped.includes(item)
  const rest: Change = { added: change.added.filter(open), modified: change.modified.filter(open), removed: change.removed }
  return { docs: withoutFeature(tree, record), rest, kept, skipped, replaced }
}

/** The item this entry was recorded for, when the change still holds it with the same text and its ID only once. */
function unchangedItem(change: Change, { id, before, merged }: Touched): Item | undefined {
  const items = [...change.added, ...change.modified, ...change.removed].filter((item) => item.id === id)
  const item = (before ? change.modified : change.added).find((other) => other.id === id)
  if (items.length !== 1 || !item || !merged) return undefined
  return item.name === merged.name && item.body.join("\n") === merged.body.join("\n") ? item : undefined
}

/**
 * The tree holds neither the merged text nor the one before: another feature changed or removed the behaviour since.
 * After a removal, the tree holds another text than the one before.
 */
function changedByOthers(tree: Doc[], entry: Touched): boolean {
  if (findMerged(tree, entry)) return false
  const { id, before, merged } = entry
  const inTree = tree.flatMap((doc) => doc.behaviours).filter((b) => b.id === id)
  if (!merged) return inTree.length > 0 && !inTree.some((b) => sameText(b, before!))
  if (inTree.length === 0) return tree.some((doc) => doc.retired.includes(id))
  return !before || !inTree.some((b) => sameText(b, before))
}
