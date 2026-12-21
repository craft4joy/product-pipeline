// Usage: node scripts/merge-change.ts <feature folder> <docs tree folder>
// Merges the feature's change.md into the docs tree mechanically (spec R10). Writes nothing if the change has problems.
import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { type Change, changeProblems, codeOf, parseChange } from "./change.ts"
import { type Doc, readTree, renderDoc } from "./tree.ts"

function slug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}

export function mergeChange(change: Change, treeDir: string): void {
  const tree = readTree(treeDir)
  const problems = changeProblems(change, tree)
  if (problems.length > 0) throw new Error(`The change was not merged:\n${problems.join("\n")}`)

  const touched = new Set<Doc>()
  const docOfId = (id: string) => tree.find((doc) => doc.behaviours.some((b) => b.id === id))!

  for (const item of change.modified) {
    const doc = docOfId(item.id)
    doc.behaviours = doc.behaviours.map((b) => (b.id === item.id ? { id: item.id, name: item.name, body: item.body } : b))
    touched.add(doc)
  }
  for (const item of change.removed) {
    const doc = docOfId(item.id)
    doc.behaviours = doc.behaviours.filter((b) => b.id !== item.id)
    doc.retired.push(item.id)
    touched.add(doc)
  }
  for (const item of change.added) {
    let doc = tree.find((d) => d.code === codeOf(item.id))
    if (!doc) {
      const capability = item.newCapability!
      doc = { file: `${slug(capability)}.md`, capability, code: codeOf(item.id), head: [`# ${capability}`, "", `Code: ${codeOf(item.id)}`], behaviours: [], retired: [] }
      tree.push(doc)
    }
    doc.behaviours.push({ id: item.id, name: item.name, body: item.body })
    touched.add(doc)
  }
  for (const doc of touched) writeFileSync(join(treeDir, doc.file), renderDoc(doc))
}

if (import.meta.main) {
  const [feature, tree] = process.argv.slice(2)
  if (!feature || !tree) {
    console.error("Usage: node scripts/merge-change.ts <feature folder> <docs tree folder>")
    process.exit(2)
  }
  try {
    mergeChange(parseChange(readFileSync(join(feature, "change.md"), "utf8")), tree)
    console.log("Merged.")
  } catch (error) {
    console.error((error as Error).message)
    process.exit(1)
  }
}
