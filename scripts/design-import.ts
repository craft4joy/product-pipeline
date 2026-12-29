// Usage: node scripts/design-import.ts inspect <export> [--last <design-system folder>] [--level <constitution folder>]
//        node scripts/design-import.ts convert <export> <target> [--last <folder> | --replaces <folder>] [--level <folder>] [--take <json file>]
//        node scripts/design-import.ts finish <export> <target> <map.json> [--seen <seen.json>] [--level <folder>]
// Brings a design system made with Claude into the constitution's format (references/design-import.md). `--last` is the
// design system the constitution holds now: the import is compared with it. `--replaces` names it when the export is a
// different design system: nothing of it stays. `--level` is the constitution of the level: a feature folder holds only the
// entries it changes, and texts can have gone to the others.
// `convert` takes over tokens, components, CSS and fonts. Where both sides changed the same it prints one line for each,
// `<state>: <key>: <in the constitution> / <in the export>`, writes nothing and exits 1; `--take` answers with
// { "<key>": "export" | "constitution" }. Next to the target it writes seen.json, the design system it found.
// `finish` notes in import.json what the next import is compared with. `map.json` says for each section of the export's texts
// and each file `convert` leaves alone where it went, { "to": ["<part>/<name>"] }, or { "leftOut": "<why>" }. In a feature
// folder it notes from seen.json what the product had, so that what comes into the product since is asked about.
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { basename, dirname, join, resolve } from "node:path"
import { checksum, DESIGN_FOLDER, type Files, type Part, PARTS, readFolder, saveDesign, settled } from "./constitution-files.ts"
import { asWholeDesign, type Item, noteSeenDesign, partItems, sectionsOf, textIn, withItem } from "./constitution-items.ts"
import { toW3c, valueIn } from "./design-tokens.ts"

const USAGE = `Usage: node scripts/design-import.ts inspect <export> [--last <design-system folder>] [--level <constitution folder>]
       node scripts/design-import.ts convert <export> <target design-system folder> [--last <folder> | --replaces <folder>] [--level <folder>] [--take <json: key to "export" or "constitution">]
       node scripts/design-import.ts finish <export> <target design-system folder> <map.json> [--seen <seen.json>] [--level <folder>]`
const RECORD = `${DESIGN_FOLDER}import.json`

// The export

/** `files` is what the script converts, as a constitution holds it. `texts`: the sections and the files it leaves to the AI. */
type Export = { name: string; version: unknown; files: Files; texts: Map<string, string>; sections: string[]; generated: string[] }

class NoExport extends Error {}

function readExport(folder: string): Export {
  const missing = (what: string) => new NoExport(`${folder}: no design system made with Claude (${what})`)
  if (!existsSync(folder) || !statSync(folder).isDirectory()) throw missing("the folder is not there")
  const json = (file: string) => {
    if (!existsSync(join(folder, file))) throw missing(`no ${file}`)
    try {
      return JSON.parse(readFileSync(join(folder, file), "utf8").replace(/^\uFEFF/, ""))
    } catch {
      throw missing(`${file} is not valid JSON`)
    }
  }
  const tokens = json("tokens.json")
  if (!Array.isArray(tokens?.color?.tokens)) throw missing("no color.tokens in tokens.json")
  const manifest = json("manifest.json")
  if (!Array.isArray(manifest?.components)) throw missing("no components in manifest.json")

  const components: string[] = manifest.components.map((component: { name: string }) => component.name)
  const files: Files = new Map([[`${DESIGN_FOLDER}tokens.json`, Buffer.from(JSON.stringify(toW3c(tokens), null, 2) + "\n")]])
  const texts = new Map<string, string>()
  const generated: string[] = []
  // a folder such as .git is no part of the design system
  const paths = [...readFolder(folder)].filter(([path]) => path !== "tokens.json" && !/(?:^|\/)\./.test(path)).sort(([a], [b]) => (a < b ? -1 : 1))
  for (const [path, content] of paths) {
    const [top, name, ...rest] = path.split("/")
    if (top === "fonts" || (top === "components" && (rest.length === 0 || components.includes(name)))) files.set(DESIGN_FOLDER + path, content)
    else if (path.endsWith(".md") && top !== "api" && !content.toString("utf8", 0, 100).includes("@generated")) for (const [key, text] of textsOf(path, content.toString())) texts.set(key, text)
    else generated.push(path)
  }
  const sections = [...texts.keys()]
  for (const path of generated) texts.set(path, checksum(readFileSync(join(folder, path))))
  return { name: tokens.name ?? manifest.name, version: tokens.version, files, texts, sections, generated }
}

/** The sections as `<file>#<heading>`, what stands before the first one as `<file>#`. */
function textsOf(path: string, markdown: string): [string, string][] {
  const sections = sectionsOf(markdown)
  const intro = settled(markdown.slice(0, sections[0]?.start))
  const isOnlyTitle = /^(?:# .*)?$/.test(intro)
  const seen = new Map<string, number>()
  return [
    ...(isOnlyTitle ? [] : [[`${path}#`, intro] as [string, string]]),
    ...sections.map(({ heading, text }): [string, string] => {
      const count = (seen.get(heading) ?? 0) + 1
      seen.set(heading, count)
      return [`${path}#${heading}${count > 1 ? ` (${count})` : ""}`, text]
    }),
  ]
}

// The constitution's side

/**
 * What a point was at the last import: `source` is the checksum of the export's text, `written` that of the constitution's
 * right after it, null when it was absent there: then nothing of the export was taken over, and what stands there later is
 * the PM's. `convert` leaves `written` out where it takes something over, and `finish` fills it in. `kept`: the
 * constitution's text stood against the export's, so `written` stays the older one, and the next change is asked about.
 */
type Noted = { source: string; written?: string | null; kept?: true; to?: string[]; leftOut?: string }
type ImportRecord = { name?: string; version?: unknown; points: { [key: string]: Noted } }

const TEXT_PARTS = (Object.keys(PARTS) as Part[]).filter((part) => part !== "design-system")

/** The parts next to a design system, where its texts can have gone to. */
function readParts(constitution: string): Files {
  const files = TEXT_PARTS.map((part) => PARTS[part].file).filter((file) => existsSync(join(constitution, file)))
  return new Map(files.map((file) => [file, readFileSync(join(constitution, file))]))
}

/** The design system with the parts next to it: those of the level, with what stands or is removed next to `folder` on top. */
function readDesign(folder: string, level?: string): Files {
  const own = readParts(dirname(folder))
  let files = level === undefined ? own : readParts(level)
  if (level !== undefined) for (const item of TEXT_PARTS.flatMap((part) => partItems(own, "product", part))) files = withItem(files, item, own)
  return new Map([...files, ...[...readFolder(folder)].map(([path, content]): [string, Buffer] => [DESIGN_FOLDER + path, content])])
}

const recordIn = (files: Files): ImportRecord => ({ points: {}, ...JSON.parse(files.get(RECORD)?.toString() ?? "{}") })

const pointsIn = (files: Files): Item[] => partItems(files, "product", "design-system").filter(({ name }) => name !== "file import.json")

function textAt(files: Files, key: string): string | null {
  const [part, ...name] = key.split("/")
  const kind = part === "design-system" ? "design" : part === "glossary" ? "term" : "entry"
  return textIn(files, { level: "product", kind, part: part as Part, name: name.join("/"), text: null })
}

const summed = (text: string | null | undefined): string | null => (text === null || text === undefined ? null : checksum(text))
const summedAt = (files: Files, keys: string[] = []): string => checksum(keys.map((key) => textAt(files, key) ?? "").join("\n"))

// Comparing

type State = "unchanged" | "new" | "changed in the export" | "changed in the constitution" | "changed in both" | "removed in the export" | "removed in the export, changed in the constitution"
type Point = { key: string; state: State }

/** Every point of the export, and those that only the last import had. What the constitution has of its own is no point. */
function compare(from: Export, last?: Files): Point[] {
  const { points: noted } = last ? recordIn(last) : { points: {} }
  const now = new Map([...pointsIn(from.files).map(({ name, text }): [string, string] => [name, text!]), ...from.texts])
  const held = new Map(last ? pointsIn(last).map(({ name, text }) => [name, text]) : [])
  return [...new Set([...now.keys(), ...Object.keys(noted)])].map((key) => {
    const before = noted[key]
    const source = summed(now.get(key))
    const isText = from.texts.has(key) || before?.to !== undefined || before?.leftOut !== undefined
    if (isText) return { key, state: before ? stateOf(before, source, summedAt(last!, before.to)) : "new" }
    const here = summed(held.get(key))
    if (!before) return { key, state: here === null ? "new" : here === source ? "unchanged" : "changed in both" }
    // without a `finish` nothing says what was written: what differs from the export's text can be the PM's
    const written = before.written === undefined ? before.source : before.written
    return { key, state: stateOf({ ...before, written }, source, here, here === source) }
  })
}

function stateOf({ source, written }: Noted, now: string | null, here: string | null, isSame = false): State {
  if (isSame) return "unchanged"
  // absent right after the import: the feature left it out, which stands against the export
  const isChangedHere = written === null || (written !== undefined && written !== here)
  if (now === null) return isChangedHere && here !== null ? "removed in the export, changed in the constitution" : "removed in the export"
  if (now !== source) return isChangedHere ? "changed in both" : "changed in the export"
  return isChangedHere ? "changed in the constitution" : "unchanged"
}

const isDouble = (state: State): boolean => state === "changed in both" || state === "removed in the export, changed in the constitution"

// The commands

function inspect(from: Export, last?: Files): string {
  const { name, version, sections, generated } = from
  return JSON.stringify({ name, version, same: last !== undefined && recordIn(last).name === name, points: compare(from, last), sections, generated }, null, 2)
}

type Side = "export" | "constitution"

/** Returns the questions that `take` does not answer; with none it has written the target. */
function convert(from: Export, folder: string, target: string, { take, last: lastFolder, replaces, level }: Options): string[] {
  const last = lastFolder === undefined ? undefined : readDesign(lastFolder, level)
  const points = compare(from, last)
  const open = points.filter(({ key, state }) => isDouble(state) && !take[key])
  if (open.length > 0) return open.map(({ key, state }) => `${state}: ${key}: ${bothSides(key, from, folder, last!, lastFolder!)}`)

  const { points: noted } = last ? recordIn(last) : { points: {} }
  const items = new Map(pointsIn(from.files).map((item) => [item.name, item]))
  const record: ImportRecord = { name: from.name, version: from.version, points: {} }
  // without a last one the converted files stay as they are
  let files = last ?? from.files
  for (const { key, state } of points) {
    const item = items.get(key)
    const isTaken = state === "new" || state === "changed in the export" || state === "removed in the export" || (isDouble(state) && take[key] === "export")
    if (last && isTaken && !from.texts.has(key) && !isTextOf(noted[key])) files = withItem(files, item ?? { level: "product", kind: "design", part: "design-system", name: key, text: null }, from.files)
    const source = summed(item?.text ?? from.texts.get(key))
    if (source !== null) record.points[key] = notedNow(state, isTaken, source, noted[key])
  }
  const own = new Map([...asWholeDesign(files)].filter(([path]) => path.startsWith(DESIGN_FOLDER)).map(([path, content]) => [path.slice(DESIGN_FOLDER.length), content]))
  own.set("import.json", Buffer.from(rendered(record)))
  const found = last ?? (replaces === undefined ? new Map() : readDesign(replaces))
  saveDesign(target, own)
  writeFileSync(join(dirname(target), "seen.json"), JSON.stringify(seenIn(found), null, 2) + "\n")
  return []
}

const seenIn = (files: Files): { [name: string]: string } => Object.fromEntries(partItems(files, "product", "design-system").flatMap(({ name, text }) => (text === null ? [] : [[name, text]])))

const isTextOf = (noted?: Noted): boolean => noted?.to !== undefined || noted?.leftOut !== undefined

function notedNow(state: State, isTaken: boolean, source: string, before?: Noted): Noted {
  if (isTaken) return { source }
  if (state === "unchanged") {
    const { kept, ...rest } = before ?? { source }
    return { ...rest, source }
  }
  return { ...before, source, written: before?.written === undefined ? source : before.written, kept: true }
}

const rendered = (record: ImportRecord): string => JSON.stringify(record, null, 2) + "\n"

/** The constitution's text and the export's: of a token its values, of anything else where it stands. */
function bothSides(key: string, from: Export, folder: string, last: Files, lastFolder: string): string {
  const id = key.slice(key.indexOf(" ") + 1)
  if (key.startsWith("token ")) return valuesOf(textAt(last, `design-system/${key}`), textAt(from.files, `design-system/${key}`))
  const inFolder = key.startsWith("component ") ? `components/${id}` : key.startsWith("file ") ? id : undefined
  const here = inFolder === undefined ? (recordIn(last).points[key]?.to?.join(", ") ?? "(left out)") : textAt(last, `design-system/${key}`) === null ? "(removed)" : join(lastFolder, inFolder)
  const isGone = inFolder === undefined ? !from.texts.has(key) : textAt(from.files, `design-system/${key}`) === null
  return `${here} / ${isGone ? "(removed)" : join(folder, inFolder ?? key)}`
}

/** The values that differ, those of another theme than the first with its name; else what differs around them. */
function valuesOf(here: string | null, there: string | null): string {
  const [mine, theirs] = [here, there].map((text) => (text === null ? undefined : JSON.parse(text)))
  if (!mine || !theirs || !("$value" in mine) || !("$value" in theirs)) return `${here ?? "(removed)"} / ${there ?? "(removed)"}`
  const themes = [...new Set([mine, theirs].flatMap((token) => Object.keys(token.$extensions?.["product-pipeline"]?.themes ?? {})))]
  const differing = (themes.length > 0 ? themes : [undefined]).map((theme) => [theme, valueIn(mine, theme), valueIn(theirs, theme)] as const).filter(([, a, b]) => a !== b)
  if (differing.length === 0) return mine.$description === theirs.$description ? `${here} / ${there}` : `${mine.$description ?? "(no note)"} / ${theirs.$description ?? "(no note)"}`
  const side = (at: 1 | 2) => differing.map((found) => (found[0] === undefined || found[0] === themes[0] ? found[at] : `${found[0]} ${found[at]}`)).join(", ")
  return `${side(1)} / ${side(2)}`
}

type Answer = { to?: unknown; leftOut?: unknown }

/** Prints what is missing and returns 1, or writes import.json, prints what was left out and returns 0. */
function finish(from: Export, target: string, map: { [key: string]: Answer }, { level, seen }: Options): number {
  const files = readDesign(target, level)
  const draft = recordIn(files).points
  const isAnswer = (answer?: Answer) => (Array.isArray(answer?.to) && answer.to.length > 0 && answer.to.every(isKey)) || (typeof answer?.leftOut === "string" && answer.leftOut.trim() !== "")
  const missing = [...from.texts.keys()].filter((key) => !isAnswer(map[key]))
  // a place the PM removed after an earlier import stays noted, so that the next change is asked about
  const placesOf = (key: string) => (Array.isArray(map[key]?.to) ? map[key].to : []).filter((place) => !(draft[key]?.kept && draft[key].to?.includes(place)))
  const lost = [...new Set([...from.texts.keys()].flatMap(placesOf))].filter((place) => isKey(place) && textAt(files, place) === null)
  if (missing.length > 0 || lost.length > 0) {
    console.log([...missing.map((key) => `missing: ${key}`), ...lost.map((key) => `not there: ${key}`)].join("\n"))
    return 1
  }

  const points: ImportRecord["points"] = {}
  const absent: string[] = []
  for (const { name, text } of pointsIn(from.files)) {
    const written = textAt(files, `design-system/${name}`)
    if (written === null) absent.push(name)
    // what `convert` took, also when the export changed since
    const source = draft[name]?.source ?? checksum(text!)
    // one noted as absent counts as taken over only with the export's own text; any other is the PM's
    const isKept = draft[name]?.kept && !(draft[name].written === null && summed(written) === source)
    points[name] = isKept ? draft[name] : { source, written: summed(written), ...(written === null && { kept: true }) }
  }
  for (const [key, text] of from.texts) {
    const { to, leftOut } = map[key] as { to?: string[]; leftOut?: string }
    const { source, written, kept } = draft[key]?.kept ? draft[key] : { source: draft[key]?.source ?? checksum(text), written: summedAt(files, to), kept: undefined }
    points[key] = { source, written, ...(kept && { kept }), ...(to ? { to } : { leftOut }) }
  }
  saveDesign(target, new Map(readFolder(target)).set("import.json", Buffer.from(rendered({ name: from.name, version: from.version, points }))))
  const constitution = dirname(resolve(target))
  // the record of a feature is about the product, not about the global constitution. Without seen.json nothing counts as
  // seen: `write` then asks before anything of the product goes
  if (basename(constitution) === "product" && basename(dirname(constitution)) === "constitution") noteSeenDesign(dirname(dirname(constitution)), seen === undefined ? {} : jsonIn(seen))
  const left = [...from.texts.keys()].filter((key) => !map[key].to)
  console.log([...absent.map((name) => `absent: ${name}`), ...left.map((key) => `left out: ${key}: ${map[key].leftOut}`), "Written."].join("\n"))
  return 0
}

const isKey = (key: unknown): boolean => typeof key === "string" && key.includes("/") && Object.keys(PARTS).includes(key.split("/")[0])

// The command line

const jsonIn = (text: string): any => JSON.parse(text.trimStart().startsWith("{") ? text : readFileSync(text, "utf8"))

type Options = { last?: string; replaces?: string; level?: string; seen?: string; take: { [key: string]: Side } }

/** Undefined when they don't fit. */
function optionsOf(args: string[], allowed: string[]): Options | undefined {
  const options: Options = { take: {} }
  for (let at = 0; at < args.length; at += 2) {
    const [flag, value] = args.slice(at, at + 2)
    if (!value || !allowed.includes(flag)) return undefined
    if (flag === "--take") options.take = jsonIn(value)
    else if (existsSync(value)) options[flag.slice(2) as "last" | "replaces" | "level" | "seen"] = value
    else return undefined
  }
  const sides = Object.values(options.take)
  return !(options.last && options.replaces) && sides.every((side) => side === "export" || side === "constitution") ? options : undefined
}

/** Runs the command and returns the exit code; undefined for a wrong call. */
function run([command, folder, ...args]: string[]): number | undefined {
  if (!folder) return undefined
  if (command === "inspect") {
    const options = optionsOf(args, ["--last", "--level"])
    if (!options) return undefined
    console.log(inspect(readExport(folder), options.last === undefined ? undefined : readDesign(options.last, options.level)))
    return 0
  }
  const [target, ...rest] = args
  if (!target || target.startsWith("--")) return undefined
  if (command === "convert") {
    const options = optionsOf(rest, ["--last", "--replaces", "--level", "--take"])
    if (!options) return undefined
    const open = convert(readExport(folder), folder, target, options)
    if (open.length > 0) console.log(open.join("\n"))
    return open.length > 0 ? 1 : 0
  }
  const [map, ...others] = rest
  const options = optionsOf(others, ["--seen", "--level"])
  return command === "finish" && map && options ? finish(readExport(folder), target, jsonIn(map), options) : undefined
}

try {
  const code = run(process.argv.slice(2))
  if (code === undefined) console.error(USAGE)
  process.exitCode = code ?? 2
} catch (error) {
  console.error((error as Error).message)
  process.exitCode = error instanceof NoExport ? 1 : 2
}
