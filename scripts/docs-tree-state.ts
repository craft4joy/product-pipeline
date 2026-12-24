// Usage: node scripts/docs-tree-state.ts <feature folder> <repo folder> <ref> [--history]
// Prints `written` or `not written`: does the docs tree of the ref hold the feature's change as it is now, and
// its glossary and rules the terms, rules and rejected candidates of the feature folder (spec TREE-20)?
// With --history, for a base branch, an earlier state of its first-parent history counts too.
// Then one `missing:` line per term, rule and rejected candidate the ref lacks, and one `double:` line per behaviour ID that stands twice at the ref's tip (spec TREE-24). Reads with git, writes nothing.
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { basename, join } from "node:path"
import { type Change, type Item, parseChange } from "./change.ts"
import { GLOSSARY, holdsItem, type Item as KnowledgeItem, keyOf, knowledgeAt, LABEL, readItems, readKnown, RULES, textIn } from "./knowledge-items.ts"
import { followsLines, type MergeRecord, ownTexts, planMerge, readRecord, removedByFeature, sameText } from "./merge-record.ts"
import { type Behaviour, type Doc, parseTree } from "./tree.ts"

const TREE_DIR = "docs/behaviour"

/**
 * Whether the tree holds the change, as a merge would leave it: an item the merge would keep another feature's text for
 * counts as held, as long as another item shows that the feature is in the tree.
 */
export function holdsChange(change: Change, tree: Doc[], record?: MergeRecord): boolean {
  return holds(change, tree, record, planMerge(change, tree, record).skipped)
}

/**
 * Added and modified behaviours with their text or `skipped`, removed ones gone, and nothing left of what the last merge
 * wrote and the change no longer has. With two behaviours of the same ID, one that fits is enough.
 */
function holds(change: Change, tree: Doc[], record: MergeRecord | undefined, skipped: Item[]): boolean {
  if (tree.length === 0) return false
  const behavioursOf = (id: string) => tree.flatMap((doc) => doc.behaviours).filter((b) => b.id === id)
  const retired = (id: string) => tree.some((doc) => doc.retired.includes(id))
  const items = [...change.added, ...change.modified]
  const fits = (item: Item) => behavioursOf(item.id).some((b) => sameText(b, item) && lacks(b, item.removes))
  const written = items.every((item) => skipped.includes(item) || fits(item))
  // The retired list, not the absence: before a behaviour was added it was absent too. A second one with the ID stays.
  const gone = change.removed.every(({ id }) => retired(id))
  const touched = record?.touched ?? []
  // Another feature's text alone does not show that the feature is here: one item has to stand as this feature wrote it
  const removedHere = ({ id }: Item) => retired(id) && touched.some((entry) => entry.id === id && !entry.merged && !entry.dropped)
  if (skipped.length > 0 && !items.some((item) => !skipped.includes(item) && fits(item)) && !change.removed.some(removedHere)) return false
  const named = new Set([...items, ...change.removed].map((item) => item.id))
  const leftOver = touched.some((entry) => {
    const { id, before } = entry
    // The change still has the behaviour: only a rule it followed in an earlier version can be left
    if (named.has(id)) {
      const item = items.find((other) => other.id === id)
      if (!item || skipped.includes(item)) return false
      const known = [...followsLines(item), ...(before ? followsLines(before) : [])]
      const dropped = withoutLines(ownTexts(entry).flatMap(followsLines), known)
      return !behavioursOf(id).some((b) => sameText(b, item) && lacks(b, [...item.removes, ...dropped]))
    }
    if (removedByFeature(entry) && behavioursOf(id).length === 0 && retired(id)) return true
    return behavioursOf(id).some((b) => ownTexts(entry).some((text) => sameText(b, text) && !isBefore(b, text, before)))
  })
  return written && gone && !leftOver
}

/** Whether the behaviour follows none of these rules. */
function lacks(behaviour: Behaviour, lines: string[]): boolean {
  const followed = followsLines(behaviour)
  return lines.every((line) => !followed.includes(line))
}

function withoutLines(lines: string[], others: string[]): string[] {
  return lines.filter((line) => !others.includes(line))
}

/** The behaviour is back to the text before the merge: it has that text and none of the rules the written one added. */
function isBefore(behaviour: Behaviour, written: Behaviour, before?: Behaviour): boolean {
  if (!before || !sameText(behaviour, before)) return false
  return lacks(behaviour, withoutLines(followsLines(written), followsLines(before)))
}

/** Each behaviour ID that stands more than once in the tree, with the name and document of each. */
export function doubleIds(tree: Doc[]): string[] {
  const places = new Map<string, string[]>()
  for (const { file, behaviours } of tree)
    for (const { id, name } of behaviours) places.set(id, [...(places.get(id) ?? []), `"${name}" in ${file}`])
  return [...places].filter(([, found]) => found.length > 1).map(([id, found]) => `${id}: ${found.join(" and ")}`)
}

function git(repo: string, ...args: string[]): string {
  return execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", stdio: "pipe", maxBuffer: 64 * 1024 * 1024 })
}

/** The docs tree as a commit holds it; empty without one. Nothing is checked out. */
function treeAt(repo: string, commit: string): Doc[] {
  const paths = git(repo, "ls-tree", "-z", "--name-only", commit, `${TREE_DIR}/`).split("\0").filter((path) => path.endsWith(".md"))
  return parseTree(Object.fromEntries(paths.map((path) => [basename(path), git(repo, "show", `${commit}:${path}`)])))
}

/** The first-parent commits up to `tip` that change the paths, the newest first: a state that only a merged branch passed through never was the base branch's. */
function commitsOf(repo: string, tip: string, ...paths: string[]): string[] {
  return git(repo, "log", "--first-parent", "--format=%H", tip, "--", ...paths).split("\n").filter(Boolean)
}

/** The items of the feature folder that the ref does not hold. */
function missingItems(feature: string, repo: string, tip: string, history: boolean): KnowledgeItem[] {
  const now = knowledgeAt(repo, tip)
  const missing = readItems(feature).filter((item) => !holdsItem(now, item))
  if (missing.length === 0 || !history) return missing
  const known = readKnown(feature)
  const earlier = commitsOf(repo, tip, GLOSSARY, RULES).map((commit) => knowledgeAt(repo, commit))
  return missing.filter((item) => {
    // The ref still has a text this feature wrote before: its newer one is missing, also when that is the text from before the feature
    if (item.text !== null && known[keyOf(item)]?.slice(1).includes(textIn(now, item))) return true
    const held = earlier.findIndex((knowledge) => holdsItem(knowledge, item))
    // Before it was ever there it was absent too: a removal needs an older commit that has it
    const written = held >= 0 && (item.text !== null || earlier.slice(held).some((knowledge) => !holdsItem(knowledge, item)))
    return !written
  })
}

function docsTreeState(feature: string, repo: string, ref: string, history: boolean): { written: boolean; missing: KnowledgeItem[]; doubles: string[] } {
  const change = parseChange(readFileSync(join(feature, "change.md"), "utf8"))
  const record = readRecord(feature)
  const tip = git(repo, "rev-parse", "--verify", "--end-of-options", `${ref}^{commit}`).trim()
  const tipTree = treeAt(repo, tip)
  let written = holdsChange(change, tipTree, record)
  if (!written && history) {
    // Nothing counts as skipped here: an older commit holds an older text, which a merge would take for another feature's.
    written = commitsOf(repo, tip, TREE_DIR).some((commit) => holds(change, treeAt(repo, commit), record, []))
  }
  const missing = missingItems(feature, repo, tip, history)
  return { written: written && missing.length === 0, missing, doubles: doubleIds(tipTree) }
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  const [feature, repo, ref, flag] = args
  if (args.length < 3 || args.length > 4 || (flag !== undefined && flag !== "--history")) {
    console.error("Usage: node scripts/docs-tree-state.ts <feature folder> <repo folder> <ref> [--history]")
    process.exit(2)
  }
  try {
    const { written, missing, doubles } = docsTreeState(feature, repo, ref, flag === "--history")
    console.log(written ? "written" : "not written")
    for (const { kind, name } of missing) console.log(`missing: ${LABEL[kind]} ${name}`)
    for (const double of doubles) console.log(`double: ${double}`)
  } catch (error) {
    console.error((error as Error).message)
    process.exit(2)
  }
}
