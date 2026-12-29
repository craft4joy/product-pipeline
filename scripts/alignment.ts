// The constitution alignment: the feature the check opens for what it found, and the features split off from it.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { basename, join } from "node:path"
import { openFeatures, writeWhole } from "./check-state.ts"
import type { Part } from "./constitution-files.ts"
import type { Level } from "./constitution-items.ts"

const LABELS = { conflict: "conflict", look: "needs a look at the code", overruled: "overruled", "out of date": "out of date" }
export type Kind = keyof typeof LABELS
export const KINDS = Object.keys(LABELS) as Kind[]

/** `below`: lines that belong to it, for example the two texts of an overruled entry. */
export type Finding = { level: Level; part: Part; entry: string; kind: Kind; place?: string; text?: string; below?: string[] }

const CHECK = "constitution-check.md"
const CONFLICTS = "constitution-conflicts.md"

/** What stands under a `## <level> <part>: <entry>` heading. */
type Section = { heading: string; part: string; entry: string; findings: string[] }
/** `import`: the design system whose import brought the entries. */
type Alignment = { import?: string; sections: Section[] }

const inOneLine = (text: string): string => text.replace(/\s+/g, " ").trim()

function parsed(text: string): Alignment {
  const sections: Section[] = []
  for (const line of text.split(/\r?\n/)) {
    const heading = line.match(/^## (?:product|global) ([a-z-]+): (.+)$/)
    if (heading) sections.push({ heading: line, part: heading[1], entry: heading[2], findings: [] })
    else if (line.startsWith("- ")) sections.at(-1)?.findings.push(line)
    else if (line.trim() && sections.length > 0) {
      const { findings } = sections.at(-1)!
      findings.push([...findings.splice(-1), line].join("\n"))
    }
  }
  const from = text.match(/^Import: (.+)$/m)?.[1]
  return { ...(from && { import: from }), sections }
}

/** An import brings a design system and interaction principles; its name stands for their hundreds of names. */
const titleOf = ({ import: from, sections }: Alignment): string => {
  const named = sections.filter(({ part }) => !from || !["design-system", "interaction-principles"].includes(part)).map(({ entry }) => entry)
  return [...new Set([...(from ? [from] : []), ...named])].join(", ")
}

function rendered(kind: string, alignment: Alignment): string {
  const title = titleOf(alignment)
  const parts = alignment.sections.map(({ heading, findings }) => `${heading}\n\n${findings.join("\n")}`)
  return [`# ${kind}${title && `: ${title}`}`, ...(alignment.import ? [`Import: ${alignment.import}`] : []), ...parts].join("\n\n") + "\n"
}

/** The open alignment the PM has not started: its progress has no line but the first one. */
function waitingAlignment(workspace: string): string | undefined {
  return openFeatures(workspace).find((folder) => {
    const file = join(folder, "progress.md")
    return existsSync(file) && /^\s*\d{4}-\d{2}-\d{2} constitution alignment opened\s*$/.test(readFileSync(file, "utf8"))
  })
}

/** Opens a feature with these files under the next free ID and returns its folder. Cut off halfway, there is no feature. */
function newFeature(workspace: string, files: { [name: string]: string }): string {
  const features = join(workspace, "features")
  mkdirSync(join(features, "open"), { recursive: true })
  // not with mkdtemp, whose folder only its owner can open
  const temp = join(features, `.new-${process.pid}`)
  mkdirSync(temp, { recursive: true })
  try {
    for (const [name, text] of Object.entries(files)) writeFileSync(join(temp, name), text)
    const folder = nextFolder(workspace)
    renameSync(temp, folder)
    return folder
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

function nextFolder(workspace: string): string {
  const folders = ["open", "closed"].map((state) => join(workspace, "features", state)).filter((folder) => existsSync(folder))
  const ids = folders.flatMap((folder) => readdirSync(folder)).flatMap((name) => name.match(/^F-(\d+)$/)?.[1] ?? []).map(Number)
  return join(workspace, "features", "open", `F-${Math.max(0, ...ids) + 1}`)
}

const today = (): string => {
  const now = new Date()
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-")
}

const readAlignment = (folder: string): Alignment => (existsSync(join(folder, CHECK)) ? parsed(readFileSync(join(folder, CHECK), "utf8")) : { sections: [] })

const headingOf = ({ level, part, entry }: Pick<Finding, "level" | "part" | "entry">): string => `## ${level} ${part}: ${inOneLine(entry)}`

function withFinding(sections: Section[], finding: Finding): Section[] {
  const { part, entry, kind, place, text, below = [] } = finding
  const start = [`- ${LABELS[kind]}`, ...(place ? [inOneLine(place)] : [])].join(": ")
  const line = [[start, ...(text ? [inOneLine(text)] : [])].join(": "), ...below.map((line) => `  - ${inOneLine(line)}`)].join("\n")
  const heading = headingOf(finding)
  const section = sections.find((section) => section.heading === heading) ?? { heading, part, entry: inOneLine(entry), findings: [] }
  // the same place is named once, with the newest words
  const others = section.findings.filter((other) => other !== line && !(place && `${other}: `.startsWith(`${start}: `)))
  const next = { ...section, findings: [...others, line] }
  return sections.includes(section) ? sections.map((other) => (other === section ? next : other)) : [...sections, next]
}

/**
 * Puts the findings into the alignment that is not started, or into a new one. `renewed` are the entries whose earlier
 * findings go, as they were checked with a new text. Undefined when there is nothing to write.
 */
export function addFindings(workspace: string, findings: Finding[], renewed: Pick<Finding, "level" | "part" | "entry">[], from?: string): { id: string; title: string; isNew: boolean } | undefined {
  const waiting = waitingAlignment(workspace)
  if (findings.length === 0 && !waiting) return undefined
  const before = waiting ? readAlignment(waiting) : { sections: [] }
  const headings = renewed.map(headingOf)
  const kept = before.sections.filter(({ heading }) => !headings.includes(heading))
  if (findings.length === 0 && kept.length === before.sections.length) return undefined

  const imports = [...new Set([before.import, from && inOneLine(from)].filter(Boolean))].join(", ")
  const alignment: Alignment = { ...(imports && { import: imports }), sections: findings.reduce(withFinding, kept) }
  const text = rendered("Constitution alignment", alignment)
  if (waiting) writeWhole(join(waiting, CHECK), text)
  const folder = waiting ?? newFeature(workspace, { [CHECK]: text, "progress.md": `${today()} constitution alignment opened\n` })
  return { id: basename(folder), title: titleOf(alignment), isNew: !waiting }
}

/** Whether an open alignment, or a feature split off from one, names the file as made from an older design system. */
export function isKnownOutOfDate(workspace: string): (file: { repo: string; path: string }) => boolean {
  const files = openFeatures(workspace).flatMap((folder) => [CHECK, CONFLICTS].map((name) => join(folder, name))).filter((file) => existsSync(file))
  const findings = files.flatMap((file) => parsed(readFileSync(file, "utf8")).sections).flatMap(({ findings }) => findings)
  // a line number or words can follow
  return ({ repo, path }) => findings.some((finding) => `${finding}:`.startsWith(`- ${LABELS["out of date"]}: ${inOneLine(`${repo}: ${path}`)}:`))
}

/** Moves the conflicts of these entries into a new feature and returns its ID. */
export function split(workspace: string, feature: string, names: string[]): string {
  if (!existsSync(join(feature, CHECK))) throw new Error(`${feature} has no ${CHECK}`)
  const alignment = readAlignment(feature)
  const unknown = names.find((name) => !alignment.sections.some(({ entry }) => entry === name))
  if (unknown !== undefined) throw new Error(`${CHECK} has no entry "${unknown}"`)
  const isTaken = ({ entry }: Section) => names.includes(entry)
  // first: cut off in between, the conflicts stand twice and are not lost
  const folder = newFeature(workspace, { [CONFLICTS]: rendered("Constitution conflicts", { sections: alignment.sections.filter(isTaken) }) })
  writeWhole(join(feature, CHECK), rendered("Constitution alignment", { ...alignment, sections: alignment.sections.filter((section) => !isTaken(section)) }))
  return basename(folder)
}
