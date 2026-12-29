import { type Entry, entriesOf, type Files, type Part, PARTS, readFolder, withEntry } from "./constitution-files.ts"
import { type EntryEdit, followsLines } from "./merge-record.ts"
import type { Behaviour, Doc } from "./tree.ts"

const LISTED = /^(.+?) \(([A-Z]+-\d+)\)([\s\S]*)$/

const idOf = (line: string): string | undefined => line.match(LISTED)?.[2]

/**
 * Keeps the `Generalises` lists of the product's constitution entries in line with the merged tree. It puts the lines
 * taken out `earlier` back, then takes out each touched behaviour that is gone or no longer follows the entry, gives the
 * others their name in the tree, and adds those that are missing. `files` holds only the files whose text differs, `edits` the
 * lines that are taken out now. A global entry has no list, so a behaviour that follows one changes nothing here.
 */
export function followEntries(tree: Doc[], touchedIds: Set<string>, constitutionDir: string, earlier: EntryEdit[]): { files: Files; edits: EntryEdit[] } {
  const behaviours = tree.flatMap((doc) => doc.behaviours)
  // A line that was taken out once is judged again, also when its behaviour is not part of the change any more
  const judged = new Set([...touchedIds, ...earlier.flatMap(({ line }) => idOf(line) ?? [])])
  const before = readFolder(constitutionDir)
  const edits: EntryEdit[] = []
  let files = before

  for (const entry of (Object.keys(PARTS) as Part[]).flatMap((part) => entriesOf(before, part))) {
    const { part, name, sections } = entry
    const list = withPutBack(sections.Generalises, earlier.filter((edit) => edit.part === part && edit.name === name))
    const following = behaviours.filter((b) => judged.has(b.id) && follows(b, name))
    const next = list.flatMap((line, index) => {
      const [, , id, rest] = line.match(LISTED) ?? []
      if (id === undefined || !judged.has(id)) return [line]
      const behaviour = following.find((b) => b.id === id)
      if (behaviour) return [`${behaviour.name} (${id})${rest}`]
      edits.push({ part, name, index, line })
      return []
    })
    const listed = next.map(idOf)
    next.push(...following.filter((b) => !listed.includes(b.id)).map(listLine))
    if (next.join("\n") !== sections.Generalises.join("\n")) files = withEntry(files, withList(entry, next))
  }
  return { files: new Map([...files].filter(([path, content]) => content !== before.get(path))), edits }
}

const withList = (entry: Entry, list: string[]): Entry => ({ ...entry, sections: { ...entry.sections, Generalises: list } })

/** A behaviour's line with its added value, or else its reason. */
function listLine({ id, name, body }: Behaviour): string {
  const why = ["Added value: ", "Reason: "].flatMap((start) => body.filter((line) => line.startsWith(start)).map((line) => line.slice(start.length)))[0]
  return `${name} (${id})${why ? `: ${why.replace(/\.$/, "")}` : ""}`
}

/** The list with each line back at its old place, unless it names the behaviour again already. */
function withPutBack(list: string[], edits: EntryEdit[]): string[] {
  const result = [...list]
  for (const { index, line } of edits.toSorted((a, b) => a.index - b.index))
    // A list that was shortened by hand since gets the line at its end
    if (!result.some((other) => idOf(other) === idOf(line))) result.splice(index, 0, line)
  return result
}

/** An entry's name may hold a comma, at which the `Follows:` lines are split; so the names are joined again. */
function follows(behaviour: Behaviour, entry: string): boolean {
  const names = followsLines(behaviour).map((line) => line.slice("Follows: ".length))
  return `, ${names.join(", ")}, `.includes(`, ${entry}, `)
}
