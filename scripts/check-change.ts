// Usage: node scripts/check-change.ts <feature folder> <docs tree folder> [--template]
// Checks change.md against the docs tree without this feature's own change, and spec.md for the sections of spec R6;
// with --template, when a spec template shapes the spec, only for the four that every template keeps. Prints each problem, exits 1 on any.
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { changeProblems, changesNothing, isEmpty, missingSpecSections, parseChange } from "./change.ts"
import { planMerge, readRecord } from "./merge-record.ts"
import { readTree } from "./tree.ts"

const [feature, tree, option, ...more] = process.argv.slice(2)
if (!feature || !tree || (option !== undefined && option !== "--template") || more.length > 0) {
  console.error("Usage: node scripts/check-change.ts <feature folder> <docs tree folder> [--template]")
  process.exit(2)
}
function problemsOfChange(): string[] {
  const text = readFileSync(join(feature, "change.md"), "utf8")
  const change = parseChange(text)
  if (isEmpty(change) && !changesNothing(text)) return ['change.md: holds no change; write "No behaviour changes." when the module files say so']
  const { docs, rest } = planMerge(change, existsSync(tree) ? readTree(tree) : [], readRecord(feature))
  return changeProblems(rest, docs)
}

const problems = [
  ...(existsSync(join(feature, "change.md")) ? problemsOfChange() : ["change.md: missing"]),
  ...(existsSync(join(feature, "spec.md"))
    ? missingSpecSections(readFileSync(join(feature, "spec.md"), "utf8"), { template: option === "--template" }).map((section) => `spec.md: missing section '${section}'`)
    : ["spec.md: missing"]),
]
for (const problem of problems) console.log(problem)
process.exit(problems.length > 0 ? 1 : 0)
