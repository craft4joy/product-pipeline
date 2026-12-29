// Usage: node scripts/constitution.ts read <workspace> [--feature <folder>] [--product <folder>] [--parts <names with commas>|all]
// Prints the global, the product and the feature constitution, with what each entry is overruled by. Without --parts:
// the glossary, the core principles and the interaction principles. --product: a worktree in place of the normal folder.
// With --feature also the entries of other open features the PM was not told about, and the global entries this feature
// overrules that changed since its last run; the run saves their new text in the feature's record, so each comes once.
//        node scripts/constitution.ts design <workspace> --to <folder> [--feature <folder>] [--product <folder>]
// Makes the folder hold the design system that counts, with `tokens.css` made from its tokens, and prints
// `design-system: <checksum>`. Without a design system it writes nothing and prints `none`.
import { existsSync, readdirSync } from "node:fs"
import { basename, join, resolve } from "node:path"
import { DESIGN_FOLDER, entriesOf, type Files, linesOf, type Part, PARTS, saveDesign, textAt } from "./constitution-files.ts"
import { featureFiles, type Item, partItems, readable, readConstitutionRecord, saveConstitutionRecord, toldKey } from "./constitution-items.ts"
import { tokensCss } from "./design-tokens.ts"
import { designChecksum, designFiles, isComplete, type Layer, layersOf, type Levels, readLevels, TEMPLATE } from "./levels.ts"

const USAGE = `Usage: node scripts/constitution.ts read <workspace> [--feature <folder>] [--product <folder>] [--parts <names with commas>|all]
       node scripts/constitution.ts design <workspace> --to <folder> [--feature <folder>] [--product <folder>]`
const ALL = Object.keys(PARTS) as Part[]
const ALWAYS: Part[] = ["core-principles", "interaction-principles", "glossary"]

function read(workspace: string, { feature, product, parts = ALWAYS }: Options): string {
  const levels = readLevels(workspace, { feature, product })
  const layers = parts.flatMap((part) => layersOf(levels, part).map((layer) => ({ part, layer })))
  const constitution = (level: Layer["level"], title: string) =>
    block(title, layers.filter(({ layer }) => layer.level === level).map(({ part, layer }) => partText(layer, part)))
  return [
    constitution("global", "Global constitution"),
    constitution("product", "Product constitution"),
    constitution("feature", "Feature constitution"),
    ...(feature ? [block("Changed below you", changedBelow(feature, levels)), block("Other open features", [otherFeatures(workspace, feature, parts).join("\n")])] : []),
    levels.globalProblem ? `The global constitution can't be read: ${levels.globalProblem}` : "",
  ].filter(Boolean).join("\n\n")
}

/** Empty when nothing stands under the title. */
function block(title: string, texts: string[]): string {
  const filled = texts.filter(Boolean)
  return filled.length > 0 ? [`# ${title}`, ...filled].join("\n\n") : ""
}

// One part of a level

function partText({ level, meant, files, items }: Layer, part: Part): string {
  const mark = (name: string): string => {
    const found = items.find(({ item }) => item.name === name)
    if (found?.isRemoved) return " (removed by the feature)"
    return found?.by ? ` (overruled by the ${found.by.level}: ${found.by.item.name})` : ""
  }
  const text = textAt(files, PARTS[part].file)
  const named = (kind: string) => items.flatMap(({ item }) => (item.name.startsWith(`${kind} `) ? [`\`${item.name.slice(kind.length + 1)}\`${mark(item.name)}`] : []))
  const list = (title: string, names: string[]) => (names.length > 0 ? `${title}: ${names.join(", ")}` : "")
  const body = [
    shown(text, part, { mark, isGlobal: level === "global" }),
    ...(part === "design-system" ? [list("Tokens", named("token")), list("Components", named("component"))] : []),
  ].filter(Boolean)
  if (body.length === 0) return ""
  return [`## ${PARTS[part].title}${level === "feature" && meant === "global" ? " (for all products)" : ""}`, ...body].join("\n\n")
}

/**
 * The file as it is written, under the heading of its part: without its title, every heading one level lower, and the
 * marks behind the names. Lists that name features and behaviours of the global constitution's own workspace are left out.
 */
function shown(text: string, part: Part, { mark, isGlobal }: { mark: (name: string) => string; isGlobal: boolean }): string {
  let isLeftOut = false
  let hasTitle = false
  const lines = linesOf(text).flatMap((line) => {
    const [, marks, name] = (!line.inCode && line.text.match(/^(#+) +(.+?)\s*$/)) || []
    if (marks && marks.length <= 4) isLeftOut = isGlobal && marks.length === 4 && ["Generalises", "Exceptions"].includes(name)
    if (isLeftOut) return []
    if (marks === "#" && !hasTitle) {
      hasTitle = true
      return []
    }
    if (marks) return [`#${marks} ${name}${part === "design-system" ? (marks === "##" ? mark(`section ${name}`) : "") : marks === "###" ? mark(name) : ""}`]
    const term = part === "glossary" && !line.inCode && line.text.match(/^\*\*(.+?)\*\*:/)
    if (term) return [term[0] + mark(term[1]) + line.text.slice(term[0].length)]
    return [line.text]
  })
  return lines.join("\n").trim()
}

// What the PM has not seen yet

/** Global entries this feature overrules, each with both texts, when they are new or changed since the last run. Saves what is there now. */
function changedBelow(feature: string, levels: Levels): string[] {
  if (!levels.global) return []
  const record = readConstitutionRecord(feature)
  const now: { [key: string]: string } = {}
  const changed: string[] = []
  for (const part of ALL) {
    const layers = layersOf(levels, part)
    const global = layers.find((layer) => layer.level === "global")
    if (!global) continue
    const own = layers.filter((layer) => layer.level === "feature").flatMap((layer) => layer.items.map((held) => ({ ...held, files: layer.files })))
    for (const { item, overrules, files } of own)
      for (const name of new Set([item.name, ...overrules])) {
        const key = `${part}/${name}`
        // held for the product and for all products: the product's, which counts, comes first
        if (key in now) continue
        // empty while the global constitution has none, so that a new one is noticed
        const below = global.items.find((other) => other.item.name === name)?.item
        const text = below?.text ?? ""
        const known = record.overruled[key]
        if (below && known !== undefined && known !== text) changed.push(`## ${PARTS[part].title}: ${name}\n\nThe global constitution now says:\n\n${readable(global.files, below)}\n\nThis feature overrules it with:\n\n${readable(files, item)}`)
        now[key] = text
      }
  }
  saveConstitutionRecord(feature, { ...record, overruled: now })
  return changed
}

/** `text` is what tells whether two features hold the same. */
type Held = { part: Part; name: string; statement: string; text: string }

/** One line for each entry of another open feature in these parts, without those the PM was told about and those this feature holds too. */
function otherFeatures(workspace: string, feature: string, parts: Part[]): string[] {
  const folder = join(workspace, "features", "open")
  const own = basename(resolve(feature))
  const ids = existsSync(folder) ? readdirSync(folder).filter((name) => /^F-\d+$/.test(name) && name !== own) : []
  const { told } = readConstitutionRecord(feature)
  const copies = heldBy(feature, parts)
  const isCopy = ({ part, name, text }: Held) => copies.some((copy) => copy.part === part && copy.name === name && copy.text === text)
  return ids.sort((a, b) => Number(a.slice(2)) - Number(b.slice(2))).flatMap((id) =>
    heldBy(join(folder, id), parts)
      .filter((held) => !told.includes(toldKey(id, held.name)) && !isCopy(held))
      .map(({ part, name, statement }) => `${id}: ${part}: ${name}${statement && `: ${statement.replace(/\s+/g, " ")}`}`))
}

function heldBy(feature: string, parts: Part[]): Held[] {
  return (["product", "global"] as const).flatMap((level) => {
    const files = featureFiles(feature, level)
    return parts.flatMap((part) => heldIn(files, part, partItems(files, level, part)))
  })
}

function heldIn(files: Files, part: Part, items: Item[]): Held[] {
  const there = items.flatMap(({ name, text }) => (text === null ? [] : [{ name, text }]))
  const whole = "a complete one, in place of the whole part"
  if (part === "design-system") {
    // an import holds hundreds of points
    if (isComplete(files, part)) return [{ part, name: PARTS[part].title, statement: whole, text: JSON.stringify(there) }]
    return there.map(({ name, text }) => ({ part, name, text, statement: pointIn(name, text) }))
  }
  if (part === "glossary") return there.map(({ name, text }) => ({ part, name, text, statement: text.replace(/^\*\*.+?\*\*:\s*/, "") }))
  // where an entry comes from may differ in a copy
  return entriesOf(files, part).map(({ name, statement }) => ({ part, name, text: statement, statement: part === "spec-template" && name === TEMPLATE ? whole : statement }))
}

/** A component and a file are known by their checksum, which says nothing to a reader. */
function pointIn(name: string, text: string): string {
  if (name.startsWith("token ")) {
    const token = JSON.parse(text)
    // a group has no value, only what it says of itself
    return JSON.stringify(token.$value ?? token)
  }
  return name.startsWith("section ") ? text.split("\n").slice(1).join("\n").trim() : ""
}

// The design system that counts

function design(workspace: string, { feature, product }: Options, to: string): string {
  const levels = readLevels(workspace, { feature, product })
  const files = designFiles(levels)
  const problem = levels.globalProblem ? `\nThe global constitution can't be read: ${levels.globalProblem}` : ""
  if (files.size === 0) return `none${problem}`
  const written: Files = new Map([...files].map(([path, content]) => [path.slice(DESIGN_FOLDER.length), content]))
  const tokens = written.get("tokens.json")?.toString().replace(/^\uFEFF/, "")
  if (tokens) written.set("tokens.css", Buffer.from(tokensCss(JSON.parse(tokens))))
  saveDesign(to, written)
  return `design-system: ${designChecksum(levels)}${problem}`
}

// The command line

type Options = { feature?: string; product?: string; parts?: Part[]; to?: string }

/** Undefined when they don't fit. */
function optionsOf(args: string[]): Options | undefined {
  const options: Options = {}
  for (let at = 0; at < args.length; at += 2) {
    const [flag, value] = args.slice(at, at + 2)
    if (!value) return undefined
    if (flag === "--parts") {
      const names = value === "all" ? ALL : value.split(",").map((name) => name.trim())
      if (!names.every((name) => ALL.includes(name as Part))) return undefined
      options.parts = ALL.filter((part) => names.includes(part))
    } else if (flag === "--to") options.to = value
    else if ((flag === "--feature" || flag === "--product") && existsSync(value)) options[flag === "--feature" ? "feature" : "product"] = value
    else return undefined
  }
  return options
}

try {
  const [command, workspace, ...args] = process.argv.slice(2)
  const options = optionsOf(args)
  const fits = command === "read" ? !options?.to : command === "design" && options?.to && !options.parts
  if (!fits || !workspace || !existsSync(workspace) || !options) {
    console.error(USAGE)
    process.exitCode = 2
  } else {
    const text = options.to ? design(workspace, options, options.to) : read(workspace, options)
    if (text) console.log(text)
  }
} catch (error) {
  console.error((error as Error).message)
  process.exitCode = 2
}
