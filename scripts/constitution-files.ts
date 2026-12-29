// The files of a constitution (references/constitution-format.md): the product's, the global one's and those in a feature
// folder. A change splices the text, so that every byte it does not touch stays, also in a file the PM wrote by hand.
import { isUtf8 } from "node:buffer"
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join, relative, sep } from "node:path"
import { isDeepStrictEqual } from "node:util"

export const CONSTITUTION = "docs/constitution"

export type Part = "core-principles" | "interaction-principles" | "design-system" | "coding-standards" | "workflow" | "spec-template" | "glossary"

/** `file` is where a part's text stands; the design system has more files next to it. */
export const PARTS: Record<Part, { title: string; file: string; groups?: string[] }> = {
  "core-principles": { title: "Core principles", file: "CORE_PRINCIPLES.md" },
  "interaction-principles": {
    title: "Interaction principles",
    file: "INTERACTION_PRINCIPLES.md",
    groups: [
      "Suitability for the user's tasks",
      "Self-descriptiveness",
      "Conformity with user expectations",
      "Learnability",
      "Controllability",
      "Use error robustness",
      "User engagement",
    ],
  },
  "design-system": { title: "Design system", file: "design-system/DESIGN.md" },
  "coding-standards": { title: "Coding standards", file: "CODING_STANDARDS.md" },
  workflow: {
    title: "Workflow",
    file: "WORKFLOW.md",
    groups: ["Before the first task", "Before every commit", "At the end of the build", "Before the push", "After the merge"],
  },
  "spec-template": { title: "Spec template", file: "SPEC_TEMPLATE.md" },
  glossary: { title: "Glossary", file: "GLOSSARY.md" },
}

/** Next to the parts: places in the code that deviate from a global entry, under `### <its name>`. */
const EXCEPTIONS = "EXCEPTIONS.md"

/** Path below the constitution's folder, always with `/`, to content. */
export type Files = Map<string, Buffer>

const SECTIONS = ["Comes from", "Generalises", "Exceptions"] as const
type Section = (typeof SECTIONS)[number]

/** One entry of a part with statements. A list item stands without its `- `. */
export type Entry = { part: Part; name: string; group?: string; statement: string; once: boolean; overrules: string[]; sections: Record<Section, string[]> }

/** One term; `text` is its whole entry, `section` the heading it stands under. */
export type Term = { term: string; text: string; section?: string }

/** Line ends and space at the end of a line or of the text do not count. */
export const settled = (text: string): string => text.split(/\r?\n/).map((line) => line.trimEnd()).join("\n").trim()

export const checksum = (content: string | Buffer): string => createHash("sha256").update(content).digest("hex").slice(0, 12)

// Folders and commits

export function readFolder(dir: string): Files {
  if (!existsSync(dir)) return new Map()
  const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((file) => file.isFile()).map((file) => join(file.parentPath, file.name))
  return new Map(files.map((file) => [relative(dir, file).split(sep).join("/"), readFileSync(file)]))
}

/** The folder as a commit holds it. Nothing is checked out. */
export function readCommit(repo: string, commit: string, dir = CONSTITUTION): Files {
  const git = (args: string[], input?: string) => execFileSync("git", ["-C", repo, ...args], { input, stdio: "pipe", maxBuffer: 1024 * 1024 * 1024 })
  const listed = [...git(["ls-tree", "-r", "-z", "--full-tree", commit, `${dir}/`]).toString().matchAll(/100\d+ blob (\w+)\t([^\0]+)\0/g)]
  // one call for all files: each comes as `<id> blob <size>`, a line end, the content and a line end
  const contents = git(["cat-file", "--batch"], listed.map(([, id]) => `${id}\n`).join(""))
  let at = 0
  return new Map(listed.map(([, , path]) => {
    const start = contents.indexOf("\n", at) + 1
    const end = start + Number(contents.toString("utf8", at, start).trim().split(" ")[2])
    at = end + 1
    return [path.slice(dir.length + 1), contents.subarray(start, end)]
  }))
}

/** Writes only what differs, deletes what is gone, and removes the folders this leaves empty, `dir` too. */
export function saveFiles(dir: string, before: Files, after: Files): void {
  for (const path of before.keys()) {
    if (after.has(path)) continue
    rmSync(join(dir, path), { force: true })
    for (let folder = dirname(path); ; folder = dirname(folder)) {
      const full = join(dir, folder)
      if (existsSync(full)) {
        if (readdirSync(full).length > 0) break
        rmdirSync(full)
      }
      if (folder === ".") break
    }
  }
  for (const [path, content] of after) {
    if (before.get(path)?.equals(content)) continue
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    writeFileSync(join(dir, path), content)
  }
}

/** Where the design system lies below the constitution's folder. */
export const DESIGN_FOLDER = "design-system/"

const DESIGN_NAMES = ["DESIGN.md", "tokens.json", "tokens.css", "components", "fonts", "import.json"]

/** Makes the folder hold exactly these files of a design system. It stops before a folder that holds something else. */
export function saveDesign(dir: string, files: Files): void {
  const other = existsSync(dir) ? readdirSync(dir).find((name) => !DESIGN_NAMES.includes(name)) : undefined
  if (other) throw new Error(`${dir} holds something else (${other}); name a new folder, or one with a design system`)
  saveFiles(dir, readFolder(dir), files)
}

const BYTE_ORDER_MARK = "\uFEFF"

/** The text of a file, without its byte order mark, behind which a heading or a term can stand; empty without the file. */
export function textAt(files: Files, path: string): string {
  const text = files.get(path)?.toString() ?? ""
  return text.startsWith(BYTE_ORDER_MARK) ? text.slice(1) : text
}

/** The files with this text of the file. A byte order mark stays, and a file that is not UTF-8 would lose what it says. */
export function withTextAt(files: Files, path: string, text: string): Files {
  if (text === textAt(files, path)) return files
  const old = files.get(path)
  if (old && !isUtf8(old)) throw new Error(`${path} is not UTF-8, and a change would damage it; save it as UTF-8 first`)
  return new Map(files).set(path, Buffer.from((old?.toString().startsWith(BYTE_ORDER_MARK) ? BYTE_ORDER_MARK : "") + text))
}

const textOf = (files: Files, part: Part): string => textAt(files, PARTS[part].file)
const withText = (files: Files, part: Part, text: string): Files => withTextAt(files, PARTS[part].file, text)

function withoutText(files: Files, part: Part): Files {
  const rest = new Map(files)
  rest.delete(PARTS[part].file)
  return rest
}

export const splice = (text: string, start: number, end: number, insert: string): string => text.slice(0, start) + insert + text.slice(end)
export const lineEndOf = (text: string): string => (text.includes("\r\n") ? "\r\n" : "\n")
export const REMOVED_LINE = /^removed: \*\*/m

// Reading the parts with statements

/** `end` is before the line end. */
type Line = { text: string; start: number; end: number; inCode: boolean }

/** A heading down to an entry's, or a `removed:` line, with the lines under it; empty lines at its end are left out. */
type Block = { kind: "title" | "group" | "entry" | "removed"; name: string; group?: string; start: number; lines: Line[] }

export function linesOf(text: string): Line[] {
  let start = 0
  let fence = ""
  return text.split("\n").map((raw) => {
    const line = raw.replace(/\r$/, "")
    const marks = line.match(/^ {0,3}(`{3,}(?!.*`)|~{3,})(.*)$/)
    let inCode = fence !== ""
    if (!fence && marks) {
      fence = marks[1]
      inCode = true
    } else if (fence && marks?.[1].startsWith(fence) && marks[2].trim() === "") fence = ""
    const found = { text: line, start, end: start + line.length, inCode }
    start += raw.length + 1
    return found
  })
}

function withoutEmptyEnd(lines: Line[]): Line[] {
  return lines.slice(0, lines.findLastIndex((line) => line.text.trim() !== "") + 1)
}

function blocksOf(text: string): Block[] {
  const lines = linesOf(text)
  const starts = lines.flatMap(({ text, inCode }, index) => (!inCode && (/^#{1,3} +\S/.test(text) || REMOVED_LINE.test(text)) ? [index] : []))
  let group: string | undefined
  return starts.map((start, index): Block => {
    const [, marks, name] = lines[start].text.match(/^(#+) +(.+?)\s*$/) ?? [undefined, "", lines[start].text]
    const kind = ({ "#": "title", "##": "group", "###": "entry" } as const)[marks] ?? "removed"
    if (kind === "title") group = undefined
    if (kind === "group") group = name
    return { kind, name, group, start: lines[start].start, lines: withoutEmptyEnd(lines.slice(start, starts[index + 1])) }
  })
}

const endOf = (lines: Line[]): number => lines.at(-1)!.end
const ONCE = "Once per feature."
const OVERRULES = /^Overrules: *(.+)$/

type Item = { text: string; start: number }
type Marks = Pick<Entry, "once" | "overrules">
type SectionLines = { lines: Line[]; before: Line; items: Item[] }

/** The lines of an entry by what they say. `head` is what stands before the first section, with the entry's heading. */
function anatomyOf(block: Block): { head: Line[]; statement: Line[]; marks: Marks; sections: Map<Section, SectionLines> } {
  const { lines } = block
  const heading = (line: Line) => (line.inCode ? undefined : line.text.match(/^#### +(.+?)\s*$/)?.[1])
  const isSection = (name?: string): name is Section => SECTIONS.includes(name as Section)
  const first = lines.findIndex((line) => isSection(heading(line)))
  const head = withoutEmptyEnd(first < 0 ? lines : lines.slice(0, first))

  let statement = head.slice(1)
  const found: string[] = []
  const isMark = ({ text, inCode }: Line) => !inCode && (text.trim() === ONCE || OVERRULES.test(text.trim()))
  while (statement.length > 0 && isMark(statement.at(-1)!)) {
    found.unshift(statement.at(-1)!.text.trim())
    statement = withoutEmptyEnd(statement.slice(0, -1))
  }
  const marks = { once: found.includes(ONCE), overrules: found.flatMap((mark) => mark.match(OVERRULES)?.[1] ?? []) }
  const filled = statement.findIndex((line) => line.text.trim() !== "")

  const sections = new Map<Section, SectionLines>()
  lines.forEach((line, index) => {
    const name = heading(line)
    if (!isSection(name) || sections.has(name)) return
    const next = lines.findIndex((line, at) => at > index && heading(line) !== undefined)
    const own = withoutEmptyEnd(lines.slice(index, next < 0 ? undefined : next))
    sections.set(name, { lines: own, before: withoutEmptyEnd(lines.slice(0, index)).at(-1)!, items: listItems(own) })
  })
  return { head, statement: filled < 0 ? [] : statement.slice(filled), marks, sections }
}

/** The list items among the lines, each with the lines that belong to it. */
function listItems(lines: Line[]): Item[] {
  const isItem = (line: Line) => !line.inCode && /^- /.test(line.text)
  return lines.flatMap((line, at): Item[] => {
    if (!isItem(line)) return []
    const end = lines.findIndex((line, other) => other > at && isItem(line))
    return [{ text: settled(statementOf(lines.slice(at, end < 0 ? undefined : end)).slice(2)), start: line.start }]
  })
}

const statementOf = (lines: Line[]): string => settled(lines.map((line) => line.text).join("\n"))
const itemsOf = (section?: SectionLines): string[] => (section?.items ?? []).map((item) => item.text).filter((text) => text !== "None")

/** The entries of a part with statements; none for the design system and the glossary, which have a form of their own. */
export function entriesOf(files: Files, part: Part): Entry[] {
  if (part === "design-system" || part === "glossary") return []
  return blocksOf(textOf(files, part)).filter((block) => block.kind === "entry").map((block) => {
    const { statement, marks, sections } = anatomyOf(block)
    return {
      part,
      name: block.name,
      ...(PARTS[part].groups && block.group && { group: block.group }),
      statement: statementOf(statement),
      ...marks,
      sections: Object.fromEntries(SECTIONS.map((name) => [name, itemsOf(sections.get(name))])) as Entry["sections"],
    }
  })
}

/** The names a feature takes out of the part: its `removed:` lines. */
export function removedOf(files: Files, part: Part): string[] {
  return linesOf(textOf(files, part)).flatMap(({ text, inCode }) => (!inCode && text.match(/^removed: \*\*(.+?)\*\*/)?.[1]) || [])
}

// Changing the parts with statements

const entryIn = (text: string, name: string): Block | undefined => blocksOf(text).find((block) => block.kind === "entry" && block.name === name)

/** The files with the entry as given: changed in its place, or put in as a new one. */
export function withEntry(files: Files, entry: Entry): Files {
  const { file, groups } = PARTS[entry.part]
  if (entry.name !== entry.name.trim()) throw new Error(`"${entry.name}": a name has no space at its start or end`)
  if (groups ? !groups.includes(entry.group ?? "") : entry.group !== undefined) throw new Error(`${file}: "${entry.group ?? ""}" is no heading of this part`)
  const text = textOf(files, entry.part)
  const lineEnd = lineEndOf(text)
  if (!entryIn(text, entry.name)) return withText(files, entry.part, inserted(text, entry, changed(`### ${entry.name}`, entry, lineEnd)))

  const next = changed(text, entry, lineEnd)
  const block = entryIn(next, entry.name)!
  if (!groups || block.group === entry.group) return withText(files, entry.part, next)
  return withText(files, entry.part, inserted(withoutBlock(next, block), entry, next.slice(block.start, endOf(block.lines))))
}

/** The text with the entry, which it holds, as given. */
function changed(text: string, entry: Entry, lineEnd: string): string {
  // each step changes the offsets, so the next one reads the text again
  const anatomy = (text: string) => anatomyOf(entryIn(text, entry.name)!)
  let next = withStatement(text, anatomy(text), settled(entry.statement).replaceAll("\n", lineEnd), lineEnd)
  next = withMarks(next, anatomy(next), entry, lineEnd)
  for (const name of SECTIONS) next = withSection(next, anatomy(next), name, entry.sections[name], lineEnd)
  return next
}

type Anatomy = ReturnType<typeof anatomyOf>

function withStatement(text: string, { head, statement }: Anatomy, now: string, lineEnd: string): string {
  if (statementOf(statement) === settled(now)) return text
  if (statement.length === 0) return splice(text, head[0].end, head[0].end, lineEnd + now)
  return now ? splice(text, statement[0].start, endOf(statement), now) : splice(text, head[0].end, endOf(statement), "")
}

/** Marks that say the same stay as they are written. */
function withMarks(text: string, { head, statement, marks }: Anatomy, { once, overrules }: Marks, lineEnd: string): string {
  if (isDeepStrictEqual(marks, { once, overrules })) return text
  const lines = [...(once ? [ONCE] : []), ...overrules.map((name) => `Overrules: ${name}`)]
  return splice(text, statement.at(-1)?.end ?? head[0].end, endOf(head), lines.map((line) => lineEnd + line).join(""))
}

function withSection(text: string, { head, sections }: Anatomy, name: Section, now: string[], lineEnd: string): string {
  const old = sections.get(name)
  const items = now.map(settled)
  if (isDeepStrictEqual(itemsOf(old), items)) return text
  const rendered = (item: string) => `- ${item.replaceAll("\n", lineEnd)}${lineEnd}`
  if (!old) {
    const before = SECTIONS.slice(0, SECTIONS.indexOf(name)).findLast((name) => sections.has(name))
    const at = endOf(before ? sections.get(before)!.lines : head)
    return splice(text, at, at, withoutLineEnd(`${lineEnd}${lineEnd}#### ${name}${lineEnd}${items.map(rendered).join("")}`))
  }
  if (items.length === 0) return splice(text, old.before.end, endOf(old.lines), "")

  // an item that stays keeps its own bytes
  const end = endOf(old.lines)
  const bytes = new Map(old.items.map((item, index) => [item.text, text.slice(item.start, old.items[index + 1]?.start ?? end)]))
  const start = old.items[0]?.start ?? end
  const list = items.map((item) => {
    const own = bytes.get(item)
    return own === undefined ? rendered(item) : own.endsWith("\n") ? own : own + lineEnd
  })
  return splice(text, start, end, (old.items.length > 0 ? "" : lineEnd) + withoutLineEnd(list.join("")))
}

const withoutLineEnd = (text: string): string => text.replace(/(?:\r?\n[ \t]*)+$/, "")

/** The text with a new entry at its place: by name, in the workflow at the end of its moment. */
function inserted(old: string, { part, name, group }: Pick<Entry, "part" | "name" | "group">, entry: string): string {
  const lineEnd = lineEndOf(old + entry)
  const text = old.trim() ? old : `# ${PARTS[part].title}${lineEnd}`
  const before = (at: number, block: string) => splice(text, at, at, block + lineEnd + lineEnd)
  const after = (at: number, block: string) => splice(text, at, at, lineEnd + lineEnd + block + (at === text.length ? lineEnd : ""))
  const textEnd = withoutLineEnd(text).length

  const blocks = blocksOf(text)
  const { groups } = PARTS[part]
  const heading = groups && blocks.findIndex((block) => block.kind === "group" && block.name === group)
  if (groups && heading === -1) {
    const next = blocks.find((block) => block.kind === "group" && groups.indexOf(block.name) > groups.indexOf(group!))
    const whole = `## ${group}${lineEnd}${lineEnd}${entry}`
    return next ? before(next.start, whole) : after(textEnd, whole)
  }
  const scope = heading === undefined ? blocks : scopeOf(blocks, heading)
  const next = part === "workflow" ? undefined : scope.find((block) => block.kind === "entry" && block.name.localeCompare(name, "en") > 0)
  if (next) return before(next.start, entry)
  return after(heading === undefined ? textEnd : endOf(scope.at(-1)!.lines), entry)
}

/** A group's heading and what stands under it. */
function scopeOf(blocks: Block[], heading: number): Block[] {
  const end = blocks.findIndex((block, index) => index > heading && (block.kind === "group" || block.kind === "title"))
  return blocks.slice(heading, end < 0 ? undefined : end)
}

function withoutBlock(text: string, { start, kind, group }: Block): string {
  const next = blocksOf(text).find((block) => block.start > start)
  const rest = next ? splice(text, start, next.start, "") : withoutLineEnd(text.slice(0, start)) + lineEndOf(text)
  if (kind !== "entry" || group === undefined) return rest
  // a heading under which nothing stands any more goes too
  const blocks = blocksOf(rest)
  const heading = blocks.findIndex((block) => block.kind === "group" && block.name === group)
  const isEmpty = heading >= 0 && scopeOf(blocks, heading).length === 1 && blocks[heading].lines.length === 1
  return isEmpty ? withoutBlock(rest, blocks[heading]) : rest
}

/** The files without the entry. The part's file goes with its last entry. */
export function withoutEntry(files: Files, part: Part, name: string): Files {
  const text = textOf(files, part)
  const block = entryIn(text, name)
  if (!block) return files
  const next = withoutBlock(text, block)
  const isEmpty = !blocksOf(next).some(({ kind }) => kind === "entry" || kind === "removed")
  return isEmpty ? withoutText(files, part) : withText(files, part, next)
}

// The exceptions next to the parts

const exceptionsIn = (files: Files): string => textAt(files, EXCEPTIONS)

/** The places in the code that deviate, each with the name of the entry it stands under. */
export function placesOf(files: Files): { name: string; place: string }[] {
  const blocks = blocksOf(exceptionsIn(files)).filter((block) => block.kind === "entry")
  return blocks.flatMap(({ name, lines }) => listItems(lines).map((item) => ({ name, place: item.text })))
}

/** The files with the place at the end of the entry's list. */
export function withPlace(files: Files, name: string, place: string): Files {
  if (placesOf(files).some((held) => held.name === name && held.place === settled(place))) return files
  const old = exceptionsIn(files)
  const text = old.trim() ? old : "# Exceptions\n"
  const lineEnd = lineEndOf(text)
  const item = `- ${settled(place).replaceAll("\n", lineEnd)}`
  const block = entryIn(text, name)
  const end = block && endOf(block.lines)
  // a new heading finds its place by name, as an entry does in a part without groups
  const next = end === undefined ? inserted(text, { part: "core-principles", name }, `### ${name}${lineEnd}${item}`) : splice(text, end, end, lineEnd + item)
  return withTextAt(files, EXCEPTIONS, next)
}

// The glossary

const TERM = /^\*\*(.+?)\*\*:/

/** The terms with their place: from the bold term to the next empty line, heading, term or `removed:` line. */
function placedTerms(glossary: string): (Term & { start: number; end: number })[] {
  const lines = linesOf(glossary)
  const headings = headingsOf(lines)
  const endsTerm = ({ text, inCode }: Line) => !inCode && (text.trim() === "" || text.startsWith("#") || TERM.test(text) || REMOVED_LINE.test(text))
  return lines.flatMap((line, index) => {
    const term = line.inCode ? undefined : line.text.match(TERM)?.[1]
    if (!term) return []
    const next = lines.findIndex((line, at) => at > index && endsTerm(line))
    const end = endOf(lines.slice(index, next < 0 ? undefined : next))
    const section = headings.findLast((heading) => heading.start < line.start)?.name
    return [{ term, text: settled(glossary.slice(line.start, end)), ...(section && { section }), start: line.start, end }]
  })
}

const headingsOf = (lines: Line[]) => lines.flatMap(({ text, start, inCode }) => (!inCode && /^## +\S/.test(text) ? [{ name: text.slice(3).trim(), start }] : []))

export function termsOf(files: Files): Term[] {
  return placedTerms(textOf(files, "glossary")).map(({ start, end, ...term }) => term)
}

/** The files with the term as given: changed in its place, or added at the end of its section. */
export function withTerm(files: Files, { term, text, section }: Term): Files {
  const glossary = textOf(files, "glossary") || `# ${PARTS.glossary.title}\n`
  const lineEnd = lineEndOf(glossary)
  const now = settled(text).replaceAll("\n", lineEnd)
  const old = placedTerms(glossary).find((placed) => placed.term === term)
  if (old) return old.text === settled(text) ? files : withText(files, "glossary", splice(glossary, old.start, old.end, now))

  const lines = linesOf(glossary)
  const headings = headingsOf(lines)
  const place = headings.findIndex((heading) => heading.name === section)
  const next = place < 0 ? undefined : headings[place + 1]
  const at = withoutEmptyEnd(next ? lines.filter((line) => line.start < next.start) : lines).at(-1)?.end ?? 0
  const gap = lineEnd + lineEnd
  const heading = section && place < 0 ? `${gap}## ${section}` : ""
  return withText(files, "glossary", splice(glossary, at, at, heading + gap + now + (at === glossary.length ? lineEnd : "")))
}

/** The files without the term. The glossary goes with its last term. */
export function withoutTerm(files: Files, term: string): Files {
  const glossary = textOf(files, "glossary")
  const old = placedTerms(glossary).find((placed) => placed.term === term)
  if (!old) return files
  const next = glossary.slice(0, old.start) + glossary.slice(old.end).replace(/^(?:\r?\n)+/, "")
  return placedTerms(next).length === 0 && !REMOVED_LINE.test(next) ? withoutText(files, "glossary") : withText(files, "glossary", next)
}
