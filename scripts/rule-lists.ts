import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { followsLines, type RuleEdit } from "./merge-record.ts"
import type { Behaviour, Doc } from "./tree.ts"

const LISTED = /^- (.+?) \(([A-Z]+-\d+)\)([\s\S]*)$/

/**
 * Keeps the `## Generalises` lists of the rules (references/rules-format.md) in line with the merged tree. It puts the lines
 * taken out `earlier` back, then takes out each touched behaviour that is gone or no longer follows the rule, gives the
 * others their name in the tree, and adds those that are missing. `files` holds only the rules whose text differs, `edits` the
 * lines that are taken out now.
 */
export function followRules(tree: Doc[], touchedIds: Set<string>, rulesDir: string, earlier: RuleEdit[]): { files: Map<string, string>; edits: RuleEdit[] } {
  const files = new Map<string, string>()
  const edits: RuleEdit[] = []
  if (!existsSync(rulesDir)) return { files, edits }
  const behaviours = tree.flatMap((doc) => doc.behaviours)
  // A line that was taken out once is judged again, also when its behaviour is not part of the change any more
  const judged = new Set([...touchedIds, ...earlier.map(({ line }) => line.match(LISTED)![2])])

  for (const file of readdirSync(rulesDir).filter((name) => name.endsWith(".md") && name !== "REJECTED.md").sort()) {
    const text = readFileSync(join(rulesDir, file), "utf8")
    const lines = text.split("\n")
    putBack(lines, earlier.filter((edit) => edit.file === file))
    const title = lines.find((line) => line.startsWith("# "))?.slice(2).trim()
    const { start, end } = generalises(lines)
    const next = lines.flatMap((line, index) => {
      const [, name, id, rest] = (index > start && index < end && line.match(LISTED)) || []
      if (!judged.has(id)) return [line]
      const behaviour = behaviours.find((b) => b.id === id && follows(b, title))
      if (behaviour) return [`- ${behaviour.name} (${id})${rest}`]
      edits.push({ file, index, line })
      return []
    })
    addFollowing(next, behaviours.filter((b) => judged.has(b.id) && follows(b, title)))
    if (next.join("\n") !== text) files.set(file, next.join("\n"))
  }
  return { files, edits }
}

/** The lines of the `## Generalises` section: after `start`, before `end`; none without the section. */
function generalises(lines: string[]): { start: number; end: number } {
  const start = lines.findIndex((line) => line.trimEnd() === "## Generalises")
  const next = lines.findIndex((line, index) => index > start && line.startsWith("## "))
  return start < 0 ? { start: 0, end: 0 } : { start, end: next < 0 ? lines.length : next }
}

/** Adds the behaviours the list lacks at its end. A rule made on the spot can have no behaviour: its list is `- None` then. */
function addFollowing(lines: string[], following: Behaviour[]): void {
  const { start, end } = generalises(lines)
  if (end === 0) return
  const section = lines.slice(start + 1, end).filter((line) => line.trim() !== "- None")
  const listed = section.map((line) => line.match(LISTED)?.[2])
  const added = following.filter((b) => !listed.includes(b.id)).map(listLine)
  const last = section.findLastIndex((line) => line.startsWith("- "))
  const onTheSpot = lines.some((line) => line.trimEnd() === "## Comes from")
  if (last < 0 && added.length === 0 && onTheSpot) added.push("- None")
  // Without a list its place is after the empty line under the heading
  section.splice(last < 0 ? 1 : last + 1, 0, ...added)
  lines.splice(start + 1, end - start - 1, ...section)
}

/** A behaviour's line with its added value, or else its reason. */
function listLine({ id, name, body }: Behaviour): string {
  const why = ["Added value: ", "Reason: "].flatMap((start) => body.filter((line) => line.startsWith(start)).map((line) => line.slice(start.length)))[0]
  return `- ${name} (${id})${why ? `: ${why.replace(/\.$/, "")}` : ""}`
}

/** Puts each line back at its old place, unless the list names its behaviour again already. */
function putBack(lines: string[], edits: RuleEdit[]): void {
  for (const { index, line } of edits.toSorted((a, b) => a.index - b.index)) {
    const { start, end } = generalises(lines)
    const section = lines.slice(start + 1, end)
    const id = line.match(LISTED)![2]
    if (end === 0 || section.some((other) => other.match(LISTED)?.[2] === id)) continue
    // The rule was shortened by hand since: after the last line of the list
    const last = start + 1 + section.findLastIndex((other) => other.startsWith("- "))
    lines.splice(index > start && index <= end ? index : Math.max(last, start) + 1, 0, line)
  }
}

/** A rule's name may hold a comma, at which the `Follows:` lines are split; so the names are joined again. */
function follows(behaviour: Behaviour, rule?: string): boolean {
  const names = followsLines(behaviour).map((line) => line.slice("Follows: ".length))
  return `, ${names.join(", ")}, `.includes(`, ${rule}, `)
}
