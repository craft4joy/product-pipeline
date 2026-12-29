// What a feature folder holds for a constitution (references/constitution-format.md), item by item, and how a
// constitution holds the same item. Of the feature folder only the record is written here.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { checksum, DESIGN_FOLDER, type Entry, entriesOf, type Files, lineEndOf, linesOf, type Part, PARTS, placesOf, readFolder, REMOVED_LINE, removedOf, settled, splice, termsOf, textAt, withEntry, withoutEntry, withoutTerm, withPlace, withTerm, withTextAt } from "./constitution-files.ts"
import { tokensIn, withToken } from "./design-tokens.ts"

export type Level = "product" | "global"

/**
 * One thing a feature adds, changes or removes. `text` is what is compared, null when it goes. For an entry it leaves out
 * `Generalises` and `Exceptions`: those lists belong to the constitution that holds the entry. An exception is one place in
 * the code, with the name of the entry it deviates from. A component and a file of a design system have their checksum.
 */
export type Item = { level: Level; kind: "entry" | "term" | "rejected" | "exception" | "design"; part?: Part; name: string; text: string | null }

/**
 * `known`: per item (`knownKey`) the texts the feature knows, the product's before its change and those it wrote, in this
 * order; null for none. For all products only what `forward` and `write-global` found and wrote.
 * `forward`: per item (`levelKey`) the text it was brought forward with. `overruled`: the text of a global entry this
 * feature overrules, as the PM saw it last.
 * `told`: entries of other open features the PM was told about. `kept`: pairs that contradict each other and both stay.
 * `globalBranch`: the branch `write-global` made last in the global constitution.
 * `isReplacedKnown`: `known` holds what this feature's whole design system replaces; what the product gets later is new.
 */
export type ConstitutionRecord = {
  known: { [key: string]: (string | null)[] }
  forward: { [key: string]: string | null }
  overruled: { [key: string]: string }
  told: string[]
  kept: { name: string; feature: string; other: string }[]
  globalBranch?: string
  isReplacedKnown?: true
}

const REJECTED = "REJECTED.md"
const CANDIDATE = /^- (.+?)(?: \(\d{4}-\d{2}-\d{2}\))?$/
const REMOVED_CANDIDATE = /^removed: (.+)$/

const LABELS: Record<Part, string> = {
  "core-principles": "core principle",
  "interaction-principles": "interaction principle",
  "design-system": "design system entry",
  "coding-standards": "coding standard",
  workflow: "workflow entry",
  "spec-template": "spec template entry",
  glossary: "term",
}

/** An entry and a term as `<part>/<name>`, without the level. */
export function keyOf({ kind, part, name, text }: Item): string {
  if (kind === "rejected") return `rejected/${name}`
  if (kind === "exception") return `exceptions/${name}/${text}`
  return `${part}/${name}`
}

/** An entry that moves up has the same key on both levels, so the level stands before it. */
export const levelKey = (item: Item): string => `${item.level} ${keyOf(item)}`

/** The product's items stand without their level. */
export const knownKey = (item: Item): string => (item.level === "product" ? keyOf(item) : levelKey(item))

export function labelOf({ kind, part }: Item): string {
  return kind === "rejected" ? "rejected candidate" : kind === "exception" ? "exception" : LABELS[part!]
}

/** How `told` names an entry of another open feature. */
export const toldKey = (feature: string, name: string): string => `${feature}: ${name}`

// The feature folder

/** The files a feature holds for a level. */
export const featureFiles = (feature: string, level: Level): Files => readFolder(join(feature, "constitution", level))

export const itemsOf = (feature: string): Item[] => (["product", "global"] as const).flatMap((level) => itemsIn(featureFiles(feature, level), level))

/** Entries come before exceptions, so that a place finds the entry it belongs to. */
export function itemsIn(files: Files, level: Level): Item[] {
  return [
    ...(Object.keys(PARTS) as Part[]).flatMap((part) => partItems(files, level, part)),
    ...candidateItems(files, level),
    ...placesOf(files).map(({ name, place }): Item => ({ level, kind: "exception", name, text: place })),
  ]
}

/** What the files of a level hold for a part. */
export function partItems(files: Files, level: Level, part: Part): Item[] {
  const kind = part === "glossary" ? "term" : part === "design-system" ? "design" : "entry"
  const held = part === "glossary" ? termsOf(files).map(({ term, text }) => ({ name: term, text }))
    : part === "design-system" ? designPoints(files)
    : entriesOf(files, part).map((entry) => ({ name: entry.name, text: entryText(entry) }))
  return [...held, ...removedOf(files, part).map((name) => ({ name, text: null }))].map((item) => ({ level, kind, part, ...item }))
}

// The points of a design system

/** `token <group>.<name>`, also `token <group>` for what a group says of itself, `section <heading>`, `component <Name>`, and `file <path>` for every other file. */
type DesignKind = "section" | "token" | "component" | "file"

const designKind = (name: string): { kind: DesignKind; id: string } => {
  const at = name.indexOf(" ")
  return { kind: name.slice(0, at) as DesignKind, id: name.slice(at + 1) }
}

const TOKENS = `${DESIGN_FOLDER}tokens.json`
const COMPONENTS = `${DESIGN_FOLDER}components/`
const DESIGN_TEXT = PARTS["design-system"].file

const DESIGN_POINTS: Record<DesignKind, (files: Files) => { id: string; text: string }[]> = {
  section: (files) => sectionsOf(textAt(files, DESIGN_TEXT)).map(({ heading, text }) => ({ id: heading, text })),
  token: (files) => tokensOf(files).map(({ path, token }) => ({ id: path, text: JSON.stringify(token) })),
  component: (files) => {
    const names = [...files.keys()].flatMap((path) => componentIn(path) ?? [])
    return [...new Set(names)].sort().map((name) => ({ id: name, text: checksum(filesOfPoint(files, `component ${name}`).map((path) => `${path} ${checksum(files.get(path)!)}\n`).join("")) }))
  },
  file: (files) => [...files.keys()].filter((path) => path.startsWith(DESIGN_FOLDER) && path !== TOKENS && path !== DESIGN_TEXT && !componentIn(path)).sort()
    .map((path) => ({ id: path.slice(DESIGN_FOLDER.length), text: checksum(files.get(path)!) })),
}

function designPoints(files: Files): { name: string; text: string }[] {
  return (Object.keys(DESIGN_POINTS) as DesignKind[]).flatMap((kind) => DESIGN_POINTS[kind](files).map(({ id, text }) => ({ name: `${kind} ${id}`, text })))
}

/** The component whose folder holds the file. */
function componentIn(path: string): string | undefined {
  const [name, ...rest] = path.startsWith(COMPONENTS) ? path.slice(COMPONENTS.length).split("/") : []
  return rest.length > 0 ? name : undefined
}

/** The paths of a component or a file, the two points whose text is only a checksum. */
function filesOfPoint(files: Files, name: string): string[] {
  const { kind, id } = designKind(name)
  if (kind === "component") return [...files.keys()].filter((path) => componentIn(path) === id).sort()
  return kind === "file" && files.has(DESIGN_FOLDER + id) ? [DESIGN_FOLDER + id] : []
}

/** The text of an item as a person can read it: a checksum becomes the names of the files it stands for. */
export function readable(files: Files, { kind, name, text }: Item): string {
  const paths = kind === "design" ? filesOfPoint(files, name).map((path) => path.slice(DESIGN_FOLDER.length)) : []
  if (paths.length === 0) return text ?? ""
  return name.startsWith("file ") ? name : `${name}, with the files ${paths.join(", ")}`
}

/** The sections of a Markdown text under its `## ` headings. A section ends before empty lines and before a `removed:` line. */
export function sectionsOf(markdown: string): { heading: string; text: string; start: number; end: number }[] {
  const lines = linesOf(markdown)
  const isHeading = (line: (typeof lines)[number]) => !line.inCode && /^## +\S/.test(line.text)
  return lines.flatMap((line, index) => {
    if (!isHeading(line)) return []
    const next = lines.findIndex((other, at) => at > index && (isHeading(other) || (!other.inCode && REMOVED_LINE.test(other.text))))
    const own = lines.slice(index, next < 0 ? undefined : next)
    const end = own.findLast((line) => line.text.trim() !== "")!.end
    return [{ heading: line.text.slice(3).trim(), text: settled(markdown.slice(line.start, end)), start: line.start, end }]
  })
}

function tokensOf(files: Files): ReturnType<typeof tokensIn> {
  const text = files.get(TOKENS)?.toString()
  try {
    return text ? tokensIn(text) : []
  } catch (error) {
    throw new Error(`${TOKENS} is not valid JSON (${(error as Error).message})`)
  }
}

/** The files with the point as `source` has it. */
function withDesignPoint(files: Files, { name, text }: Item, source: Files): Files {
  const { kind, id } = designKind(name)
  if (kind === "section") return withDesignText(files, withSection(textAt(files, DESIGN_TEXT), id, text, textAt(source, DESIGN_TEXT)))
  const next = new Map(files)
  if (kind === "token") {
    const tokens = withToken(textAt(files, TOKENS) || "{}\n", id.split("."), text === null ? null : JSON.parse(text))
    if (Object.keys(JSON.parse(tokens)).length > 0) return withTextAt(files, TOKENS, tokens)
    next.delete(TOKENS)
    return next
  }
  for (const path of filesOfPoint(files, name)) next.delete(path)
  if (text !== null) for (const path of filesOfPoint(source, name)) next.set(path, source.get(path)!)
  return next
}

/** DESIGN.md goes when nothing but its title is left. */
function withDesignText(files: Files, text: string): Files {
  if (!/^(?:#[^\n]*)?$/.test(settled(text))) return withTextAt(files, DESIGN_TEXT, text)
  const next = new Map(files)
  next.delete(DESIGN_TEXT)
  return next
}

/** The text with the section changed in its place, or put in before the first one that follows it in `source`; null takes it out. */
function withSection(old: string, heading: string, now: string | null, source: string): string {
  const text = old || `# ${PARTS["design-system"].title}\n`
  const lineEnd = lineEndOf(text)
  const sections = sectionsOf(text)
  const held = sections.find((section) => section.heading === heading)
  if (now === null) {
    if (!held) return old
    const rest = text.slice(held.end).replace(/^\s+/, "")
    return rest ? text.slice(0, held.start) + rest : text.slice(0, held.start).replace(/(?:\r?\n[ \t]*)+$/, lineEnd)
  }
  const section = now.replaceAll("\n", lineEnd)
  if (held) return splice(text, held.start, held.end, section)
  const order = sectionsOf(source).map((section) => section.heading)
  const next = order.slice(order.indexOf(heading) + 1).flatMap((other) => sections.find((section) => section.heading === other) ?? [])[0]
  if (next) return splice(text, next.start, next.start, section + lineEnd + lineEnd)
  return text.replace(/\s*$/, "") + lineEnd + lineEnd + section + lineEnd
}

/** What stands in DESIGN.md before its first section: the title, and the line that calls the design system complete. */
function headOf(files: Files): string {
  const text = textAt(files, DESIGN_TEXT)
  return text.slice(0, sectionsOf(text)[0]?.start).split(/\r?\n/).filter((line) => !REMOVED_LINE.test(line)).join("\n").trim()
}

/** The files with this head of DESIGN.md. */
function withDesignHead(files: Files, head: string): Files {
  const text = textAt(files, DESIGN_TEXT)
  if (headOf(files) === head) return files
  const lineEnd = lineEndOf(text)
  const first = sectionsOf(text)[0]
  const sections = first ? lineEnd + lineEnd + text.slice(first.start) : lineEnd
  return withTextAt(files, DESIGN_TEXT, head.replaceAll("\n", lineEnd) + sections)
}

/** Whether the files hold a whole design system, which replaces the more general one entirely. */
export const isWholeDesign = (files: Files): boolean => linesOf(headOf(files)).some((line) => !line.inCode && line.text.trim() === "Complete.")

/** The files with the head of DESIGN.md that `source`, a whole design system, has. */
export const withHeadOf = (files: Files, source: Files): Files => withDesignHead(files, headOf(source))

/** The files as a whole design system. */
export function asWholeDesign(files: Files): Files {
  if (isWholeDesign(files)) return files
  const [title, ...rest] = (headOf(files) || `# ${PARTS["design-system"].title}`).split("\n")
  return withDesignHead(files, title.startsWith("# ") ? [title, "", "Complete.", ...rest].join("\n") : [`# ${PARTS["design-system"].title}`, "", "Complete.", "", title, ...rest].join("\n"))
}

function candidateItems(files: Files, level: Level): Item[] {
  return rejectedLines(files).flatMap((line): Item[] => {
    const added = line.match(CANDIDATE)?.[1]
    if (added) return [{ level, kind: "rejected", name: added, text: added }]
    const removed = line.match(REMOVED_CANDIDATE)?.[1]
    return removed ? [{ level, kind: "rejected", name: removed, text: null }] : []
  })
}

/** The items of a level, without those brought forward that did not change since. */
export function dueOnBranch(feature: string, level: Level = "product"): Item[] {
  const { forward } = readConstitutionRecord(feature)
  return itemsOf(feature).filter((item) => item.level === level && forward[levelKey(item)] !== item.text)
}

const recordFile = (feature: string): string => join(feature, "constitution", "record.json")

export function readConstitutionRecord(feature: string): ConstitutionRecord {
  const file = recordFile(feature)
  return { known: {}, forward: {}, overruled: {}, told: [], kept: [], ...(existsSync(file) && JSON.parse(readFileSync(file, "utf8"))) }
}

/** A record that holds nothing makes no file. */
export function saveConstitutionRecord(feature: string, record: ConstitutionRecord): void {
  const file = recordFile(feature)
  if (!existsSync(file) && Object.values(record).every((value) => Object.keys(value).length === 0)) return
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(record, null, 2) + "\n")
}

/** Notes the text that was found and the one the feature wrote. One it wrote before stands a second time, so that the order tells which is the newest. */
export function noteWritten({ known }: ConstitutionRecord, item: Item, found: string | null): void {
  const texts = (known[knownKey(item)] ??= [])
  if (!texts.includes(found)) texts.push(found)
  if (texts.at(-1) !== item.text) texts.push(item.text)
}

/**
 * Whether somebody put `now` back: the history held it, then a text the feature wrote after it, and now it is there again.
 * `states` are the earlier states, the newest first.
 */
export function isPutBack(item: Item, now: string | null, { known, forward }: ConstitutionRecord, states: () => Files[]): boolean {
  const noted = known[knownKey(item)] ?? []
  const forwarded = forward[levelKey(item)]
  const texts = forwarded === undefined || noted.includes(forwarded) ? noted : [...noted, forwarded]
  const at = texts.lastIndexOf(now)
  const later = at < 0 ? [] : texts.slice(at + 1)
  if (later.length === 0) return false
  const held = states().map((files) => textIn(files, item))
  const written = held.findIndex((text) => later.includes(text))
  return written >= 0 && held.slice(written).includes(now)
}

/** Notes the design system the PM saw at an import, name to text, as what the product had before this feature. */
export function noteSeenDesign(feature: string, seen: { [name: string]: string }): void {
  const record = readConstitutionRecord(feature)
  const keyed = (name: string) => `design-system/${name}`
  for (const [name, text] of Object.entries(seen)) record.known[keyed(name)] = [...new Set([...(record.known[keyed(name)] ?? []), text])]
  for (const { name } of partItems(featureFiles(feature, "product"), "product", "design-system")) record.known[keyed(name)] ??= [null]
  saveConstitutionRecord(feature, { ...record, isReplacedKnown: true })
}

// An item in a constitution

function entryText({ name, group, statement, once, overrules, sections }: Entry): string {
  const origins = sections["Comes from"]
  return settled([
    ...(group ? [`## ${group}`] : []),
    `### ${name}`,
    statement,
    ...(once ? ["Once per feature."] : []),
    ...overrules.map((other) => `Overrules: ${other}`),
    ...(origins.length > 0 ? ["", "#### Comes from", ...origins.map((origin) => `- ${origin}`)] : []),
  ].join("\n"))
}

const entryOf = (files: Files, part: Part, name: string): Entry | undefined => entriesOf(files, part).find((entry) => entry.name === name)

/** The entry of this name in any part with statements. */
function entryNamed(files: Files, name: string): Entry | undefined {
  return (Object.keys(PARTS) as Part[]).flatMap((part) => entryOf(files, part, name) ?? [])[0]
}

const rejectedText = (files: Files): string => textAt(files, REJECTED)
const rejectedLines = (files: Files): string[] => rejectedText(files).split("\n").map((line) => line.trim())

/** What the constitution holds for the item, in the form of the item's text; null when it is not there. */
export function textIn(files: Files, { kind, part, name, text }: Item): string | null {
  if (kind === "term") return termsOf(files).find(({ term }) => term === name)?.text ?? null
  if (kind === "rejected") return rejectedLines(files).some((line) => line.match(CANDIDATE)?.[1] === name) ? name : null
  if (kind === "exception") {
    const places = [...(entryNamed(files, name)?.sections.Exceptions ?? []), ...placesOf(files).filter((held) => held.name === name).map(({ place }) => place)]
    return places.includes(text!) ? text : null
  }
  if (kind === "design") {
    const point = designKind(name)
    return DESIGN_POINTS[point.kind]?.(files).find(({ id }) => id === point.id)?.text ?? null
  }
  const entry = entryOf(files, part!, name)
  return entry ? entryText(entry) : null
}

/** The files with the item as `source`, the feature's files of its level, has it; the rest stays byte for byte. */
export function withItem(files: Files, item: Item, source: Files): Files {
  const { kind, part, name, text } = item
  if (kind === "term") return text === null ? withoutTerm(files, name) : withTerm(files, termsOf(source).find(({ term }) => term === name)!)
  if (kind === "rejected") return text === null ? withoutCandidate(files, name) : withCandidate(files, rejectedLines(source).find((line) => line.match(CANDIDATE)?.[1] === name)!)
  if (kind === "exception") return withException(files, name, text!)
  if (kind === "design") return withDesignPoint(files, item, source)
  if (text === null) return withoutEntry(files, part!, name)
  const now = entryOf(source, part!, name)!
  const { Generalises, Exceptions } = entryOf(files, part!, name)?.sections ?? now.sections
  return withEntry(files, { ...now, sections: { ...now.sections, Generalises, Exceptions } })
}

/** The place stands with the product's own entry, or for a global one under its name. */
function withException(files: Files, name: string, place: string): Files {
  const entry = entryNamed(files, name)
  if (!entry) return withPlace(files, name, place)
  return withEntry(files, { ...entry, sections: { ...entry.sections, Exceptions: [...entry.sections.Exceptions, place] } })
}

function withCandidate(files: Files, line: string): Files {
  const text = rejectedText(files) || "# Rejected candidates\n"
  const lineEnd = text.includes("\r\n") ? "\r\n" : "\n"
  const filled = text.replace(/(?:\r?\n[ \t]*)+$/, "")
  const gap = filled.split("\n").at(-1)!.startsWith("- ") ? lineEnd : lineEnd + lineEnd
  return withTextAt(files, REJECTED, filled + gap + line + (text.slice(filled.length) || lineEnd))
}

/** The file goes with its last candidate. */
function withoutCandidate(files: Files, name: string): Files {
  const lines = rejectedText(files).split(/(?<=\n)/).filter((line) => line.trim().match(CANDIDATE)?.[1] !== name)
  if (lines.some((line) => CANDIDATE.test(line.trim()))) return withTextAt(files, REJECTED, lines.join(""))
  const next = new Map(files)
  next.delete(REJECTED)
  return next
}

/** A behaviour in a list, `<name> (<ID>)`; anything else under `Exceptions` is a place in the code, also `` `src/a.ts` (SALE-3) ``. */
const BEHAVIOUR = /^(?!`)(?:(?!: ).)+ \([A-Z]+-\d+\)(?=:|$)/

/** The files with the places in the code that deviate from the product's entry under its name, for when it becomes a global one. */
export function withPlacesOf(files: Files, part: Part, name: string): Files {
  const places = (entryOf(files, part, name)?.sections.Exceptions ?? []).filter((line) => !BEHAVIOUR.test(line))
  return places.reduce((files, place) => withPlace(files, name, place), files)
}
