// Usage: node scripts/ideas.ts next|list <workspace> [options]
// The idea backlog in <workspace>/ideas/, as references/idea-backlog.md describes it. Prints the result.
// Exits 1 when an idea is not in the backlog, 2 on a wrong call; nothing is written then.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { ideaIds, ideaLine, KINDS, parseIdeaId, PRIORITIES, readBacklog, type Selection, selectIdeas, SIZES, SORTS, STATES } from "./idea-file.ts"

const USAGE = `Usage: node scripts/ideas.ts <command> <workspace> …
  next <workspace>
  list <workspace> [--state new|triaged|all] [--feature F-16|none] [--size S|M|L|none] [--priority 1|2|3|none]
       [--part "<name>"|none] [--kind bug|enhancement|none] [--similar-to 12,14] [--sort ${SORTS.join("|")}]
  Several values with commas, except in --part: one of them has to fit.`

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

  const ideas = readBacklog(workspace)
  if (ideas.length === 0) return "The idea backlog is empty."
  if (Object.keys(options).some((name) => name !== "sort")) {
    return selectIdeas(ideas, selection, sort).map(ideaLine).join("\n") || "No idea matches."
  }
  const triaged = selectIdeas(ideas, { state: ["triaged"] }, sort)
  const waiting = ideas.length - triaged.length
  const overview = triaged.map(ideaLine).join("\n") || "No triaged ideas."
  return waiting === 0 ? overview : `${overview}\n\n${waiting === 1 ? "1 new idea waits" : `${waiting} new ideas wait`} for triage.`
}

const COMMANDS: Record<string, (workspace: string, args: string[]) => string> = { next, list }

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
