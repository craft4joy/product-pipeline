// Usage: node scripts/ideas.ts next|list|set|join|delete|take <workspace> …
// The idea backlog in <workspace>/ideas/, as references/idea-backlog.md describes it. Prints the result.
// Exits 1 when an idea is not in the backlog, 2 on a wrong call; nothing is written then.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { type Idea, ideaIds, ideaLine, KINDS, parseIdeaId, PRIORITIES, readBacklog, renderIdea, type Selection, selectIdeas, SIZES, SORTS, STATES } from "./idea-file.ts"

const USAGE = `Usage: node scripts/ideas.ts <command> <workspace> …
  next <workspace>
  list <workspace> [--state new|triaged|all] [--feature F-16|none] [--size S|M|L|none] [--priority 1|2|3|none]
       [--part "<name>"|none] [--kind bug|enhancement|none] [--similar-to 12,14] [--sort ${SORTS.join("|")}]
  Several values with commas, except in --part: one of them has to fit.
  set <workspace> <ids> [--title "<title>"] [--state new|triaged] [--size S|M|L|none] [--priority 1|2|3|none] [--part "<name>"|none]
       [--kind bug|enhancement|none] [--feature F-1,F-2|none] [--similar 3,4|none]
       --similar adds links on both sides; none takes all links of the idea away
  join <workspace> <ids>   the lowest ID stays
  delete <workspace> <ids>
  take <workspace> <feature folder> <ids>`

class Refused extends Error {
  code: number
  constructor(code: number, message: string) {
    super(message)
    this.code = code
  }
}
const wrongCall = (message: string) => new Refused(2, `${message}\n${USAGE}`)

type Options = Record<string, string>

/** Splits `--name value` pairs from the rest; only names in `allowed`. */
function readOptions(args: string[], allowed: string[]): { options: Options; rest: string[] } {
  const options: Options = {}
  const rest: string[] = []
  for (let i = 0; i < args.length; i++) {
    if (!args[i].startsWith("--")) {
      rest.push(args[i])
      continue
    }
    const name = args[i].slice(2)
    const value = args[++i]
    if (!allowed.includes(name)) throw wrongCall(`Unknown option: --${name}`)
    if (value === undefined || value.startsWith("--")) throw wrongCall(`No value for --${name}`)
    options[name] = value
  }
  return { options, rest }
}

const words = (text: string): string[] => text.split(",").map((word) => word.trim()).filter(Boolean)

/** The word as `allowed` spells it. */
function oneOf(name: string, word: string, allowed: string[]): string {
  const found = allowed.find((value) => value.toLowerCase() === word.toLowerCase())
  if (!found) throw wrongCall(`--${name}: ${word} is not one of ${allowed.join(", ")}`)
  return found
}

function featureId(text: string): string {
  const digits = text.match(/^(?:f(?:eature)?[\s-]*)?0*(\d+)$/i)?.[1]
  if (!digits) throw wrongCall(`--feature: ${text} is not a feature ID`)
  return `F-${digits}`
}

function ideaId(text: string): number {
  const id = parseIdeaId(text)
  if (id === undefined) throw wrongCall(`${text} is not the ID of an idea`)
  return id
}

function next(workspace: string): string {
  const folder = join(workspace, "ideas")
  const last = join(folder, "last-id")
  const saved = existsSync(last) ? Number(readFileSync(last, "utf8").trim()) || 0 : 0
  // The files count too: `last-id` may be lost
  const features = ["open", "closed"].map((name) => join(workspace, "features", name)).filter((path) => existsSync(path))
  const inFeatures = features.flatMap((path) => readdirSync(path).flatMap((name) => ideaIds(join(path, name, "ideas"))))
  const id = Math.max(saved, ...ideaIds(folder), ...inFeatures) + 1
  mkdirSync(folder, { recursive: true })
  writeFileSync(last, `${id}\n`)
  return `I-${id}`
}

function list(workspace: string, args: string[]): string {
  const { options, rest } = readOptions(args, ["state", "feature", "size", "priority", "part", "kind", "similar-to", "sort"])
  if (rest.length > 0) throw wrongCall(`Not an option: ${rest.join(" ")}`)
  const values = (name: string, read: (word: string) => string) => (options[name] === undefined ? undefined : words(options[name]).map(read))
  const known = (name: string, allowed: string[]) => values(name, (word) => oneOf(name, word, [...allowed, "none"]))
  const state = values("state", (word) => oneOf("state", word, [...STATES, "all"]))
  const selection: Selection = {
    state: state?.includes("all") ? undefined : state,
    feature: values("feature", (word) => (word.toLowerCase() === "none" ? "none" : featureId(word))),
    size: known("size", SIZES),
    priority: known("priority", PRIORITIES),
    part: options.part === undefined ? undefined : [options.part], // a name may hold a comma
    kind: known("kind", KINDS),
    similarTo: options["similar-to"] === undefined ? undefined : words(options["similar-to"]).map(ideaId),
  }
  const sort = values("sort", (word) => oneOf("sort", word, SORTS)) ?? ["priority", "size"]

  const backlog = new Backlog(workspace)
  if (selection.similarTo) backlog.named(selection.similarTo.map(String))
  const ideas = [...backlog.ideas.values()]
  if (ideas.length === 0) return "The idea backlog is empty."
  if (Object.keys(options).some((name) => name !== "sort")) {
    return selectIdeas(ideas, selection, sort).map(ideaLine).join("\n") || "No idea matches."
  }
  const triaged = selectIdeas(ideas, { state: ["triaged"] }, sort)
  const waiting = ideas.length - triaged.length
  const overview = triaged.map(ideaLine).join("\n") || "No triaged ideas."
  return waiting === 0 ? overview : `${overview}\n\n${waiting === 1 ? "1 new idea waits" : `${waiting} new ideas wait`} for triage.`
}

const pathOf = (workspace: string, id: number): string => join(workspace, "ideas", `I-${id}.md`)

/** The backlog as it is read once, and what a command changes in it. Nothing reaches the disk before `save`. */
class Backlog {
  workspace: string
  ideas: Map<number, Idea>
  changed = new Set<number>()
  constructor(workspace: string) {
    this.workspace = workspace
    this.ideas = new Map(readBacklog(workspace).map((idea) => [idea.id, idea]))
  }

  /** The named ideas, each once; refuses all of them when one is not there. */
  named(args: string[]): Idea[] {
    const ids = [...new Set(args.map(ideaId))]
    if (ids.length === 0) throw wrongCall("Name at least one idea.")
    const unknown = ids.filter((id) => !this.ideas.has(id))
    if (unknown.length > 0) throw new Refused(1, `Not in the idea backlog: ${unknown.map((id) => `I-${id}`).join(", ")}`)
    return ids.map((id) => this.ideas.get(id)!)
  }

  link(idea: Idea, ids: number[]): void {
    const next = [...new Set(ids)].filter((id) => id !== idea.id).sort((a, b) => a - b)
    if (next.join() === idea.similar.join()) return
    idea.similar = next
    this.changed.add(idea.id)
  }

  remove(gone: Idea[]): void {
    const ids = gone.map((idea) => idea.id)
    for (const id of ids) this.ideas.delete(id)
    for (const idea of this.ideas.values()) this.link(idea, idea.similar.filter((id) => !ids.includes(id)))
  }

  /** Writes the changed ideas first, then deletes: cut off in between, an idea stands twice but is never lost. */
  save(): void {
    for (const id of this.changed) {
      const idea = this.ideas.get(id)
      if (idea) writeFileSync(pathOf(this.workspace, id), renderIdea(idea))
    }
    for (const id of ideaIds(join(this.workspace, "ideas"))) if (!this.ideas.has(id)) rmSync(pathOf(this.workspace, id))
  }
}

const lines = (ideas: Idea[]): string => ideas.map(ideaLine).join("\n")
const oneLine = (text: string): string => text.replace(/\s+/g, " ").trim()

function set(workspace: string, args: string[]): string {
  const { options, rest } = readOptions(args, ["title", "state", "size", "priority", "part", "kind", "feature", "similar"])
  if (Object.keys(options).length === 0) throw wrongCall("Nothing to set.")
  const none = (name: string) => options[name].trim().toLowerCase() === "none"
  const values: Partial<Idea> = {}
  if (options.title !== undefined) {
    values.title = oneLine(options.title)
    if (!values.title) throw wrongCall("--title: an idea needs a title")
  }
  if (options.state !== undefined) values.state = oneOf("state", options.state, STATES)
  for (const [name, allowed] of [["size", SIZES], ["priority", PRIORITIES], ["kind", KINDS]] as const) {
    if (options[name] !== undefined) values[name] = none(name) ? "" : oneOf(name, options[name], [...allowed, "none"])
  }
  if (options.part !== undefined) values.part = none("part") ? "" : oneLine(options.part)
  if (options.feature !== undefined) values.features = none("feature") ? [] : [...new Set(words(options.feature).map(featureId))]

  const backlog = new Backlog(workspace)
  const ideas = backlog.named(rest)
  const similar = options.similar === undefined || none("similar") ? [] : backlog.named(words(options.similar)).map((idea) => idea.id)
  for (const idea of ideas) {
    Object.assign(idea, values)
    backlog.changed.add(idea.id)
    if (options.similar === undefined) continue
    // New links are added: the ones that are there may come from the other idea. Only `none` takes them all away
    const linked = none("similar") ? [] : [...idea.similar, ...similar]
    backlog.link(idea, linked)
    for (const other of backlog.ideas.values()) {
      if (other === idea) continue
      const rest = other.similar.filter((id) => id !== idea.id)
      backlog.link(other, linked.includes(other.id) ? [...rest, idea.id] : rest)
    }
  }
  backlog.save()
  return lines(ideas)
}

/** The whole idea as a section of the one it is joined into. */
function joined(idea: Idea): string {
  const from = [idea.date && `Date: ${idea.date}`, idea.features.length > 0 && `from ${idea.features.join(", ")}`].filter(Boolean).join(", ")
  const header = [from, ...idea.other].filter(Boolean).join("\n")
  const body = idea.body.replace(/^(#{2,5} )/gm, "#$1").trimEnd()
  return [`## Joined from I-${idea.id}: ${idea.title || "(no title)"}`, header, body].filter(Boolean).join("\n\n")
}

function joinIdeas(workspace: string, args: string[]): string {
  const backlog = new Backlog(workspace)
  const [stays, ...others] = backlog.named(args).sort((a, b) => a.id - b.id)
  if (others.length === 0) throw wrongCall("Joining needs two ideas.")
  const gone = others.map((idea) => idea.id)
  stays.features = [...new Set([stays, ...others].flatMap((idea) => idea.features))]
  stays.body = `${[stays.body.trimEnd(), ...others.map(joined)].filter(Boolean).join("\n\n")}\n`
  backlog.changed.add(stays.id)
  for (const idea of backlog.ideas.values()) if (idea.similar.some((id) => gone.includes(id))) backlog.link(idea, [...idea.similar, stays.id])
  backlog.link(stays, [stays, ...others].flatMap((idea) => idea.similar))
  backlog.remove(others)
  backlog.save()
  return lines([stays])
}

function deleteIdeas(workspace: string, args: string[]): string {
  const backlog = new Backlog(workspace)
  const ideas = backlog.named(args)
  backlog.remove(ideas)
  backlog.save()
  return `Deleted:\n${lines(ideas)}`
}

function take(workspace: string, [feature, ...args]: string[]): string {
  if (!feature) throw wrongCall("Name the feature folder.")
  const backlog = new Backlog(workspace)
  const ideas = backlog.named(args)
  mkdirSync(join(feature, "ideas"), { recursive: true })
  for (const { id } of ideas) copyFileSync(pathOf(workspace, id), pathOf(feature, id))
  backlog.remove(ideas)
  backlog.save()
  return `Moved into ${join(feature, "ideas")}:\n${lines(ideas)}`
}

const COMMANDS: Record<string, (workspace: string, args: string[]) => string> = { next, list, set, join: joinIdeas, delete: deleteIdeas, take }

const [command, workspace, ...args] = process.argv.slice(2)
try {
  if (!Object.hasOwn(COMMANDS, command ?? "") || !workspace) throw wrongCall("A command and the workspace are needed.")
  if (!existsSync(workspace)) throw wrongCall(`No such folder: ${workspace}`)
  console.log(COMMANDS[command](workspace, args))
} catch (error) {
  if (!(error instanceof Refused)) throw error
  console.error(error.message)
  process.exitCode = error.code
}
