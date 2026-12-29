import { linesOf } from "./constitution-files.ts"
import type { Behaviour, Doc } from "./tree.ts"

/**
 * One item of a change: a behaviour, plus the name of a new capability for an ADDED item with a new code,
 * and the `Follows:` and `Exception:` lines a MODIFIED item removes on purpose.
 */
export type Item = Behaviour & { newCapability?: string; removes: string[] }

export type Change = { added: Item[]; modified: Item[]; removed: Item[] }

const SECTION = /^## (ADDED|MODIFIED|REMOVED)\s*$/
const HEADING = /^### ([A-Z]+-\d+) (.+)$/
const NEW_CAPABILITY = /^New capability: (.+)$/
const REMOVES = /^Removes: ((?:Follows|Exception): .+)$/

/** Parses `change.md` (references/change-format.md). */
export function parseChange(text: string): Change {
  const change: Change = { added: [], modified: [], removed: [] }
  let list: Item[] | undefined
  let current: Item | undefined
  for (const line of text.split("\n")) {
    const section = line.match(SECTION)
    const heading = line.match(HEADING)
    if (section) {
      list = { ADDED: change.added, MODIFIED: change.modified, REMOVED: change.removed }[section[1] as "ADDED"]
      current = undefined
    } else if (line.startsWith("## ")) {
      list = undefined
      current = undefined
    } else if (heading && list) {
      current = { id: heading[1], name: heading[2], body: [], removes: [] }
      list.push(current)
    } else if (current) {
      const newCapability = line.match(NEW_CAPABILITY)
      const removes = line.match(REMOVES)
      if (newCapability) current.newCapability = newCapability[1].trim()
      else if (removes) current.removes.push(...entryLines([removes[1]]))
      else current.body.push(line)
    }
  }
  for (const item of [...change.added, ...change.modified, ...change.removed])
    while (item.body.at(-1) === "") item.body.pop()
  return change
}

export function isEmpty({ added, modified, removed }: Change): boolean {
  return added.length + modified.length + removed.length === 0
}

/** Whether `change.md` says that the feature changes no behaviour, so that an empty change is no mistake. */
export function changesNothing(text: string): boolean {
  return /^No behaviour changes\.\s*$/m.test(text)
}

/** The constitution entries a behaviour follows, one per line, and its exceptions. */
export function entryLines(body: string[]): string[] {
  return body.flatMap((line) => {
    const follows = line.match(/^Follows: (.+)$/)
    if (follows) return follows[1].split(",").map((name) => `Follows: ${name.trim()}`)
    return line.startsWith("Exception: ") ? [line.trim()] : []
  })
}

export function codeOf(id: string): string {
  return id.slice(0, id.lastIndexOf("-"))
}

/** The file name of a capability's document, from its name; empty if the name has no letter a-z or digit. */
export function fileSlug(name: string): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
  return slug === "" ? "" : `${slug}.md`
}

/** The new capabilities of a change: code to name and first item. The name may stand on any item of the code. */
export function newCapabilities(change: Change, tree: Doc[]): Map<string, { name: string; first: Item }> {
  const codes = new Set(tree.map((doc) => doc.code))
  const result = new Map<string, { name: string; first: Item }>()
  for (const item of change.added) {
    const code = codeOf(item.id)
    if (codes.has(code)) continue
    const known = result.get(code)
    if (!known) result.set(code, { name: item.newCapability ?? "", first: item })
    else if (!known.name && item.newCapability) known.name = item.newCapability
  }
  return result
}

export function changeProblems(change: Change, tree: Doc[]): string[] {
  const ids = new Set(tree.flatMap((doc) => [...doc.behaviours.map((b) => b.id), ...doc.retired]))
  const live = new Set(tree.flatMap((doc) => doc.behaviours.map((b) => b.id)))
  const problems: string[] = []
  const seen = new Set<string>()
  const sections = [["ADDED", change.added], ["MODIFIED", change.modified], ["REMOVED", change.removed]] as const
  for (const [kind, items] of sections)
    for (const item of items) {
      if (seen.has(item.id)) problems.push(`${kind} ${item.id}: the ID appears more than once in the change`)
      seen.add(item.id)
      if (kind === "ADDED") {
        if (ids.has(item.id)) problems.push(`ADDED ${item.id}: the ID is already used in the tree`)
      } else if (!live.has(item.id)) problems.push(`${kind} ${item.id}: no behaviour with this ID in the tree`)
    }

  for (const item of change.modified) {
    const before = tree.flatMap((doc) => doc.behaviours).find((b) => b.id === item.id)
    const kept = new Set([...entryLines(item.body), ...item.removes])
    for (const line of entryLines(before?.body ?? []))
      if (!kept.has(line)) problems.push(`MODIFIED ${item.id}: lost '${line}'; keep the line, or add 'Removes: ${line}'`)
  }

  const treeFiles = new Set(tree.map((doc) => doc.file))
  const newFiles = new Map<string, string>() // file name to the ID of the first item that names it
  for (const [code, { name, first }] of newCapabilities(change, tree)) {
    if (!name) {
      problems.push(`ADDED ${first.id}: no capability with code ${code} in the tree; add a 'New capability: <name>' line`)
      continue
    }
    const file = fileSlug(name)
    if (!file) problems.push(`ADDED ${first.id}: the capability name '${name}' gives no file name; use a name with letters a-z or digits`)
    else if (treeFiles.has(file)) problems.push(`ADDED ${first.id}: the document ${file} of the new capability '${name}' already exists in the tree`)
    else if (newFiles.has(file)) problems.push(`ADDED ${first.id}: the document ${file} of the new capability '${name}' is also used by ${newFiles.get(file)}`)
    else newFiles.set(file, first.id)
  }
  return problems
}

/** The sections a rendered spec must hold (spec R6), without a spec template. */
export const SPEC_SECTIONS = [
  "Problem and objective",
  "Direction",
  "Rejected alternatives",
  "Changed behaviours",
  "Acceptance criteria",
  "Out of scope",
  "Open questions",
]

/** The sections that every spec template keeps, also under another name or at another place. */
const FIXED_SECTIONS = ["Changed behaviours", "Acceptance criteria", "Out of scope", "Open questions"]

export function missingSpecSections(spec: string, { template }: { template: boolean }): string[] {
  if (template) return missingFixedSections(spec)
  const headings = new Set(spec.split("\n").filter((line) => line.startsWith("## ")).map((line) => line.slice(3).trim()))
  return SPEC_SECTIONS.filter((section) => !headings.has(section))
}

/** A fixed section stands under its own name, or under another one with its marker in the next line that is not empty. */
function missingFixedSections(spec: string): string[] {
  const found = headingsOf(spec).flatMap(({ names }) => names)
  return FIXED_SECTIONS.filter((section) => !found.includes(section.toLowerCase()))
}

/** The headings of a spec with the names they answer to: their own, and the one their marker gives. */
function headingsOf(spec: string): { at: number; level: number; names: string[] }[] {
  // A template that the spec quotes in a code block is not the spec's own text
  const lines = linesOf(spec).map(({ text, inCode }, at) => ({ text: text.trimEnd(), inCode, at })).filter(({ text, inCode }) => !inCode && text.trim() !== "")
  return lines.flatMap(({ text, at }, index) => {
    const [, hashes, heading] = text.match(/^(#{1,6}) +(.+)$/) ?? []
    const marker = lines[index + 1]?.text.match(/^<!-- section: (.+?) -->$/)?.[1]
    return heading ? [{ at, level: hashes.length, names: [heading.toLowerCase(), ...(marker ? [marker] : [])] }] : []
  })
}

/** The lines of one of the fixed sections, without its heading; empty when the spec lacks it. */
export function specSection(spec: string, name: string): string[] {
  const headings = headingsOf(spec)
  const index = headings.findIndex(({ names }) => names.includes(name.toLowerCase()))
  if (index < 0) return []
  const end = headings.slice(index + 1).find(({ level }) => level <= headings[index].level)
  return spec.split("\n").slice(headings[index].at + 1, end?.at)
}
