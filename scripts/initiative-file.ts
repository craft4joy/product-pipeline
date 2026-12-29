import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { readHeader, readNotAgain, renderHeader, renderNotAgain, words } from "./header-lines.ts"

/**
 * One initiative of the backlog (references/idea-backlog.md). An objective is only the text of `objective`:
 * it exists as long as an initiative names it. `place` counts in Next; without one the initiative is in Later.
 */
export type Initiative = {
  id: number
  name: string
  objective: string
  place: number | undefined
  why: string
  aiWhy: string
  byPm: string[]
  notAgain: string[]
  other: string[]
  /** Sections the PM added by hand. */
  rest: string
}

const FIELDS = ["Objective", "Next", "Set by the PM", "Not again"] as const
const WHY = "Why"
const AI_WHY = "Why, by the AI"

/** `IN-4`, `in4` and `initiative 4` give 4; a bare number is an idea. */
export function parseInitiativeId(text: string): number | undefined {
  return Number(text.trim().match(/^in(?:itiative)?[\s-]*(\d+)$/i)?.[1]) || undefined
}

export function parseInitiative(text: string, id: number): Initiative {
  const { title, values, other, body } = readHeader(text, /^IN-\d+\s*/, FIELDS)
  const sections = body.split(/^(?=## )/m).filter((part) => part.trim() !== "")
  const take = (heading: string): string => {
    const at = sections.findIndex((part) => part.split("\n")[0].trim() === `## ${heading}`)
    return at < 0 ? "" : sections.splice(at, 1)[0].split("\n").slice(1).join("\n").trim()
  }
  return {
    id,
    name: title ?? "",
    objective: values.Objective ?? "",
    place: Number(values.Next?.match(/^\d+$/)?.[0]) || undefined,
    why: take(WHY),
    aiWhy: take(AI_WHY),
    byPm: words(values["Set by the PM"] ?? ""),
    notAgain: readNotAgain(values["Not again"] ?? ""),
    other,
    rest: sections.join("").trim(),
  }
}

export function renderInitiative(initiative: Initiative): string {
  const header = renderHeader(
    `IN-${initiative.id} ${initiative.name}`,
    [
      ["Objective", initiative.objective],
      ["Next", String(initiative.place ?? "")],
      ["Set by the PM", initiative.byPm.join(", ")],
      ["Not again", renderNotAgain(initiative.notAgain)],
    ],
    initiative.other,
  )
  const sections = [initiative.why && `## ${WHY}\n\n${initiative.why}`, initiative.aiWhy && `## ${AI_WHY}\n\n${initiative.aiWhy}`, initiative.rest].filter(Boolean)
  return [header, ...sections.map((section) => `${section}\n`)].join("\n")
}

/** The IDs of the initiative files in a folder; none when it does not exist. */
export function initiativeIds(folder: string): number[] {
  if (!existsSync(folder)) return []
  return readdirSync(folder)
    .flatMap((name) => Number(name.match(/^IN-(\d+)\.md$/)?.[1]) || [])
    .sort((a, b) => a - b)
}

export function readInitiatives(workspace: string): Initiative[] {
  const folder = join(workspace, "ideas")
  return initiativeIds(folder).map((id) => parseInitiative(readFileSync(join(folder, `IN-${id}.md`), "utf8"), id))
}
