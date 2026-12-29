import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

/** Format problems of a docs tree (references/docs-tree.md): a directory, or documents by file name. */
export function treeProblems(tree: string | Record<string, string>): string[] {
  const docs =
    typeof tree === "string"
      ? Object.fromEntries(readdirSync(tree).filter((name) => name.endsWith(".md")).sort().map((name) => [name, readFileSync(join(tree, name), "utf8")]))
      : tree
  const problems: string[] = []
  const idOwners = new Map<string, string>()

  for (const [name, text] of Object.entries(docs)) {
    const lines = text.split("\n")
    if (lines.filter((line) => line.startsWith("# ")).length !== 1)
      problems.push(`${name}: must name one capability in a single '# ' heading`)
    const code = lines.find((line) => line.startsWith("Code: "))?.slice("Code: ".length).trim()
    if (!code || !/^[A-Z]+$/.test(code)) {
      problems.push(`${name}: must give its capability code as 'Code: <CAPITALS>'`)
      continue
    }
    for (const line of lines.filter((line) => line.startsWith("### "))) {
      const match = line.match(new RegExp(`^### (${code}-\\d+) (.+)$`))
      if (!match) {
        problems.push(`${name}: behaviour '${line.slice(4)}' has no ID of the form ${code}-<n>`)
        continue
      }
      const owner = idOwners.get(match[1])
      if (owner) problems.push(`${name}: ID ${match[1]} is already used in ${owner}`)
      else idOwners.set(match[1], name)
    }
  }
  return problems
}
