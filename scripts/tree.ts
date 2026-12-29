import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

/** One behaviour: its `### <ID> <name>` heading and the lines under it. */
export type Behaviour = { id: string; name: string; body: string[] }

/** One document of the docs tree (references/docs-tree.md). */
export type Doc = { file: string; capability: string; code: string; head: string[]; behaviours: Behaviour[]; retired: string[] }

const HEADING = /^### ([A-Z]+-\d+) (.+)$/
const RETIRED = /^Retired: (.*)$/

export function parseDoc(file: string, text: string): Doc {
  const lines = text.replace(/\n+$/, "").split("\n")
  const doc: Doc = { file, capability: "", code: "", head: [], behaviours: [], retired: [] }
  let current: Behaviour | undefined
  for (const line of lines) {
    const heading = line.match(HEADING)
    const retired = line.match(RETIRED)
    if (retired) doc.retired.push(...retired[1].split(",").map((id) => id.trim()).filter(Boolean))
    else if (heading) {
      current = { id: heading[1], name: heading[2], body: [] }
      doc.behaviours.push(current)
    } else if (current) current.body.push(line)
    else {
      if (line.startsWith("# ")) doc.capability = line.slice(2).trim()
      if (line.startsWith("Code: ")) doc.code = line.slice(6).trim()
      doc.head.push(line)
    }
  }
  for (const behaviour of doc.behaviours) while (behaviour.body.at(-1) === "") behaviour.body.pop()
  while (doc.head.at(-1) === "") doc.head.pop()
  return doc
}

export function renderDoc(doc: Doc): string {
  const parts = [doc.head.join("\n")]
  for (const behaviour of doc.behaviours) parts.push([`### ${behaviour.id} ${behaviour.name}`, ...behaviour.body].join("\n"))
  if (doc.retired.length > 0) parts.push(`Retired: ${doc.retired.join(", ")}`)
  return parts.join("\n\n") + "\n"
}

/** The documents of a docs tree, from the text of each file by name. */
export function parseTree(files: Record<string, string>): Doc[] {
  return Object.keys(files)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((name) => parseDoc(name, files[name]))
}

export function readTree(dir: string): Doc[] {
  const names = readdirSync(dir).filter((name) => name.endsWith(".md"))
  return parseTree(Object.fromEntries(names.map((name) => [name, readFileSync(join(dir, name), "utf8")])))
}
