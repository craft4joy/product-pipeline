import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { readHeader, readNotAgain, renderHeader, renderNotAgain, words } from "./header-lines.ts"
import { parseInitiativeId } from "./initiative-file.ts"

/** One idea of the backlog (references/idea-backlog.md). An empty value is `""`, `[]` or `undefined`; `other` holds header lines not known here. */
export type Idea = {
  id: number
  title: string
  state: string
  date: string
  features: string[]
  initiative: number | undefined
  size: string
  priority: string
  part: string
  kind: string
  similar: number[]
  /** A date, the words of the trigger, or `NO_TRIGGER`; empty when the idea is not parked. */
  parked: string
  /** The initiative it was parked with as a whole. */
  parkedWith: number | undefined
  /** What the PM set or corrected: a later triage leaves it. */
  byPm: string[]
  /** Suggestions of triage that do not come again by themselves. */
  notAgain: string[]
  other: string[]
  body: string
}

/** The header lines in the order of the file. */
const FIELDS = {
  state: "State",
  date: "Date",
  features: "Features",
  initiative: "Initiative",
  size: "Size",
  priority: "Priority",
  part: "Product part",
  kind: "Kind",
  similar: "Similar",
  parked: "Parked",
  parkedWith: "Parked with",
  byPm: "Set by the PM",
  notAgain: "Not again",
} as const
type Field = keyof typeof FIELDS

export const STATES = ["new", "triaged"]
export const SIZES = ["S", "M", "L"]
export const PRIORITIES = ["1", "2", "3"]
export const KINDS = ["bug", "enhancement"]
export const NO_TRIGGER = "without a trigger"

/** A day that exists, as `2027-01-31`. */
export function isDate(text: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(text)) && new Date(text).toISOString().startsWith(text)
}

/** What the parking waits for, in words; nothing without a trigger. */
export const triggerText = (trigger: string): string => (isDate(trigger) ? `until ${trigger}` : trigger === NO_TRIGGER ? "" : trigger)

/** `I-12`, `i12`, `idea 12` and `12` give 12. */
export function parseIdeaId(text: string): number | undefined {
  const digits = text.trim().match(/^(?:i(?:dea)?[\s-]*)?(\d+)$/i)?.[1]
  return Number(digits) || undefined
}

const KEPT = "Similar, as written"

/** The links in a `Similar:` line; `complete` is false when it also holds other words. */
function readLinks(text: string): { ids: number[]; complete: boolean } {
  const found = words(text).map((word) => ({ id: parseIdeaId(word) ?? parseIdeaId(word.match(/^i(?:dea)?[\s-]*\d+(?=\s)/i)?.[0] ?? ""), whole: parseIdeaId(word) !== undefined }))
  return { ids: [...new Set(found.flatMap(({ id }) => id ?? []))], complete: found.every(({ whole }) => whole) }
}

export function parseIdea(text: string, id: number): Idea {
  const { title, values, other, body } = readHeader(text, /^I-\d+\s*/, Object.values(FIELDS))
  const value = (field: Field): string => values[FIELDS[field]] ?? ""
  const links = readLinks(value("similar"))
  if (!links.complete) other.push(`${KEPT}: ${value("similar")}`)
  return {
    id,
    title: title ?? "",
    state: value("state") || "new",
    date: value("date"),
    features: words(value("features")),
    initiative: parseInitiativeId(value("initiative")),
    size: value("size"),
    priority: value("priority"),
    part: value("part"),
    kind: value("kind"),
    similar: links.ids,
    parked: value("parked"),
    parkedWith: parseInitiativeId(value("parkedWith")),
    byPm: words(value("byPm")),
    notAgain: readNotAgain(value("notAgain")),
    other,
    body,
  }
}

export function renderIdea(idea: Idea): string {
  const initiative = (id: number | undefined) => (id === undefined ? "" : `IN-${id}`)
  const text: Record<Field, string> = {
    ...idea,
    features: idea.features.join(", "),
    initiative: initiative(idea.initiative),
    similar: idea.similar.map((id) => `I-${id}`).join(", "),
    parkedWith: initiative(idea.parkedWith),
    byPm: idea.byPm.join(", "),
    notAgain: renderNotAgain(idea.notAgain),
  }
  const header = renderHeader(`I-${idea.id} ${idea.title}`, (Object.keys(FIELDS) as Field[]).map((field) => [FIELDS[field], text[field]]), idea.other)
  return `${header}${idea.body ? `\n${idea.body}` : ""}`
}

/** The IDs of the idea files in a folder; none when it does not exist. */
export function ideaIds(folder: string): number[] {
  if (!existsSync(folder)) return []
  return readdirSync(folder)
    .flatMap((name) => Number(name.match(/^I-(\d+)\.md$/)?.[1]) || [])
    .sort((a, b) => a - b)
}

export function readBacklog(workspace: string): Idea[] {
  const folder = join(workspace, "ideas")
  return ideaIds(folder).map((id) => parseIdea(readFileSync(join(folder, `I-${id}.md`), "utf8"), id))
}

/** A value of the selection fits when one of its words does; `none` stands for an empty value. All given values have to fit. */
export type Selection = {
  state?: string[]
  feature?: string[]
  size?: string[]
  priority?: string[]
  part?: string[]
  kind?: string[]
  similarTo?: number[]
  initiative?: number[]
}

export const SORTS = ["priority", "size", "part", "kind", "date", "state", "feature", "id"]

/** What to compare; an empty value and an unknown size or priority come last. */
function rank(idea: Idea, sort: string): number | string {
  const among = (values: string[], value: string) => (values.includes(value) ? values.indexOf(value) : value ? values.length : values.length + 1)
  if (sort === "id") return idea.id
  if (sort === "priority") return among(PRIORITIES, idea.priority)
  if (sort === "size") return among(SIZES, idea.size)
  const text = { part: idea.part, kind: idea.kind, date: idea.date, state: idea.state, feature: idea.features[0] ?? "" }[sort] ?? ""
  return text === "" ? "\uffff" : text.toLowerCase()
}

export function selectIdeas(ideas: Idea[], selection: Selection, sort: string[]): Idea[] {
  const fits = (wanted: string[] | undefined, values: string[]) =>
    !wanted || wanted.some((word) => (word.toLowerCase() === "none" ? values.length === 0 : values.some((value) => value.toLowerCase() === word.toLowerCase())))
  const one = (value: string) => (value ? [value] : [])
  const linked = (idea: Idea, ids: number[]) =>
    !ids.includes(idea.id) && (idea.similar.some((id) => ids.includes(id)) || ideas.some((other) => ids.includes(other.id) && other.similar.includes(idea.id)))
  return ideas
    .filter(
      (idea) =>
        fits(selection.state, one(idea.state)) &&
        fits(selection.feature, idea.features) &&
        fits(selection.size, one(idea.size)) &&
        fits(selection.priority, one(idea.priority)) &&
        fits(selection.part, one(idea.part)) &&
        fits(selection.kind, one(idea.kind)) &&
        (!selection.initiative || selection.initiative.includes(idea.initiative ?? 0)) &&
        (!selection.similarTo || linked(idea, selection.similarTo)),
    )
    .sort((a, b) => {
      for (const field of [...sort, "id"]) {
        const [left, right] = [rank(a, field), rank(b, field)]
        if (left !== right) return left < right ? -1 : 1
      }
      return 0
    })
}

/** One line of an overview: ID, title, and what is known. */
export function ideaLine(idea: Idea): string {
  const known = [
    idea.state === "triaged" ? "" : idea.state,
    idea.priority && `priority ${idea.priority}`,
    idea.size,
    idea.part,
    idea.kind,
    idea.features.length > 0 ? `from ${idea.features.join(", ")}` : "",
    idea.parked && ["parked", triggerText(idea.parked)].filter(Boolean).join(": "),
  ].filter(Boolean)
  return `I-${idea.id} ${idea.title || "(no title)"}${known.length > 0 ? ` — ${known.join(", ")}` : ""}`
}
