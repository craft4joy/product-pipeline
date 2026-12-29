import { type Backlog, isAsked, type Returned } from "./backlog.ts"
import { oneLine, renderNotAgain } from "./header-lines.ts"
import { type Idea, ideaLine, selectIdeas, triggerText } from "./idea-file.ts"
import type { Initiative } from "./initiative-file.ts"
import { openFeatures } from "./open-features.ts"

/** What the PM reads of the backlog. The same backlog always gives the same text. */

export const ideas = (count: number): string => (count === 1 ? "1 idea" : `${count} ideas`)
const waiting = (count: number): string => (count === 1 ? "1 new idea waits for triage." : `${count} new ideas wait for triage.`)

const paragraphs = (parts: string[]): string => parts.filter(Boolean).join("\n\n")
const all = (backlog: Backlog): Idea[] => [...backlog.ideas.values()]
export const byPriority = (list: Idea[]): Idea[] => selectIdeas(list, {}, ["priority", "size"])
const isParked = (idea: Idea): boolean => idea.parked !== ""
const name = (initiative: Initiative): string => `IN-${initiative.id} ${initiative.name}`
const title = (idea: Idea): string => `I-${idea.id} ${idea.title || "(no title)"}`
const withTrigger = (idea: Idea, trigger = idea.parked): string => [title(idea), triggerText(trigger)].filter(Boolean).join(" — ")

const whyLines = (initiative: Initiative): string[] => [
  ...(initiative.why ? [`Why: ${oneLine(initiative.why)}`] : []),
  ...(initiative.aiWhy ? [`Why, by the AI: ${oneLine(initiative.aiWhy)}`] : []),
]

/** Each objective with its initiatives: the one with the oldest initiative first. */
function byObjective(initiatives: Initiative[]): [string, Initiative[]][] {
  const groups = new Map<string, Initiative[]>()
  for (const initiative of [...initiatives].sort((a, b) => a.id - b.id)) groups.set(initiative.objective, [...(groups.get(initiative.objective) ?? []), initiative])
  return [...groups]
}

const shownIdeas = (backlog: Backlog, initiative: Initiative): string => ideas(backlog.ideasOf(initiative.id).filter((idea) => !isParked(idea)).length)

const nowPart = (backlog: Backlog): string => {
  const features = openFeatures(backlog.workspace)
  return features.length === 0 ? "" : ["Now", ...features.map(({ id, name, state }) => `- ${id} ${name} — ${state}`)].join("\n")
}

function nextPart(backlog: Backlog): string {
  const next = backlog.next()
  if (next.length === 0) return "Next: nothing yet"
  const entry = (initiative: Initiative, at: number) => [`${at + 1}. ${name(initiative)} — ${initiative.objective} — ${shownIdeas(backlog, initiative)}`, ...whyLines(initiative).map((line) => `   ${line}`)]
  return ["Next", ...next.flatMap(entry)].join("\n")
}

function laterPart(backlog: Backlog): string {
  const groups = byObjective(backlog.later())
  return groups.length === 0 ? "" : ["Later", ...groups.flatMap(([objective, initiatives]) => [objective, ...initiatives.map((initiative) => `- ${name(initiative)} — ${shownIdeas(backlog, initiative)}`)])].join("\n")
}

/** What the overview only counts. */
function countLines(backlog: Backlog): string[] {
  const parked = all(backlog).filter(isParked).length
  const left = all(backlog).filter((idea) => idea.state === "triaged" && !backlog.initiativeOf(idea)).length
  const fresh = all(backlog).filter((idea) => idea.state !== "triaged").length
  return [
    parked > 0 ? `${ideas(parked)} ${parked === 1 ? "is" : "are"} parked.` : "",
    left > 0 && backlog.isMoved() ? `${ideas(left)} ${left === 1 ? "is" : "are"} not in an initiative yet.` : "",
    fresh > 0 ? waiting(fresh) : "",
  ].filter(Boolean)
}

const notMoved = (backlog: Backlog): string => `Not moved over yet: ${ideas(backlog.ideas.size)} can be sorted into initiatives once.`

export function overview(backlog: Backlog): string {
  if (backlog.ideas.size === 0) return paragraphs([nowPart(backlog), "The idea backlog is empty."])
  if (backlog.isMoved()) return paragraphs([nowPart(backlog), nextPart(backlog), laterPart(backlog), countLines(backlog).join("\n")])
  const triaged = byPriority(all(backlog).filter((idea) => idea.state === "triaged" && !isParked(idea)))
  return paragraphs([triaged.map(ideaLine).join("\n"), [...countLines(backlog), notMoved(backlog)].join("\n")])
}

export const returnedPart = (returned: Returned[]): string =>
  returned.length === 0 ? "" : ["Back from parking:", ...returned.map(({ idea, trigger }) => `- ${withTrigger(idea, trigger)}`)].join("\n")

/** The overview, with what the PM needs to choose; the suggestions come from the AI. */
export function choice(backlog: Backlog, returned: Returned[]): string {
  const asked = all(backlog).filter((idea) => isAsked(idea.parked))
  const question = asked.length === 0 ? "" : ["Has one of these happened?", ...asked.map((idea) => `- ${withTrigger(idea)}`)].join("\n")
  const needsMove = backlog.isMoved() ? "" : "Choosing between initiatives needs this."
  return paragraphs([[overview(backlog), needsMove].filter(Boolean).join("\n"), returnedPart(returned), question])
}

export function show(backlog: Backlog, initiatives: Initiative[]): string {
  const one = (initiative: Initiative): string => {
    const own = byPriority(backlog.ideasOf(initiative.id))
    const parked = own.filter(isParked)
    const place = initiative.place === undefined ? "Later" : `Next: ${initiative.place}`
    return paragraphs([
      [name(initiative), `Objective: ${initiative.objective}`, place, ...whyLines(initiative)].join("\n"),
      own.filter((idea) => !isParked(idea)).map((idea) => `- ${ideaLine(idea)}`).join("\n"),
      parked.length === 0 ? "" : ["Parked", ...parked.map((idea) => `- ${withTrigger(idea)}`)].join("\n"),
    ])
  }
  return initiatives.map(one).join("\n\n")
}

const again = (notAgain: string[]): string => (notAgain.length > 0 ? `not again: ${renderNotAgain(notAgain)}` : "")

/** Every idea once, under its initiative and its objective. */
export function groups(backlog: Backlog, forTriage = false): string {
  const line = (idea: Idea) => `    - ${title(idea)}${isParked(idea) ? ` — ${["parked", triggerText(idea.parked)].filter(Boolean).join(": ")}` : ""}`
  const heading = (initiative: Initiative) => `  ${[name(initiative), forTriage ? again(initiative.notAgain) : ""].filter(Boolean).join(" — ")}`
  const left = all(backlog).filter((idea) => !backlog.initiativeOf(idea))
  return [
    ...byObjective([...backlog.initiatives.values()]).flatMap(([objective, initiatives]) => [objective, ...initiatives.flatMap((initiative) => [heading(initiative), ...byPriority(backlog.ideasOf(initiative.id)).map(line)])]),
    ...(left.length > 0 ? ["Not in an initiative", ...left.map(line)] : []),
  ].join("\n")
}

/** What triage reads before it sorts. */
export function toSort(backlog: Backlog, list: Idea[], isLeft = false): string {
  if (list.length === 0) return "Nothing to sort."
  const line = (idea: Idea) => `- ${[title(idea), `ideas/I-${idea.id}.md`, isLeft && idea.state === "triaged" ? "triaged: give it only an initiative" : "", idea.byPm.length > 0 ? `set by the PM: ${idea.byPm.join(", ")}` : "", again(idea.notAgain)].filter(Boolean).join(" — ")}`
  const notMovedYet = `Not moved over yet: ${isLeft ? "in a move each of these gets an initiative; in a triage sort only the new ones, without initiatives" : "sort without initiatives"}.`
  return paragraphs([["To sort", ...list.map(line)].join("\n"), `Objectives, initiatives and ideas\n${groups(backlog, true)}`, backlog.isMoved() ? "" : notMovedYet])
}

/** The ideas the PM can take along with the named ideas and initiatives, in one numbered list. */
export function candidates(backlog: Backlog, named: { ideas: Idea[]; initiatives: Initiative[] }): string {
  const own = named.initiatives.flatMap(({ id }) => backlog.ideasOf(id)).concat(named.ideas)
  const ofOthers = named.ideas.flatMap((idea) => backlog.initiativeOf(idea) ?? [])
  const lists = [...new Set([...named.initiatives, ...ofOthers])].map((initiative) => ({ initiative, ideas: byPriority(backlog.ideasOf(initiative.id).filter((idea) => !named.ideas.includes(idea))) }))
  const listed = new Set([...own, ...lists.flatMap(({ ideas }) => ideas)])
  const ids = own.map(({ id }) => id)
  const similar = selectIdeas(all(backlog), { similarTo: ids }, ["priority", "size"]).filter((idea) => !listed.has(idea))
  // Naming an initiative with a single idea is the yes to it
  const isQuestion = similar.length > 0 || lists.some(({ initiative, ideas }) => ideas.length > (named.initiatives.includes(initiative) && !named.ideas.some((idea) => idea.initiative === initiative.id) ? 1 : 0))
  if (!isQuestion) return `No question: ${[...new Set(own)].map(title).join(", ")}`

  let number = 0
  const numbered = (heading: string, list: Idea[], line: (idea: Idea) => string) => (list.length === 0 ? "" : [heading, ...list.map((idea) => `${++number}. ${line(idea)}`)].join("\n"))
  return paragraphs([
    ...lists.flatMap(({ initiative, ideas }) => [
      numbered(name(initiative), ideas.filter((idea) => !isParked(idea)), ideaLine),
      numbered(`Parked in ${name(initiative)}`, ideas.filter(isParked), (idea) => withTrigger(idea)),
    ]),
    numbered("Similar, outside", similar, ideaLine),
  ])
}
