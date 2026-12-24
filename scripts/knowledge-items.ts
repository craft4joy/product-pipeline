// The terms, rules and rejected candidates a feature holds in its folder (references/feature-knowledge.md), and how the
// product's glossary and rules hold them. Writes no file.
import { execFileSync } from "node:child_process"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

export const GLOSSARY = "docs/GLOSSARY.md"
export const RULES = "docs/rules"
const REJECTED = "REJECTED.md"

/**
 * One term, rule or rejected candidate of a feature. `text` is what is compared, null when it goes. For a rule that is its
 * name, its statement and where it comes from: its lists belong to the docs tree. `whole` is a rule's or a rejected
 * candidate's text for a place that has none yet, `file` a rule's file, `section` the heading a term stands under.
 */
export type Item = { kind: "term" | "rule" | "rejected"; name: string; file?: string; text: string | null; section?: string; whole?: string }

export const LABEL = { term: "term", rule: "rule", rejected: "rejected candidate" }

/** The product's glossary, and each file of its rules folder by name. */
export type Knowledge = { glossary: string | null; rules: Map<string, string> }

/** Per term and rule the texts the feature knows: the product's before its change, and those it wrote; null for none. */
export type Known = Record<string, (string | null)[]>

export const RECORD_FILE = "knowledge-record.json"
export const keyOf = ({ kind, name, file }: Item): string => `${kind} ${file ?? name}`

export function readKnown(feature: string): Known {
  const file = join(feature, RECORD_FILE)
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}
}

const REMOVED_TERM = /^removed: \*\*(.+)\*\*$/
const CANDIDATE = /^- (.+?)(?: \(\d{4}-\d{2}-\d{2}\))?$/
const REMOVED_CANDIDATE = /^removed: (.+)$/

const plain = (text: string): string => text.replaceAll("\r\n", "\n")
/** Line ends and space at the end of a line or of the text do not count. */
const settled = (text: string): string => plain(text).split("\n").map((line) => line.trimEnd()).join("\n").trim()

type Entry = { term: string; text: string; start: number; end: number }

/** The entries of a glossary: from the bold term to the next empty line, heading, term or `removed:` line. */
function entries(glossary: string): Entry[] {
  const found = glossary.matchAll(/^\*\*(.+?)\*\*:.*(?:\n(?!\s*$|#|\*\*.+?\*\*:|removed: \*\*).*)*/gm)
  return [...found].map((match) => ({ term: match[1], text: settled(match[0]), start: match.index, end: match.index + match[0].length }))
}

/** A rule's name and statement, and its `## ` sections, each with its heading. */
function ruleParts(text: string): { head: string; sections: string[] } {
  const [head, ...sections] = plain(text).split(/^(?=## )/m)
  return { head, sections }
}
const isOrigin = (section: string): boolean => section.split("\n")[0].trim() === "## Comes from"
function ruleText(text: string): string {
  const { head, sections } = ruleParts(text)
  return settled([head.trim(), ...sections.filter(isOrigin)].join("\n\n"))
}

export function readItems(feature: string): Item[] {
  const terms = join(feature, "terms.md")
  const rules = join(feature, "rules")
  const files = existsSync(rules) ? readdirSync(rules).filter((name) => name.endsWith(".md")).sort() : []
  return [
    ...(existsSync(terms) ? termItems(plain(readFileSync(terms, "utf8"))) : []),
    ...files.flatMap((file) => {
      const text = plain(readFileSync(join(rules, file), "utf8"))
      return file === REJECTED ? candidateItems(text) : [ruleItem(file, text)]
    }),
  ]
}

function termItems(text: string): Item[] {
  const headings = [...text.matchAll(/^## (.+)$/gm)]
  const added = entries(text).map(({ term, text, start }): Item => {
    const section = headings.findLast((heading) => heading.index < start)?.[1].trim()
    return { kind: "term", name: term, text, ...(section && { section }) }
  })
  const removed = text.split("\n").flatMap((line): Item[] => {
    const name = line.trim().match(REMOVED_TERM)?.[1]
    return name ? [{ kind: "term", name, text: null }] : []
  })
  return [...added, ...removed]
}

function candidateItems(text: string): Item[] {
  return text.split("\n").flatMap((line): Item[] => {
    const added = line.trim().match(CANDIDATE)?.[1]
    if (added) return [{ kind: "rejected", name: added, text: added, whole: line.trim() }]
    const removed = line.trim().match(REMOVED_CANDIDATE)?.[1]
    return removed ? [{ kind: "rejected", name: removed, text: null }] : []
  })
}

function ruleItem(file: string, text: string): Item {
  const name = text.match(/^# (.+)$/m)?.[1].trim() ?? file
  const statement = settled(ruleParts(text).head).split("\n").slice(1).join("\n").trim()
  const gone = /^(Removed\.|Replaced by: .+)$/.test(statement)
  return { kind: "rule", name, file, text: gone ? null : ruleText(text), whole: text }
}

export function readKnowledge(repo: string): Knowledge {
  const glossary = join(repo, GLOSSARY)
  const rules = join(repo, RULES)
  const files = existsSync(rules) ? readdirSync(rules).filter((name) => name.endsWith(".md")) : []
  return {
    glossary: existsSync(glossary) ? readFileSync(glossary, "utf8") : null,
    rules: new Map(files.map((file) => [file, readFileSync(join(rules, file), "utf8")])),
  }
}

/** The knowledge as a commit holds it. Nothing is checked out. */
export function knowledgeAt(repo: string, commit: string): Knowledge {
  const git = (...args: string[]) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", stdio: "pipe", maxBuffer: 64 * 1024 * 1024 })
  const paths = git("ls-tree", "-z", "--name-only", commit, GLOSSARY, `${RULES}/`).split("\0").filter((path) => path.endsWith(".md"))
  const texts = new Map(paths.map((path) => [path, git("show", `${commit}:${path}`)]))
  return {
    glossary: texts.get(GLOSSARY) ?? null,
    rules: new Map([...texts].filter(([path]) => path !== GLOSSARY).map(([path, text]) => [path.slice(RULES.length + 1), text])),
  }
}

/** What the product holds for the item, in the form of the item's text; null when it is not there. */
export function textIn(knowledge: Knowledge, item: Item): string | null {
  if (item.kind === "term") return entries(plain(knowledge.glossary ?? "")).find(({ term }) => term === item.name)?.text ?? null
  if (item.kind === "rejected") {
    const lines = plain(knowledge.rules.get(REJECTED) ?? "").split("\n")
    return lines.some((line) => line.trim().match(CANDIDATE)?.[1] === item.name) ? item.name : null
  }
  const rule = knowledge.rules.get(item.file!)
  return rule === undefined ? null : ruleText(rule)
}

export function holdsItem(knowledge: Knowledge, item: Item): boolean {
  return textIn(knowledge, item) === item.text
}

/** The knowledge with the item as the feature has it; the rest stays byte for byte. */
export function withItem(knowledge: Knowledge, item: Item): Knowledge {
  if (item.kind === "term") return { ...knowledge, glossary: inOwnLineEnds(knowledge.glossary ?? "# Glossary\n", (text) => withTerm(text, item)) }
  const rules = new Map(knowledge.rules)
  const file = item.file ?? REJECTED
  const old = rules.get(file)
  if (item.kind === "rejected") rules.set(file, inOwnLineEnds(old ?? "# Rejected rule candidates\n", (text) => withCandidate(text, item)))
  else if (item.text === null) rules.delete(file)
  else if (old === undefined) rules.set(file, item.whole!)
  else rules.set(file, inOwnLineEnds(old, (text) => withRule(text, item)))
  return { ...knowledge, rules }
}

function inOwnLineEnds(text: string, change: (text: string) => string): string {
  const next = change(plain(text))
  return text.includes("\r\n") ? next.replaceAll("\n", "\r\n") : next
}

function withTerm(glossary: string, { name, text, section }: Item): string {
  const old = entries(glossary).find(({ term }) => term === name)
  if (old && text !== null) return glossary.slice(0, old.start) + text + glossary.slice(old.end)
  if (old) return glossary.slice(0, old.start) + glossary.slice(old.end).replace(/^\n+/, "")
  if (text === null) return glossary
  const headings = [...glossary.matchAll(/^## (.+)$/gm)]
  const place = headings.findIndex((heading) => heading[1].trim() === section)
  if (section && place < 0) return `${glossary.trimEnd()}\n\n## ${section}\n\n${text}\n`
  const end = place < 0 ? glossary.length : (headings[place + 1]?.index ?? glossary.length)
  const rest = glossary.slice(end)
  return `${glossary.slice(0, end).trimEnd()}\n\n${text}\n${rest && `\n${rest}`}`
}

function withRule(old: string, item: Item): string {
  const now = ruleParts(item.whole!)
  const lists = ruleParts(old).sections.filter((section) => !isOrigin(section))
  return [now.head, ...now.sections.filter(isOrigin), ...lists].map((part) => part.trimEnd()).join("\n\n") + "\n"
}

function withCandidate(rejected: string, { name, text, whole }: Item): string {
  if (text === null) return rejected.split("\n").filter((line) => line.trim().match(CANDIDATE)?.[1] !== name).join("\n")
  const lines = rejected.trimEnd()
  return `${lines}\n${lines.split("\n").at(-1)!.startsWith("- ") ? "" : "\n"}${whole}\n`
}
