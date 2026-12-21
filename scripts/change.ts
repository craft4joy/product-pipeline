import type { Behaviour, Doc } from "./tree.ts"

/** One item of a change: a behaviour, plus the name of a new capability for an ADDED item with a new code. */
export type Item = Behaviour & { newCapability?: string }

export type Change = { added: Item[]; modified: Item[]; removed: Item[] }

const SECTION = /^## (ADDED|MODIFIED|REMOVED)\s*$/
const HEADING = /^### ([A-Z]+-\d+) (.+)$/
const NEW_CAPABILITY = /^New capability: (.+)$/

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
      current = { id: heading[1], name: heading[2], body: [] }
      list.push(current)
    } else if (current) {
      const newCapability = line.match(NEW_CAPABILITY)
      if (newCapability) current.newCapability = newCapability[1].trim()
      else current.body.push(line)
    }
  }
  for (const item of [...change.added, ...change.modified, ...change.removed])
    while (item.body.at(-1) === "") item.body.pop()
  return change
}

export function codeOf(id: string): string {
  return id.slice(0, id.lastIndexOf("-"))
}

export function changeProblems(change: Change, tree: Doc[]): string[] {
  const ids = new Set(tree.flatMap((doc) => [...doc.behaviours.map((b) => b.id), ...doc.retired]))
  const live = new Set(tree.flatMap((doc) => doc.behaviours.map((b) => b.id)))
  const codes = new Set(tree.map((doc) => doc.code))
  const problems: string[] = []
  for (const item of change.added) {
    if (ids.has(item.id)) problems.push(`ADDED ${item.id}: the ID is already used in the tree`)
    else if (!codes.has(codeOf(item.id)) && !item.newCapability)
      problems.push(`ADDED ${item.id}: no capability with code ${codeOf(item.id)} in the tree; add a 'New capability: <name>' line`)
  }
  for (const [kind, items] of [["MODIFIED", change.modified], ["REMOVED", change.removed]] as const)
    for (const item of items) if (!live.has(item.id)) problems.push(`${kind} ${item.id}: no behaviour with this ID in the tree`)
  return problems
}

/** The sections a rendered spec must hold (spec R6). */
export const SPEC_SECTIONS = [
  "Problem and objective",
  "Direction",
  "Rejected alternatives",
  "Changed behaviours",
  "Acceptance criteria",
  "Not doing",
  "Open questions",
]

export function missingSpecSections(spec: string): string[] {
  const headings = new Set(spec.split("\n").filter((line) => line.startsWith("## ")).map((line) => line.slice(3).trim()))
  return SPEC_SECTIONS.filter((section) => !headings.has(section))
}
