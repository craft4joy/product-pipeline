import { existsSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { CONSTITUTION, entriesOf, type Part, PARTS } from "../../scripts/constitution-files.ts"

/** Parts whose entries need no source: they only say how the next work is done. */
const WITHOUT_SOURCE = new Set<Part>(["workflow", "spec-template"])

/** Format problems of the entries of one file (references/constitution-format.md). */
export function entryProblems(file: string, text: string, level: "product" | "global"): string[] {
  const part = (Object.keys(PARTS) as Part[]).find((part) => PARTS[part].file === file)
  if (!part) return [`${file}: no file of a constitution`]
  const { groups } = PARTS[part]
  return entriesOf(new Map([[file, Buffer.from(text)]]), part).flatMap(({ name, group, statement, sections }) => {
    const { "Comes from": origins, Generalises: behaviours, Exceptions: exceptions } = sections
    const problems: string[] = []
    if (groups && !groups.includes(group ?? "")) problems.push("it stands under no heading of this part")
    if (statement === "") problems.push("the statement is missing")
    if (level === "global") {
      if (behaviours.length > 0) problems.push('a global entry has no "Generalises"')
      if (exceptions.length > 0) problems.push('a global entry has no "Exceptions"')
      for (const origin of origins) if (/\(F-\d+\)/.test(origin)) problems.push(`a global entry names no feature: ${origin}`)
    }
    for (const behaviour of behaviours) if (!/^[^(]+ \([A-Z]+-\d+\)/.test(behaviour)) problems.push(`name each behaviour, as '<name> (<ID>)': ${behaviour}`)
    if (!WITHOUT_SOURCE.has(part) && origins.length === 0 && behaviours.length < 2)
      problems.push(`without "Comes from" it generalises at least two behaviours, found ${behaviours.length}`)
    return problems.map((problem) => `${file}: ${name}: ${problem}`)
  })
}

const ROOT = join(import.meta.dirname, "..", "..")

/** The path of this repo's glossary, in the new structure or, where that is missing, in the old one. */
export function ownGlossary(): string {
  const file = join(ROOT, CONSTITUTION, PARTS.glossary.file)
  return existsSync(file) ? file : join(ROOT, "docs", "GLOSSARY.md")
}

/** The paths of the files that hold this repo's own entries, in the new structure or, where that is missing, in the old one. */
export function ownEntryFiles(): string[] {
  const rules = join(ROOT, "docs", "rules")
  if (!existsSync(join(ROOT, CONSTITUTION)))
    return existsSync(rules) ? readdirSync(rules).filter((file) => file.endsWith(".md") && file !== "REJECTED.md").map((file) => join(rules, file)) : []
  return (Object.keys(PARTS) as Part[])
    .filter((part) => part !== "design-system" && part !== "glossary")
    .map((part) => join(ROOT, CONSTITUTION, PARTS[part].file))
    .filter((file) => existsSync(file))
}
