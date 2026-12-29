// Which entries of the constitution the check still has to look at: the last merged state of both constitutions against
// docs/agents/constitution-check.json, the state the workspace remembers.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { docsHomeOf, folderOf } from "../skills/setup/scripts/repos.mjs"
import { checksum, entriesOf, type Files, type Part, PARTS, readCommit, settled } from "./constitution-files.ts"
import { featureFiles, type Item, type Level, partItems, readable, readConstitutionRecord } from "./constitution-items.ts"
import { type Layer, layersOf, type Levels, readLevels } from "./levels.ts"
import { baseRefOf, commitOf, commonOf } from "./own-branch.ts"

/** `name` is the entry's newest name: it differs from the key's after a rename. `waits`: marked as checked, not merged yet. */
export type Known = { checksum: string; name: string; overruled?: boolean; waits?: true }
type KnownEntries = { [key: string]: Known }

/** Keys are never taken out: they show what was there before. `designSystem` is the checksum the product's files were compared with. */
export type State = { product?: KnownEntries; global?: KnownEntries; designSystem?: string; notice?: string }

const ALL = Object.keys(PARTS) as Part[]
/** They only say how the next work is done. */
const UNCHECKED: Part[] = ["workflow", "spec-template"]
const IMPORT = "file import.json"

const fileOf = (workspace: string): string => join(workspace, "docs", "agents", "constitution-check.json")

export function readState(workspace: string): State {
  const file = fileOf(workspace)
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}
}

/** Cut off halfway, the file still has its old text, and another session never reads half of it. */
export function writeWhole(file: string, text: string): void {
  mkdirSync(dirname(file), { recursive: true })
  const temp = `${file}.${process.pid}.tmp`
  writeFileSync(temp, text)
  renameSync(temp, file)
}

/** Changes the state as it is at this moment: another session can have saved since this one read it. */
export function changeState(workspace: string, change: (state: State) => State): void {
  const file = fileOf(workspace)
  const read = () => (existsSync(file) ? readFileSync(file, "utf8") : undefined)
  for (;;) {
    const before = read()
    const after = JSON.stringify(change(before === undefined ? {} : JSON.parse(before)), null, 2) + "\n"
    // it changed while `change` ran: once more, with the new one
    if (read() !== before) continue
    if (after !== before) writeWhole(file, after)
    return
  }
}

// The entries of now

/** An entry as the check compares it. `text` is what it says, without its name, where it comes from and what it overrules. */
export type Entry = { level: Level; part: Part; name: string; key: string; text: string; checksum: string }

export function entriesIn(files: Files, level: Level): Entry[] {
  return ALL.flatMap((part) => {
    const statements = new Map(entriesOf(files, part).map(({ name, group, statement, once }) => [name, statement && settled([group && `## ${group}`, statement, once && "Once per feature."].filter(Boolean).join("\n"))]))
    return partItems(files, level, part).filter((item) => item.text !== null).map((item): Entry => {
      const text = statements.get(item.name) ?? withoutName(item)
      return { level, part, name: item.name, key: `${part}/${item.name}`, text, checksum: checksum(text) }
    })
  })
}

function withoutName({ kind, name, text }: Item): string {
  if (kind === "term") return text!.slice(`**${name}**:`.length).trim()
  return name.startsWith("section ") ? text!.split("\n").slice(1).join("\n").trim() : text!
}

/** What an entry says, for a person: a component is known by its checksum only. */
export function shownText(files: Files, { level, part, name, text }: Entry): string {
  return part === "design-system" ? readable(files, { level, kind: "design", part, name, text }) : text
}

/** An entry without a statement says all it says with its name, so it is never the same as one with another name. */
const saysTheSame = (one: { name: string; checksum: string }, other: { name: string; checksum: string }): boolean =>
  one.checksum === other.checksum && (one.name === other.name || one.checksum !== checksum(""))

/** Both constitutions as they are merged, whatever is checked out in the folder of the docs home. */
export function mergedLevels(workspace: string): Levels {
  const levels = readLevels(workspace)
  const docsHome = docsHomeOf(readFileSync(join(workspace, "pipeline.yaml"), "utf8"))
  const folder = docsHome && folderOf(workspace, docsHome)
  return { ...levels, product: folder ? readCommit(folder, baseRefOf(folder)) : new Map() }
}

export const isConnected = ({ global, globalProblem }: Levels): boolean => global !== undefined || globalProblem !== undefined

export function openFeatures(workspace: string): string[] {
  const folder = join(workspace, "features", "open")
  const ids = existsSync(folder) ? readdirSync(folder).filter((name) => /^F-\d+$/.test(name)) : []
  return ids.sort((a, b) => Number(a.slice(2)) - Number(b.slice(2))).map((id) => join(folder, id))
}

// What overrules a global entry

/** `whole`: a complete part of the product replaces it. `isSeen`: the PM saw this very text when the feature overruled it. */
type Overruling = { by: "product"; entry: Entry } | { by: "whole" } | { by: "feature"; isSeen: boolean }

function overrulingsOf(levels: Levels, features: string[]): (entry: Entry) => Overruling | undefined {
  const inProduct = below(levels, new Map(entriesIn(levels.product, "product").map((entry) => [entry.key, entry])))
  const inFeatures = features.map((feature) => {
    const held = { product: featureFiles(feature, "product"), global: featureFiles(feature, "global") }
    // the product's own is left out: only what the feature itself overrules counts here
    const over = below({ global: levels.global, product: new Map(), feature: held }, new Map([...entriesIn(held.global, "global"), ...entriesIn(held.product, "product")].map((entry) => [entry.key, entry])))
    return { over, seen: readConstitutionRecord(feature).overruled }
  })
  return (entry) => {
    const overruling = inFeatures.filter(({ over }) => over(entry) !== undefined)
    if (overruling.length > 0) return { by: "feature", isSeen: overruling.some(({ seen }) => seen[entry.key] === itemOf(levels.global!, entry)) }
    const by = inProduct(entry)
    return by === "whole" ? { by } : by && { by: "product", entry: by }
  }
}

const itemOf = (files: Files, { level, part, name }: Entry): string | null | undefined => partItems(files, level, part).find((item) => item.name === name)?.text

/** What stands over a global entry. One that says the same overrules nothing, for example while an entry moves up. */
function below(levels: Levels, own: Map<string, Entry>): (entry: Entry) => Entry | "whole" | undefined {
  const layers = new Map<Part, Layer | undefined>(ALL.map((part) => [part, layersOf(levels, part).find((layer) => layer.level === "global")]))
  return (entry) => {
    const layer = layers.get(entry.part)
    if (!layer) return "whole"
    const point = layer.items.find(({ item }) => item.name === entry.name)?.by
    const over = point && own.get(`${entry.part}/${point.item.name}`)
    return over && !saysTheSame(over, entry) ? over : undefined
  }
}

// What the check has to look at

/**
 * `say`: what `due` prints; `import` is the record of an import, whose points are due. `record`: what the state holds once
 * the entry is checked, or right away when there is nothing to look at.
 */
export type Verdict = { entry: Entry; say: "due" | "overruled" | "import" | "nothing"; by?: Entry; record?: Known }

/** Every entry of now. A level that can't be read, or the global one that is not connected, has none. */
export function verdictsOf(levels: Levels, state: State, features: string[]): Verdict[] {
  const product = entriesIn(levels.product, "product")
  const verdicts = product.map((entry) => (state.product ? judged(entry, knownOf(entry, product, state.product)) : { entry, say: "nothing" as const, record: recordOf(entry) }))
  if (levels.global) {
    const global = entriesIn(levels.global, "global")
    const overruling = overrulingsOf(levels, features)
    verdicts.push(...global.map((entry) => judged(entry, knownOf(entry, global, state.global ?? {}), overruling(entry))))
  }
  return verdicts.map((verdict) => {
    if (verdict.entry.name !== IMPORT || verdict.say === "nothing") return verdict
    const isDue = ({ entry, say }: Verdict) => say === "due" && entry.level === verdict.entry.level && entry.part === "design-system" && entry.name !== IMPORT
    return { ...verdict, say: verdicts.some(isDue) ? "import" : "nothing" }
  })
}

/** Where an entry stands, without a space or a bracket. */
const placeOf = ({ level, part, name }: Entry): string => `${level}/${part}/${encodeURIComponent(name)}`

/** What `due` puts behind a line: it stands for the entry with this very text, and with the text that overrules it. */
export const markOf = ({ entry, by }: Verdict): string => `${placeOf(entry)}@${[entry, ...(by ? [by] : [])].map(({ checksum }) => checksum).join("+")}`

/** The entries the marks stand for, whatever text they have now. A mark that stands for none is an error. */
export function markedEntries(marks: string[], levels: Levels): Set<string> {
  const entries = [...entriesIn(levels.product, "product"), ...(levels.global ? entriesIn(levels.global, "global") : [])]
  const places = new Map(entries.map((entry) => [placeOf(entry), levelKeyOf(entry)]))
  return new Set(marks.flatMap((mark) => {
    const place = mark.match(/^((?:product|global)\/[a-z-]+\/[^\s[\]@]+)@[0-9a-f]{12}(?:\+[0-9a-f]{12})?$/)?.[1]
    if (place && places.has(place)) return [places.get(place)!]
    // whether it is there can't be told now, so it stays due
    if (place?.startsWith("global/") && levels.globalProblem !== undefined) return []
    throw new Error(`${JSON.stringify(mark)} is no mark of an entry; copy it from the line of \`due\``)
  }))
}

export const levelKeyOf = ({ level, key }: Entry): string => `${level} ${key}`

const recordOf = ({ level, checksum, name }: Entry, overruled = false): Known => ({ checksum, name, ...(level === "global" && { overruled }) })

function judged(entry: Entry, known: Known | undefined, overruling?: Overruling): Verdict {
  const isSame = known?.checksum === entry.checksum
  if (overruling?.by === "whole") return { entry, say: "nothing", record: recordOf(entry, true) }
  if (overruling?.by === "feature") {
    // the old text stays known, so that a change the PM did not see is shown once the feature is merged
    const record = overruling.isSeen ? recordOf(entry, true) : known && { checksum: known.checksum, name: entry.name, overruled: true }
    return { entry, say: "nothing", record }
  }
  if (overruling) return { entry, say: isSame ? "nothing" : "overruled", by: overruling.entry, record: recordOf(entry, true) }
  const isDue = !UNCHECKED.includes(entry.part) && (!isSame || known.overruled)
  return { entry, say: isDue ? "due" : "nothing", record: recordOf(entry) }
}

/** What the state knows of the entry, also under the name it had before. */
function knownOf(entry: Entry, now: Entry[], known: KnownEntries): Known | undefined {
  if (known[entry.key]) return known[entry.key]
  const before = goneIn(known, now).filter(({ key, known }) => saysTheSame(known, entry) && isUnchecked(key) === UNCHECKED.includes(entry.part))
  return (before.find(({ known }) => !known.overruled) ?? before[0])?.known
}

const isUnchecked = (key: string): boolean => UNCHECKED.some((part) => key.startsWith(`${part}/`))

function goneIn(known: KnownEntries, now: Entry[]): { key: string; known: Known }[] {
  const keys = new Set(now.map(({ key }) => key))
  return Object.entries(known).filter(([key]) => !keys.has(key)).map(([key, known]) => ({ key, known }))
}

/** The state with what needs no look, and with the new names of what was renamed. */
export function settledState(levels: Levels, state: State, features: string[], isChecked: (verdict: Verdict) => boolean = () => false): State {
  const next: State = { ...state, product: withNewNames(state.product ?? {}, entriesIn(levels.product, "product")) }
  if (levels.global) next.global = withNewNames(state.global ?? {}, entriesIn(levels.global, "global"))
  for (const verdict of verdictsOf(levels, state, features)) {
    const { entry, say, record } = verdict
    if (record && (say === "nothing" || isChecked(verdict))) next[entry.level]![entry.key] = record
  }
  return next
}

/** Only one new entry with the text of a gone one is certainly its new name. */
function withNewNames(known: KnownEntries, now: Entry[]): KnownEntries {
  const names = now.map(({ name }) => name)
  const added = now.filter(({ key }) => !known[key])
  const renamed = goneIn(known, now).flatMap(({ key, known: old }) => {
    const [target, ...others] = added.filter((entry) => saysTheSame({ ...old, name: nameIn(key) }, entry))
    return target && others.length === 0 && !names.includes(old.name) ? [[key, { ...old, name: target.name }]] : []
  })
  return { ...known, ...Object.fromEntries(renamed) }
}

export const nameIn = (key: string): string => key.slice(key.indexOf("/") + 1)

// Entries on a branch, and the state of a feature's plan

/** What the branch adds to the constitution: neither the state it started from nor the merged one has it. */
export function addedOn(repo: string, tip: string, level: Level): Entry[] {
  const base = baseRefOf(repo)
  const held = [base, commonOf(repo, base, tip)].flatMap((commit) => entriesIn(readCommit(repo, commit), level).map(({ key }) => key))
  return entriesIn(readCommit(repo, tip), level).filter(({ key }) => !held.includes(key))
}

/** Marks what the branch adds as checked: moved and migrated entries are not new. */
export function mark(workspace: string, level: Level, repo: string, branch: string): void {
  const tip = commitOf(repo, `refs/heads/${branch}`) ?? commitOf(repo, `refs/remotes/origin/${branch}`)
  if (!tip) throw new Error(`${repo}: it has no branch ${branch}`)
  const merged = level === "product" ? entriesIn(readCommit(repo, baseRefOf(repo)), level).map((entry) => [entry.key, recordOf(entry)]) : []
  const added = addedOn(repo, tip, level).map((entry) => [entry.key, { ...recordOf(entry), waits: true }])
  // without a state, the entries the product has already would be new to the next check
  changeState(workspace, (state) => ({ ...state, [level]: { ...(state[level] ?? Object.fromEntries(merged)), ...Object.fromEntries(added) } }))
}

const snapshotOf = (feature: string): string => join(feature, "constitution", "at-plan.json")

/** Without `global` when it can't be read: what came to it since is not known then. */
export function snapshot(workspace: string, feature: string): void {
  const levels = mergedLevels(workspace)
  const all = settledState(levels, {}, [feature], () => true)
  const state: State = { product: all.product, ...(levels.globalProblem === undefined && { global: all.global ?? {} }) }
  writeWhole(snapshotOf(feature), JSON.stringify(state, null, 2) + "\n")
}

/** What came or changed since the snapshot and holds for the feature, without what the feature itself brought. */
export function since(workspace: string, feature: string): Entry[] {
  if (!existsSync(snapshotOf(feature))) return []
  const planned: State = JSON.parse(readFileSync(snapshotOf(feature), "utf8"))
  const own = (["product", "global"] as const).flatMap((level) => entriesIn(featureFiles(feature, level), level))
  const isOwn = (entry: Entry) => own.some(({ level, key, checksum }) => level === entry.level && key === entry.key && checksum === entry.checksum)
  const levels = mergedLevels(workspace)
  return verdictsOf(planned.global ? levels : { ...levels, global: undefined }, planned, [feature])
    .filter(({ entry, say }) => say === "due" && !isOwn(entry)).map(({ entry }) => entry)
}
