import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { type Idea, ideaIds, isDate, NO_TRIGGER, parseIdeaId, readBacklog, renderIdea } from "./idea-file.ts"
import { type Initiative, initiativeIds, parseInitiativeId, readInitiatives, renderInitiative } from "./initiative-file.ts"

/** The call cannot be carried out; nothing was written. Code 1: not there or not allowed. Code 2: a wrong call. */
export class Refused extends Error {
  code: number
  constructor(code: number, message: string) {
    super(message)
    this.code = code
  }
}
export const wrongCall = (message: string) => new Refused(2, message)

export const MOST_IN_NEXT = 5

export const ideaPath = (folder: string, id: number): string => join(folder, "ideas", `I-${id}.md`)
export const initiativePath = (folder: string, id: number): string => join(folder, "ideas", `IN-${id}.md`)

/** One more than any ID that was given, also when the saved one was lost: the files in the feature folders count too. */
export function nextId(workspace: string, saved: string, idsIn: (folder: string) => number[]): number {
  const folder = join(workspace, "ideas")
  const file = join(folder, saved)
  const last = existsSync(file) ? Number(readFileSync(file, "utf8").trim()) || 0 : 0
  const features = ["open", "closed"].map((name) => join(workspace, "features", name)).filter((path) => existsSync(path))
  const inFeatures = features.flatMap((path) => readdirSync(path).flatMap((name) => idsIn(join(path, name, "ideas"))))
  const id = Math.max(last, ...idsIn(folder), ...inFeatures) + 1
  mkdirSync(folder, { recursive: true })
  writeFileSync(file, `${id}\n`)
  return id
}

/** `F-23 is released`, also with "when" or "after" before it: the one event the workspace itself shows. */
const releaseOf = (trigger: string): string | undefined => trigger.match(/^(?:(?:after|when|once)\s+)?f-?0*(\d+) is released$/i)?.[1]

const isReleased = (workspace: string, feature: string): boolean =>
  ["open", "closed"]
    .map((name) => join(workspace, "features", name, `F-${feature}`, "progress.md"))
    .some((path) => existsSync(path) && /^\S+ released\s*$/m.test(readFileSync(path, "utf8")))

/** An event or an answer that only the PM can know of. */
export const isAsked = (trigger: string): boolean => trigger !== "" && trigger !== NO_TRIGGER && !isDate(trigger) && releaseOf(trigger) === undefined

export type Returned = { idea: Idea; trigger: string }

const byId = <T extends { id: number }>(items: T[]): Map<number, T> => new Map(items.map((item) => [item.id, item]))
const unique = <T>(items: T[]): T[] => [...new Set(items)]

/** The backlog as it is read once, and what a command changes in it. Nothing reaches the disk before `save`. */
export class Backlog {
  workspace: string
  ideas: Map<number, Idea>
  initiatives: Map<number, Initiative>
  #before: Map<string, string>
  constructor(workspace: string) {
    this.workspace = workspace
    this.ideas = byId(readBacklog(workspace))
    this.initiatives = byId(readInitiatives(workspace))
    this.#before = this.#state()
  }

  #state(): Map<string, string> {
    return new Map([
      ...[...this.ideas.values()].map((idea): [string, string] => [ideaPath(this.workspace, idea.id), renderIdea(idea)]),
      ...[...this.initiatives.values()].map((initiative): [string, string] => [initiativePath(this.workspace, initiative.id), renderInitiative(initiative)]),
    ])
  }

  /** The named ideas and initiatives, each once; refuses all of them when one is not there. */
  find(args: string[]): { ideas: Idea[]; initiatives: Initiative[] } {
    const initiativeIds = unique(args.flatMap((arg) => parseInitiativeId(arg) ?? []))
    const ideaIds = unique(
      args
        .filter((arg) => parseInitiativeId(arg) === undefined)
        .map((arg) => {
          const id = parseIdeaId(arg)
          if (id === undefined) throw wrongCall(`${arg} is not the ID of an idea or an initiative`)
          return id
        }),
    )
    if (args.length === 0) throw wrongCall("Name at least one ID.")
    const unknown = [...initiativeIds.filter((id) => !this.initiatives.has(id)).map((id) => `IN-${id}`), ...ideaIds.filter((id) => !this.ideas.has(id)).map((id) => `I-${id}`)]
    if (unknown.length > 0) throw new Refused(1, `Not in the idea backlog: ${unknown.join(", ")}`)
    return { ideas: ideaIds.map((id) => this.ideas.get(id)!), initiatives: initiativeIds.map((id) => this.initiatives.get(id)!) }
  }

  /** Only ideas. */
  named(args: string[]): Idea[] {
    const found = this.find(args)
    if (found.initiatives.length > 0) throw wrongCall("Only ideas can be named here.")
    return found.ideas
  }

  /** Only initiatives. */
  groups(args: string[]): Initiative[] {
    const found = this.find(args)
    if (found.ideas.length > 0) throw wrongCall("Only initiatives can be named here.")
    return found.initiatives
  }

  ideasOf(id: number): Idea[] {
    return [...this.ideas.values()].filter((idea) => idea.initiative === id)
  }

  /** None as well when the idea names one that has no file. */
  initiativeOf(idea: Idea): Initiative | undefined {
    return idea.initiative === undefined ? undefined : this.initiatives.get(idea.initiative)
  }

  isShown(initiative: Initiative): boolean {
    return this.ideasOf(initiative.id).some((idea) => idea.parked === "")
  }

  next(): Initiative[] {
    return [...this.initiatives.values()].filter((initiative) => initiative.place !== undefined && this.isShown(initiative)).sort((a, b) => a.place! - b.place! || a.id - b.id)
  }

  later(): Initiative[] {
    return [...this.initiatives.values()].filter((initiative) => initiative.place === undefined && this.isShown(initiative))
  }

  /** False only for a backlog from before there were initiatives. */
  isMoved(): boolean {
    return this.initiatives.size > 0 || ![...this.ideas.values()].some((idea) => idea.state === "triaged")
  }

  /** The objective as an initiative spells it already. */
  objective(name: string): string {
    return [...this.initiatives.values()].find((initiative) => initiative.objective.toLowerCase() === name.toLowerCase())?.objective ?? name
  }

  link(idea: Idea, ids: number[]): void {
    idea.similar = unique(ids).filter((id) => id !== idea.id).sort((a, b) => a - b)
  }

  remove(gone: Idea[]): void {
    const ids = gone.map((idea) => idea.id)
    for (const id of ids) this.ideas.delete(id)
    for (const idea of this.ideas.values()) if (idea.similar.some((id) => ids.includes(id))) this.link(idea, idea.similar.filter((id) => !ids.includes(id)))
  }

  park(ideas: Idea[], initiatives: Initiative[], trigger: string): void {
    for (const { id } of initiatives) {
      for (const idea of this.ideasOf(id)) {
        const hasOwn = idea.parked !== "" && idea.parked !== NO_TRIGGER && idea.parkedWith === undefined
        if (!hasOwn) Object.assign(idea, { parked: trigger, parkedWith: id })
      }
    }
    for (const idea of ideas) Object.assign(idea, { parked: trigger, parkedWith: undefined })
  }

  /** Triage does not park these again by itself. */
  unpark(ideas: Idea[]): void {
    for (const idea of ideas) Object.assign(idea, { parked: "", parkedWith: undefined, notAgain: unique([...idea.notAgain, "park"]) })
  }

  /** Ends every parking whose date or release has come. */
  back(today: string): Returned[] {
    const returned = [...this.ideas.values()]
      .filter(({ parked }) => {
        const feature = releaseOf(parked)
        return isDate(parked) ? parked <= today : feature !== undefined && isReleased(this.workspace, feature)
      })
      .map((idea) => ({ idea, trigger: idea.parked }))
    this.unpark(returned.map(({ idea }) => idea))
    return returned
  }

  /** An initiative without ideas disappears, one with only parked ideas leaves Next, and Next has no gaps. */
  settle(): void {
    for (const id of [...this.initiatives.keys()]) if (this.ideasOf(id).length === 0) this.initiatives.delete(id)
    const next = this.next()
    for (const initiative of this.initiatives.values()) initiative.place = next.includes(initiative) ? next.indexOf(initiative) + 1 : undefined
    for (const idea of this.ideas.values()) if (idea.parkedWith !== undefined && idea.parkedWith !== idea.initiative) idea.parkedWith = undefined
  }

  /** Writes what changed first, then deletes: cut off in between, an idea stands twice but is never lost. */
  save(): void {
    this.settle()
    for (const [path, text] of this.#state()) if (this.#before.get(path) !== text) writeFileSync(path, text)
    const folder = join(this.workspace, "ideas")
    for (const id of ideaIds(folder)) if (!this.ideas.has(id)) rmSync(ideaPath(this.workspace, id))
    for (const id of initiativeIds(folder)) if (!this.initiatives.has(id)) rmSync(initiativePath(this.workspace, id))
  }
}
