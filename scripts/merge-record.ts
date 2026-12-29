import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { type Change, entryLines, type Item } from "./change.ts"
import type { Part } from "./constitution-files.ts"
import type { Behaviour, Doc } from "./tree.ts"

/**
 * One behaviour the feature's change touched: its text before the merge and the text the merge wrote.
 * `before` is missing for an added behaviour, `merged` for a removed one.
 * `index` is its place in the document: after the merge for an added behaviour, before it for the others.
 * `earlier` holds the other texts the feature's merges wrote; a tree can still hold one of them.
 * `dropped` marks an ID the change no longer has, `removed` one that an earlier merge removed.
 */
export type Touched = {
  id: string
  file: string
  index: number
  before?: Behaviour
  merged?: Behaviour
  earlier?: Behaviour[]
  dropped?: true
  removed?: true
}

/** A line taken out of the `Generalises` list of a constitution entry, without its `- `; `index` is its place in the list. */
export type EntryEdit = { part: Part; name: string; index: number; line: string }

/** What a feature's last merge did to the docs tree; stored in the feature folder, so the next merge can undo it. */
export type MergeRecord = { touched: Touched[]; entryEdits: EntryEdit[] }

export const RECORD_FILE = "merge-record.json"

export function readRecord(feature: string): MergeRecord | undefined {
  const file = join(feature, RECORD_FILE)
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : undefined
}

/** The `Follows:` lines of a behaviour, one per constitution entry. */
export function followsLines(behaviour: Behaviour): string[] {
  return entryLines(behaviour.body).filter((line) => line.startsWith("Follows: "))
}

/** Same name and body; `Follows:` lines the tree holds beyond the merged text do not count. */
export function sameText(inTree: Behaviour, merged: Behaviour): boolean {
  const text = (b: Behaviour) => [b.name, ...b.body.filter((line) => !line.startsWith("Follows: "))].join("\n")
  const followed = new Set(followsLines(inTree))
  return text(inTree) === text(merged) && followsLines(merged).every((line) => followed.has(line))
}

/** The texts the feature's merges wrote for this ID, the last one first. */
export function ownTexts({ merged, earlier = [] }: Touched): Behaviour[] {
  return merged ? [merged, ...earlier] : earlier
}

/** Whether the last merge removed the behaviour. */
function isRemoval({ merged, dropped }: Touched): boolean {
  return !merged && !dropped
}

/** Whether the tree can lack the behaviour because a merge of this feature removed it. */
export function removedByFeature(entry: Touched): boolean {
  return Boolean(entry.before && (isRemoval(entry) || entry.removed))
}

/** The record entry after another merge: `next` is what this merge wrote, missing when the change dropped the ID. */
export function withHistory(previous: Touched | undefined, next?: Touched): Touched {
  const { id, file, index, before } = next ?? previous!
  const merged = next?.merged
  const key = (b: Behaviour) => JSON.stringify([b.name, b.body])
  const texts = new Map((previous ? [...(previous.earlier ?? []), ...(previous.merged ? [previous.merged] : [])] : []).map((b) => [key(b), b]))
  if (merged) texts.delete(key(merged))
  const removed = previous && removedByFeature(previous) && !(next && !merged)
  return {
    id,
    file,
    index,
    ...(before && { before }),
    ...(merged && { merged }),
    ...(texts.size > 0 && { earlier: [...texts.values()] }),
    ...(!next && { dropped: true as const }),
    ...(removed && { removed: true as const }),
  }
}

/** Where the tree holds a text this feature wrote; with two behaviours of the same ID, the one that fits. */
export function findMerged(tree: Doc[], entry: Touched): { doc: Doc; index: number } | undefined {
  for (const text of ownTexts(entry))
    for (const doc of tree) {
      const index = doc.behaviours.findIndex((b) => b.id === entry.id && sameText(b, text))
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
  const removed = touched.filter(removedByFeature).sort((a, b) => a.index - b.index)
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
 * The tree holds neither a text of this feature nor the one before: another feature changed or removed the behaviour since.
 * After a removal, the tree holds another text than the one before.
 */
function changedByOthers(tree: Doc[], entry: Touched): boolean {
  if (findMerged(tree, entry)) return false
  const { id, before, merged } = entry
  const inTree = tree.flatMap((doc) => doc.behaviours).filter((b) => b.id === id)
  if (!merged) return inTree.length > 0 && !(before && inTree.some((b) => sameText(b, before)))
  if (inTree.length === 0) return !removedByFeature(entry) && tree.some((doc) => doc.retired.includes(id))
  return !before || !inTree.some((b) => sameText(b, before))
}
