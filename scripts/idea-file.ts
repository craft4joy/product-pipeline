import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

/** One idea of the backlog (references/idea-backlog.md). An empty value is `""` or `[]`; `other` holds header lines not known here. */
export type Idea = {
  id: number
  title: string
  state: string
  date: string
  features: string[]
  size: string
  priority: string
  part: string
  kind: string
  similar: number[]
  other: string[]
  body: string
}

/** The header lines in the order of the file. */
const FIELDS = {
  state: "State",
  date: "Date",
  features: "Features",
  size: "Size",
  priority: "Priority",
  part: "Product part",
  kind: "Kind",
  similar: "Similar",
} as const
type Field = keyof typeof FIELDS

export const STATES = ["new", "triaged"]
export const SIZES = ["S", "M", "L"]
export const PRIORITIES = ["1", "2", "3"]
export const KINDS = ["bug", "enhancement"]

const words = (text: string): string[] => text.split(",").map((word) => word.trim()).filter(Boolean)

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

/** Tolerant, because the PM may edit the file: a line it does not know stays, and no line is required. */
export function parseIdea(text: string, id: number): Idea {
  const lines = text.replace(/\r\n/g, "\n").split("\n")
  const end = lines.findIndex((line) => line.startsWith("## "))
  const header = (end < 0 ? lines : lines.slice(0, end)).filter((line) => line.trim() !== "")
  const values: Partial<Record<Field, string>> = {}
  const other: string[] = []
  let title: string | undefined
  for (const line of header) {
    if (title === undefined && line.startsWith("# ")) {
      title = line.slice(2).replace(/^I-\d+\s*/, "").trim()
      continue
    }
    const [, name, value] = line.match(/^([^:]+):(.*)$/) ?? []
    const field = (Object.keys(FIELDS) as Field[]).find((key) => FIELDS[key] === name)
    if (field && values[field] === undefined) values[field] = value.trim()
    else other.push(line)
  }
  const links = readLinks(values.similar ?? "")
  if (!links.complete) other.push(`${KEPT}: ${values.similar}`)
  return {
    id,
    title: title ?? "",
    state: values.state || "new",
    date: values.date ?? "",
    features: words(values.features ?? ""),
    size: values.size ?? "",
    priority: values.priority ?? "",
    part: values.part ?? "",
    kind: values.kind ?? "",
    similar: links.ids,
    other,
    body: end < 0 ? "" : lines.slice(end).join("\n"),
  }
}

export function renderIdea(idea: Idea): string {
  const text = (field: Field): string => {
    if (field === "similar") return idea.similar.map((id) => `I-${id}`).join(", ")
    return field === "features" ? idea.features.join(", ") : idea[field]
  }
  const header = (Object.keys(FIELDS) as Field[]).filter((field) => text(field) !== "").map((field) => `${FIELDS[field]}: ${text(field)}`)
  return `# I-${idea.id} ${idea.title}\n\n${[...header, ...idea.other].join("\n")}\n${idea.body ? `\n${idea.body}` : ""}`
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
  ].filter(Boolean)
  return `I-${idea.id} ${idea.title || "(no title)"}${known.length > 0 ? ` — ${known.join(", ")}` : ""}`
}
