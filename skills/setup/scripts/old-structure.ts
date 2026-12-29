// The structure from before the constitution: `docs/rules/` and `docs/GLOSSARY.md` in the docs home, `terms.md`, `rules/`
// and `knowledge-record.json` in a feature folder. How it is read, and what its texts become. Writes no file.
//
// A rule file holds `# <name>`, the statement, and the lists `## Comes from`, `## Generalises` and `## Exceptions`. For a
// rule that goes, a feature's file holds `Removed.` or `Replaced by: <name>` in place of all that. Any other form is an
// error with the file's name: what is not understood can't be moved without a loss.
import { isDeepStrictEqual } from "node:util"
import { type Entry, entriesOf, type Files, lineEndOf, linesOf, type Part, PARTS, removedOf, settled, termsOf, withEntry, withTerm } from "../../../scripts/constitution-files.ts"
import { type ConstitutionRecord, itemsIn, textIn } from "../../../scripts/constitution-items.ts"
import type { EntryEdit, MergeRecord } from "../../../scripts/merge-record.ts"

const GLOSSARY = "GLOSSARY.md"
const REJECTED = "REJECTED.md"
const RULES = "rules/"
export const NEW = "constitution/"

// Reading

/** `gone`: the feature takes it out, `by` is the name of the rule in its place. */
export type Rule = { name: string; statement: string; lists: Entry["sections"]; gone?: { by?: string } }

/** The text of a file; one that is not UTF-8 would be damaged by a change. */
export function textOf(content: Buffer, where: string): string {
  const text = content.toString()
  if (!Buffer.from(text).equals(content)) throw new Error(`${where} can't be read: it is not UTF-8`)
  return text
}

export function ruleIn(content: string, where: string): Rule {
  const unknown = (why: string) => new Error(`${where} can't be read as a rule: ${why}`)
  const text = content.replace(/^\uFEFF/, "")
  if (linesOf(`${text}\n\nend`).at(-1)!.inCode) throw unknown("a code block is not closed")
  const lines = linesOf(text)
  const headingIn = (line: (typeof lines)[number]) => (line.inCode ? undefined : line.text.match(/^(#{1,6}) +(\S.*?)\s*$/))
  const first = lines.findIndex((line) => line.text.trim() !== "")
  const title = first < 0 ? null : headingIn(lines[first])
  if (title?.[1] !== "#") throw unknown("it does not start with `# <name>`")

  const lists: Rule["lists"] = { "Comes from": [], Generalises: [], Exceptions: [] }
  const head: string[] = []
  const sections = new Map<string, string[][]>()
  let list: string[][] | undefined
  for (const line of lines.slice(first + 1)) {
    const heading = headingIn(line)
    if (heading) {
      const [, marks, name] = heading
      if (marks !== "##" || !Object.hasOwn(lists, name)) throw unknown(`the heading "${line.text.trim()}" is not known`)
      if (sections.has(name)) throw unknown(`"${name}" stands there twice`)
      sections.set(name, (list = []))
    } else if (!list) head.push(line.text)
    else if (!line.inCode && line.text.startsWith("- ")) list.push([line.text.slice(2)])
    else if (list.length > 0) list.at(-1)!.push(line.text)
    else if (line.text.trim() !== "" && !NONE.test(line.text.trim())) throw unknown(`no list item, but it stands where only a list can: ${line.text.trim()}`)
  }
  for (const [name, items] of sections) lists[name as keyof Rule["lists"]] = items.map((item) => settled(item.join("\n"))).filter((item) => !NONE.test(item))

  const statement = settled(head.join("\n"))
  const gone = statement.match(/^(?:Removed\.|Replaced by: (.+))$/)
  return { name: title[2], statement, lists, ...(gone && { gone: { ...(gone[1] && { by: gone[1].trim() }) } }) }
}

const NONE = /^none\.?$/i

const nameOf = (path: string): string => path.slice(path.lastIndexOf("/") + 1)
/** What the old structure holds. A hidden file, such as the one a file manager leaves, is none of it. */
const isOld = (path: string): boolean => path === GLOSSARY || (path.startsWith(RULES) && !nameOf(path).startsWith("."))
export const hasOld = (docs: Files): boolean => [...docs.keys()].some(isOld)

/** The rules by the name of their file, without `.md`. */
export function rulesIn(docs: Files, where: string): Map<string, Rule> {
  const paths = [...docs.keys()].filter((path) => path.startsWith(RULES) && isOld(path) && path !== RULES + REJECTED).sort()
  return new Map(paths.map((path) => {
    const id = path.slice(RULES.length)
    if (!/^[^/]+\.md$/.test(id)) throw new Error(`${where}${path} can't be read: it is no rule file`)
    return [id.slice(0, -".md".length), ruleIn(textOf(docs.get(path)!, where + path), where + path)]
  }))
}

/** A feature's old files as if they lay in `docs/`, its constitution for the product next to them. */
export function asDocs(feature: Files): Files {
  const docs: Files = new Map()
  for (const [path, content] of feature) {
    if (path === "terms.md") docs.set(GLOSSARY, content)
    else if (path.startsWith(RULES)) docs.set(path, content)
    else if (path.startsWith(`${NEW}product/`)) docs.set(NEW + path.slice(`${NEW}product/`.length), content)
  }
  return docs
}

// Names

const LINE = String.raw`(?:^|· )(?:Removes: )?`
const FOLLOWS = new RegExp(String.raw`${LINE}Follows: (?:.*, )?$`)
const EXCEPTION = new RegExp(String.raw`${LINE}Exception: $`)
const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** `at`: where the old name stands. */
type Place = { at: number; name: string }
/** `rename` puts the new names in a text. `left` finds the old names that are still in one and that somebody has to look at. */
export type Renaming = { rename: (text: string) => string; left: (text: string) => Place[] }

/** `own`: the name of a behaviour or a term. `unclear`: it can be a rule's name or ordinary text. */
type Meaning = "own" | "rule" | "unclear"

function meaningOf(text: string, { at, name }: Place, isStaying: boolean): Meaning {
  const before = text.slice(text.lastIndexOf("\n", at - 1) + 1, at)
  const after = text.slice(at + name.length).split(/\r?\n/, 1)[0]
  if (/(?:^|[^\p{L}])[A-Z]+-\d+ $/u.test(before) || /^ \((?!F-)[A-Z]+-\d+\)/.test(after)) return "own"
  if (isStaying && /^\s*\*\*$/.test(before) && after.startsWith("**:")) return "own"
  const isInRuleLine = (FOLLOWS.test(before) && /^(?:, | · | — |\s*$)/.test(after))
    || (EXCEPTION.test(before) && /^(?:: |\s*$)/.test(after))
    || (/\brules? ["“]$/i.test(before) && /^["”]/.test(after))
  if (isInRuleLine) return "rule"
  if (isStaying) return "unclear"
  const isMarked = /(?:["“„«'‘`]|\*\*)$/.test(before) && /^[.,;:!?]?(?:["”“»'’`]|\*\*)/.test(after)
  return isMarked || name.split(/\s+/).length > 2 ? "rule" : "unclear"
}

/**
 * Puts the new names in place of the old ones, all in one go, so that two names can change places. A name of one or two
 * words can also be ordinary text: it is changed only in the lines that name rules, and in quotes, bold and backticks.
 * `staying` are the names of behaviours and terms: one that holds a rule's name is found as a whole. One that is the same
 * as a rule's name is changed only in the lines that name rules, and after the word "rule".
 */
export function renaming(names: Map<string, string>, staying: string[] = []): Renaming {
  const changed = [...names].filter(([old, now]) => old !== now)
  if (changed.length === 0) return { rename: (text) => text, left: () => [] }
  const stays = new Set(staying.filter((name) => changed.some(([old]) => name.includes(old))))
  const news = new Set(names.values())
  // a new name that holds an old one is found as a whole, and stays
  const all = [...new Set([...names.keys(), ...news, ...stays])].sort((a, b) => b.length - a.length)
  const any = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:${all.map((name) => (stays.has(name) ? anyNumber(name) : escaped(name))).join("|")})(?![\p{L}\p{N}])`, "gu")
  const isOld = (name: string) => names.has(name) && names.get(name) !== name
  const meaning = (text: string, place: Place) => meaningOf(text, place, stays.has(place.name))
  return {
    rename: (text) => text.replace(any, (name: string, at: number) => (isOld(name) && meaning(text, { at, name }) === "rule" ? names.get(name)! : name)),
    left: (text) => [...text.matchAll(any)].map(({ 0: name, index: at }) => ({ at, name })).filter((place) => {
      if (!isOld(place.name)) return false
      const found = meaning(text, place)
      // a name that is also the new one of another rule is right where a rule is meant
      return found === "unclear" || (found === "rule" && !news.has(place.name))
    }),
  }
}

/** A term also stands in the plural. */
const anyNumber = (name: string): string => (name.endsWith("y") ? `${escaped(name.slice(0, -1))}(?:y|ies)` : `${escaped(name)}(?:e?s)?`)

/** The old names left in a file, each as `<line number>: <name>`. Names of entries and the PM's words stay as they are. */
export function leftIn(path: string, text: string, { left }: Pick<Renaming, "left">): string[] {
  const kept = /(?:^|\/)(?:rules|constitution)\//.test(path) && nameOf(path) !== GLOSSARY ? keptLines(text) : []
  const found = left(text).map(({ at, name }) => ({ line: text.slice(0, at).split("\n").length, name })).filter(({ line }) => !kept[line - 1])
  return [...new Set(found.map(({ line, name }) => `${line}: ${name}`))]
}

/** Per line of a rule or a part whether it is a heading or stands under `Comes from`: the PM's words are not changed. */
function keptLines(text: string): boolean[] {
  let isKept = false
  return linesOf(text).map((line) => {
    const isHeading = !line.inCode && /^#{1,4} /.test(line.text)
    if (isHeading) isKept = /^#{2,4} +Comes from\s*$/.test(line.text)
    return isHeading || isKept
  })
}

/** The behaviours a text names with their ID: in a heading, or in quotes, bold or backticks. */
export function behavioursNamedIn(text: string): string[] {
  const id = String.raw`(?!F-)[A-Z]+-\d+`
  const forms = [String.raw`^#{1,6} +${id} (.+?)\s*$`, String.raw`^#{1,6} +(.+?) \(${id}\)`, String.raw`["“]([^"“”\n]+)["”] \(${id}\)`, String.raw`\*\*([^*\n]+)\*\* \(${id}\)`, "`([^`\\n]+)`" + String.raw` \(${id}\)`]
  return forms.flatMap((form) => [...text.matchAll(new RegExp(form, "gm"))].map(([, name]) => name))
}

/** The `Follows:` and `Exception:` of a text that name none of `live` once they have their new names, each as `<line number>: <text>`. */
export function danglingIn(text: string, live: string[], rename: (text: string) => string): string[] {
  const names = live.toSorted((a, b) => b.length - a.length)
  const allNamed = (list: string) => names.reduce((rest, name) => rest.replaceAll(`, ${name}, `, ", ").replaceAll(`, ${name}, `, ", "), `, ${list.trim()}, `) === ", "
  const isNamed = (kind: string, value: string) => (kind === "Follows" ? allNamed(value) : names.some((name) => `${value.trim()}: `.startsWith(`${name}: `)))
  const isDangling = (kind: string, value: string) => !isNamed(kind, rename(`${kind}: ${value}`).slice(`${kind}: `.length))
  return linesOf(text).flatMap((line, index) => {
    if (line.inCode) return []
    const found = [...line.text.matchAll(new RegExp(String.raw`${LINE}(Follows|Exception): (.+?)(?= · |\s*$)`, "g"))]
    // in a module file, who decided it can stand behind the name
    return found.filter(([, kind, value]) => isDangling(kind, value) && isDangling(kind, value.split(" — ")[0])).map(([, kind, value]) => `${index + 1}: ${kind}: ${value.trim()}`)
  })
}

// The new texts

/** What the plan makes of a rule: `rule` as it was, and where it goes. */
export type Target = { rule: Rule; part: Part; group?: string; name: string; statement?: string; once?: boolean }

/**
 * The rules by the name of their file. `own`: the feature's, without those it takes out. A rule in neither goes with the
 * move: the feature took it out, or the product did since.
 */
export type Move = Renaming & { own: Map<string, Target>; product: Map<string, Target> }

const targetsOf = ({ own, product }: Move, id: string): Target[] => [own.get(id), product.get(id)].filter((target) => target !== undefined)

/** The entry a rule becomes, also one with an earlier text than those of the plan. */
function entryOf(rule: Rule, targets: Target[], rename: Move["rename"]): Entry {
  const [first] = targets
  const worded = targets.find((target) => target.rule.statement === rule.statement)
  const named = targets.find((target) => target.rule.name === rule.name)
  const { "Comes from": origins, Generalises, Exceptions } = rule.lists
  return {
    part: first.part,
    name: named?.name ?? rule.name,
    ...(first.group && { group: first.group }),
    statement: settled(worded?.statement ?? rename(rule.statement)),
    once: first.once === true,
    overrules: [],
    sections: { "Comes from": origins, Generalises: Generalises.map(rename), Exceptions: Exceptions.map(rename) },
  }
}

const entryIn = (files: Files, { part, name }: Pick<Entry, "part" | "name">): Entry | undefined => entriesOf(files, part).find((entry) => entry.name === name)

/** The files with the entry. It is read again, so that nothing of it can get lost without a word. */
export function withMoved(files: Files, entry: Entry, where: string): Files {
  const held = entryIn(files, entry)
  if (held) {
    if (isDeepStrictEqual(held, entry)) return files
    throw new Error(`${where} can't be moved: the constitution has another entry "${entry.name}" already`)
  }
  const next = withEntry(files, entry)
  if (!isDeepStrictEqual(entryIn(next, entry), entry)) throw new Error(`${where} can't be moved: a line of it means something else in the constitution's form`)
  return next
}

/** What `docs/` holds after the move. Files of neither structure stay. `isFolder`: a feature's, which also says what goes. */
export function movedDocs(docs: Files, move: Move, where: string, { isFolder = false } = {}): Files {
  const { rename } = move
  const glossaryFile = where + (isFolder ? "terms.md" : GLOSSARY)
  const files = new Map([...docs].filter(([path]) => !isOld(path)))
  for (const [path, content] of files) {
    if (/^behaviour\/[^/]+\.md$/.test(path)) files.set(path, Buffer.from(rename(textOf(content, where + path))))
    else if (/^constitution\/[A-Z_]+\.md$/.test(path) && nameOf(path) !== REJECTED) files.set(path, Buffer.from(renamedEntries(textOf(content, where + path), rename)))
  }
  let held: Files = new Map([...files].filter(([path]) => path.startsWith(NEW)).map(([path, content]) => [path.slice(NEW.length), content]))

  const glossary = docs.get(GLOSSARY)
  if (glossary) held = withGlossary(held, rename(withTitle(textOf(glossary, glossaryFile), "Terms", "Glossary")), glossaryFile)
  const entries: [Entry, string][] = []
  const removed: [Part, string][] = []
  for (const [id, rule] of rulesIn(docs, where)) {
    const from = `${where}${RULES}${id}.md`
    const [own, product] = [move.own.get(id), move.product.get(id)]
    const goes = ({ part, name }: Target, now?: string) => removed.push([part, `removed: **${name}**${now ? ` — replaced by **${now}**` : ""}`])
    if (rule.gone && !isFolder) throw new Error(`${from} can't be read as a rule: it has no statement`)
    if (rule.gone) {
      const now = rule.gone.by && newNameOf(rule.gone.by, move, from)
      if (product) goes(product, now)
      continue
    }
    const targets = targetsOf(move, id)
    if (targets.length === 0) continue
    // the feature changed the name once more since it wrote the rule onto the branch
    const isOutdated = own && targets.every((target) => target.rule.name !== rule.name)
    const entry = entryOf(isOutdated ? { ...own.rule, lists: { ...rule.lists, "Comes from": own.rule.lists["Comes from"] } } : rule, targets, rename)
    entries.push([entry, from])
    // the feature's rule stands in the file of the product's under another name
    if (isFolder && product && product.name !== entry.name) goes(product, entry.name)
  }
  for (const [entry, from] of entries) held = withMoved(held, entry, from)
  for (const [entry, from] of entries) if (!isDeepStrictEqual(entryIn(held, entry), entry)) throw new Error(`${from} can't be moved: the entry "${entry.name}" would stand there twice or be damaged`)
  for (const [part, line] of removed) held = withLines(held, PARTS[part].file, PARTS[part].title, [line])
  const rejected = docs.get(RULES + REJECTED)
  if (rejected) held = withRejected(held, withTitle(textOf(rejected, where + RULES + REJECTED), "Rejected rule candidates", "Rejected candidates"), where)
  return new Map([...[...files].filter(([path]) => !path.startsWith(NEW)), ...[...held].map(([path, content]) => [NEW + path, content] as const)])
}

function newNameOf(name: string, { own, product }: Move, where: string): string {
  const found = [...own.values(), ...product.values()].find(({ rule }) => rule.name === name)
  if (!found) throw new Error(`${where}: "Replaced by: ${name}" names no rule`)
  return found.name
}

const withTitle = (text: string, old: string, now: string): string => text.replace(new RegExp(String.raw`^(\uFEFF?\s*# +)${old}(?=\s*$)`, "m"), `$1${now}`)

/** The text of a part with the new names, without the entries' own headings and the PM's words under `Comes from`. */
function renamedEntries(text: string, rename: Move["rename"]): string {
  const [lines, kept] = [linesOf(text), keptLines(text)]
  return lines.map((line, index) => (kept[index] ? line.text : rename(line.text)) + text.slice(line.end, lines[index + 1]?.start)).join("")
}

/** The file with these lines at its end. */
function withLines(files: Files, file: string, title: string, lines: string[]): Files {
  if (lines.length === 0) return files
  const text = files.get(file)?.toString() ?? `# ${title}\n`
  const lineEnd = lineEndOf(text)
  const filled = text.replace(/\s+$/, "")
  const gap = /^(?:- |removed: )/.test(filled.split("\n").at(-1)!) && lines[0].startsWith("- ") ? lineEnd : lineEnd + lineEnd
  return new Map(files).set(file, Buffer.from(filled + gap + lines.join(lineEnd) + lineEnd))
}

function withGlossary(files: Files, old: string, where: string): Files {
  // the lines as the new structure reads them, also when somebody indented one
  const text = old.replace(/^[ \t]+(?=removed: \*\*)/gm, "")
  if (!files.has(GLOSSARY)) return new Map(files).set(GLOSSARY, Buffer.from(text))
  const own: Files = new Map([[GLOSSARY, Buffer.from(text)]])
  let next = files
  for (const term of termsOf(own)) {
    const held = termsOf(files).find((other) => other.term === term.term)
    if (held && held.text !== term.text) throw new Error(`${where}: the term ${term.term} stands in the old and in the new glossary with two texts; settle which one counts first`)
    if (!held) next = withTerm(next, term)
  }
  const missing = removedOf(own, "glossary").filter((name) => !removedOf(files, "glossary").includes(name) && !termsOf(files).some(({ term }) => term === name))
  return withLines(next, GLOSSARY, PARTS.glossary.title, missing.map((name) => `removed: **${name}**`))
}

function withRejected(files: Files, text: string, where: string): Files {
  if (!files.has(REJECTED)) return new Map(files).set(REJECTED, Buffer.from(text))
  const lines = text.split("\n").map((line) => line.trim()).filter((line) => line !== "" && !line.startsWith("# "))
  const other = lines.find((line) => !/^(?:- |removed: )/.test(line))
  if (other) throw new Error(`${where}${RULES}${REJECTED} can't be read: ${other}`)
  const held = files.get(REJECTED)!.toString().split("\n").map((line) => line.trim())
  return withLines(files, REJECTED, "Rejected candidates", lines.filter((line) => !held.includes(line)))
}

// A feature's records

/** `knowledge-record.json` as `known` of the feature's record: per term and rule the texts the feature knows. */
export function movedKnown(known: Record<string, (string | null)[]>, move: Move, where: string): ConstitutionRecord["known"] {
  const { rename } = move
  const moved: ConstitutionRecord["known"] = {}
  const add = (key: string, texts: (string | null)[]) => (moved[key] = texts.filter((text, index) => index === 0 || text !== texts[index - 1]))
  for (const [key, texts] of Object.entries(known)) {
    if (key.startsWith("term ")) add(`glossary/${key.slice("term ".length)}`, texts.map((text) => text && rename(text)))
    if (!key.startsWith("rule ")) continue
    const targets = targetsOf(move, key.slice("rule ".length).replace(/\.md$/, ""))
    // the feature took back a rule of its own, which nothing else knows
    if (targets.length === 0) continue
    const entries = texts.map((text) => {
      if (text === null) return null
      const entry = entryOf(ruleIn(text, `${where}: ${key}`), targets, rename)
      return { name: entry.name, text: textIn(withEntry(new Map(), entry), { level: "product", kind: "entry", part: entry.part, name: entry.name, text: "" }) }
    })
    for (const name of new Set(targets.map(({ name }) => name))) add(`${targets[0].part}/${name}`, entries.map((entry) => (entry?.name === name ? entry.text : null)))
  }
  return moved
}

type OldEdit = { file: string; index: number; line: string }

/** `merge-record.json` in the new form. An old edit names the line in the rule's file, a new one the place in the list. */
export function movedMergeRecord(record: MergeRecord & { ruleEdits?: OldEdit[] }, move: Move, ruleText: (id: string) => string | undefined): MergeRecord {
  const { ruleEdits = [], entryEdits = [], touched, ...others } = record
  const renamed = (behaviour: { id: string; name: string; body: string[] }) => ({ ...behaviour, body: behaviour.body.map(move.rename) })
  const moved = ruleEdits.flatMap(({ file, index, line }): EntryEdit[] => {
    const id = file.replace(/\.md$/, "")
    const [target] = targetsOf(move, id)
    if (!target) return []
    return [{ part: target.part, name: target.name, index: placeInList(ruleText(id) ?? "", ruleEdits.filter((edit) => edit.file === file), index), line: move.rename(line.replace(/^- /, "")) }]
  })
  return {
    ...others,
    touched: touched.map((entry) => ({
      ...entry,
      ...(entry.before && { before: renamed(entry.before) }),
      ...(entry.merged && { merged: renamed(entry.merged) }),
      ...(entry.earlier && { earlier: entry.earlier.map(renamed) }),
    })),
    entryEdits: [...entryEdits, ...moved],
  }
}

/** How many lines of the list stand before the line with this number, with the lines that were taken out back in their place. */
function placeInList(text: string, edits: OldEdit[], index: number): number {
  const lines = text.split(/\r?\n/)
  for (const edit of edits.toSorted((a, b) => a.index - b.index)) lines.splice(edit.index, 0, edit.line)
  const start = lines.findIndex((line) => line.trimEnd() === "## Generalises")
  return start < 0 ? 0 : lines.slice(start, Math.max(index, start)).filter((line) => line.startsWith("- ") && !NONE.test(line.slice(2).trim())).length
}

/** The names a `Follows:` or `Exception:` line can hold. */
export const entryNames = (files: Files): string[] => itemsIn(files, "product").filter(({ kind, text }) => (kind === "entry" || kind === "design") && text !== null).map(({ name }) => name)
