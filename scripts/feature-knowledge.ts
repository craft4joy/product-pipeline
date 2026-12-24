// Usage: node scripts/feature-knowledge.ts note <feature folder> <normal folder>
//        node scripts/feature-knowledge.ts write <feature folder> <worktree> [--joined "<name>"]...
// `write` puts the terms, rules and rejected candidates of a feature folder into the docs of a worktree (spec GLOS-18, KNOW-26).
// Another feature changed the same one: it prints each such `conflict:`, writes nothing and exits 1; --joined names one
// whose two changes are joined in the feature folder now.
// `note` keeps the text the product had before the feature changed it, read from the last commit of the normal folder.
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { GLOSSARY, holdsItem, type Item, type Knowledge, knowledgeAt, readItems, readKnowledge, RULES, textIn, withItem } from "./knowledge-items.ts"

/** Per term and rule the texts the feature knows: the product's before its change, and those it wrote; null for none. */
type Known = Record<string, (string | null)[]>

const RECORD_FILE = "knowledge-record.json"
const LABEL = { term: "term", rule: "rule", rejected: "rejected candidate" }
const keyOf = ({ kind, name, file }: Item): string => `${kind} ${file ?? name}`

function readKnown(feature: string): Known {
  const file = join(feature, RECORD_FILE)
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}
}

function saveKnown(feature: string, known: Known): void {
  if (Object.keys(known).length > 0) writeFileSync(join(feature, RECORD_FILE), JSON.stringify(known, null, 2) + "\n")
}

function note(feature: string, normal: string): void {
  const known = readKnown(feature)
  const committed = spawnSync("git", ["-C", normal, "rev-parse", "-q", "--verify", "HEAD"]).status === 0
  const product: Knowledge = committed ? knowledgeAt(normal, "HEAD") : { glossary: null, rules: new Map() }
  for (const item of readItems(feature)) if (item.kind !== "rejected") known[keyOf(item)] ??= [textIn(product, item)]
  saveKnown(feature, known)
}

/** Whether the branch holds a text that is neither the product's from before the feature's change nor the feature's own. */
function isConflict(item: Item, inBranch: string | null, known: Known): boolean {
  if (item.kind === "rejected" || inBranch === item.text) return false
  return !(known[keyOf(item)] ?? [null]).includes(inBranch)
}

function describeConflict(item: Item, inBranch: string | null, known: Known): string {
  const first = known[keyOf(item)]?.[0]
  const before = first === undefined ? "(not known)" : (first ?? "(not there)")
  return `conflict: ${LABEL[item.kind]} ${item.name}\nbefore:\n${before}\non the branch:\n${inBranch ?? "(not there)"}\nin the feature folder:\n${item.text ?? "(removed)"}`
}

/** Returns the exit code. */
function write(feature: string, worktree: string, joined: string[]): number {
  const items = readItems(feature)
  const known = readKnown(feature)
  const before = readKnowledge(worktree)
  const conflicts = items.filter((item) => !joined.includes(item.name) && isConflict(item, textIn(before, item), known))
  if (conflicts.length > 0) {
    console.log(conflicts.map((item) => describeConflict(item, textIn(before, item), known)).join("\n\n"))
    return 1
  }

  let after = before
  for (const item of items) {
    const old = textIn(before, item)
    if (item.kind !== "rejected") known[keyOf(item)] = [...new Set([...(known[keyOf(item)] ?? []), old, item.text])]
    if (holdsItem(before, item)) continue
    after = withItem(after, item)
    console.log(`${item.text === null ? "removed" : old === null ? "added" : "changed"} ${LABEL[item.kind]}: ${item.name}`)
  }
  if (after === before) console.log("Nothing to write.")
  else {
    saveFiles(worktree, before, after)
    console.log("Written.")
  }
  saveKnown(feature, known)
  return 0
}

function saveFiles(worktree: string, before: Knowledge, after: Knowledge): void {
  mkdirSync(join(worktree, "docs"), { recursive: true })
  if (after.glossary !== before.glossary) writeFileSync(join(worktree, GLOSSARY), after.glossary!)
  for (const [file, text] of after.rules) {
    if (text === before.rules.get(file)) continue
    mkdirSync(join(worktree, RULES), { recursive: true })
    writeFileSync(join(worktree, RULES, file), text)
  }
  for (const file of before.rules.keys()) if (!after.rules.has(file)) rmSync(join(worktree, RULES, file))
}

const [command, feature, repo, ...rest] = process.argv.slice(2)
const joined = rest.filter((_, index) => index % 2 === 1)
const names = feature && existsSync(feature) ? readItems(feature).map((item) => item.name) : []
const flagsFit = rest.length % 2 === 0 && rest.every((arg, index) => index % 2 === 1 || arg === "--joined") && joined.every((name) => names.includes(name))
const fits = feature && repo && existsSync(feature) && existsSync(repo) && (command === "write" ? flagsFit : command === "note" && rest.length === 0)
if (!fits) {
  console.error('Usage: node scripts/feature-knowledge.ts note <feature folder> <normal folder>\n       node scripts/feature-knowledge.ts write <feature folder> <worktree> [--joined "<name of a term or rule of the feature>"]...')
  process.exit(2)
}
if (command === "note") note(feature, repo)
else process.exitCode = write(feature, repo, joined)
