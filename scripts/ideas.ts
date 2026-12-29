// Usage: node scripts/ideas.ts <command> <workspace> …; without a command it prints all of them
// The idea backlog in <workspace>/ideas/, as references/idea-backlog.md describes it. Prints the result.
// Exits 1 when an idea is not in the backlog, 2 on a wrong call; nothing is written then.
import { copyFileSync, existsSync, mkdirSync } from "node:fs"
import { join } from "node:path"
import * as views from "./backlog-views.ts"
import { Backlog, ideaPath, initiativePath, MOST_IN_NEXT, nextId, Refused, type Returned, wrongCall } from "./backlog.ts"
import { oneLine, readNotAgain, words } from "./header-lines.ts"
import { type Idea, ideaIds, ideaLine, isDate, KINDS, NO_TRIGGER, parseIdeaId, PRIORITIES, type Selection, selectIdeas, SIZES, SORTS, STATES } from "./idea-file.ts"
import { type Initiative, initiativeIds } from "./initiative-file.ts"

const USAGE = `Usage: node scripts/ideas.ts <command> <workspace> …
  next <workspace>
  list <workspace> [--state new|triaged|all] [--feature F-16|none] [--size S|M|L|none] [--priority 1|2|3|none]
       [--part "<name>"|none] [--kind bug|enhancement|none] [--similar-to 12,14] [--sort ${SORTS.join("|")}]
       [--initiative IN-4,IN-5] [--objective "<objective>"] [--parked yes|all]
       Several values with commas, except in --part and --objective: one of them has to fit. Parked ideas are only counted without --parked
  overview <workspace>   open features, Next, Later, and what is only counted
  choice <workspace>   the overview, and the events to ask the PM about
  show <workspace> <IN-ids>   an initiative with its ideas
  groups <workspace>   every idea under its initiative and objective
  triage <workspace> [<ids> | --left]   what triage starts from: the new ideas, the named ones, or with --left also those without an initiative
  candidates <workspace> <I- or IN-ids>   what the PM can take into a feature with them, numbered
  count <workspace>
  Those that show ideas to the PM end a parking whose date or release has come. --today <date> stands in for today
  set <workspace> <ids> [--title "<title>"] [--state new|triaged] [--size S|M|L|none] [--priority 1|2|3|none] [--part "<name>"|none]
       [--kind bug|enhancement|none] [--feature F-1,F-2|none] [--similar 3,4|none]
       [--initiative IN-4] [--not-again "<what must not come again>"] [--by-pm]
       --similar adds links on both sides; none takes all links of the idea away
       --by-pm marks the values as the PM's: a later call without it leaves them
  group <workspace> <ids> --name "<name>" --objective "<objective>" [--by-pm]   a new initiative in Later with these ideas
  change <workspace> <IN-ids> [--name "<name>"] [--objective "<objective>"] [--why "<the PM's words>"|none] [--ai-why "<why>"]
         [--not-again "<what must not come again>"] [--by-pm]
  objective <workspace> "<objective>" --name "<name>" [--by-pm]   renames it; the name of another one joins them
  park <workspace> <I- or IN-ids> [--until 2027-01-31 | --when "<event or answer>"]
       "F-23 is released" is an event the script sees by itself
  unpark <workspace> <I- or IN-ids>
  order <workspace> <IN-ids>|none   the whole of Next, in this order
  ungroup <workspace>   takes the ideas out of their initiatives, to make the groups again; what the PM decided stays
  join <workspace> <ids>   the lowest ID stays; of initiatives the one that stands higher in Next
  delete <workspace> <ids>   an initiative goes without its ideas, which are new again
  take <workspace> <feature folder> <I- and IN-ids>   moves the ideas; of an initiative it saves what it says now`

type Options = Record<string, string>

/** Splits `--name value` pairs from the rest; only names in `allowed`. */
function readOptions(args: string[], allowed: string[], flags: string[] = []): { options: Options; rest: string[] } {
  const options: Options = {}
  const rest: string[] = []
  for (let i = 0; i < args.length; i++) {
    if (!args[i].startsWith("--")) {
      rest.push(args[i])
      continue
    }
    const name = args[i].slice(2)
    if (flags.includes(name)) {
      options[name] = "yes"
      continue
    }
    const value = args[++i]
    if (!allowed.includes(name)) throw wrongCall(`Unknown option: --${name}`)
    if (value === undefined || value.startsWith("--")) throw wrongCall(`No value for --${name}`)
    options[name] = value
  }
  return { options, rest }
}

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
  return `I-${nextId(workspace, "last-id", ideaIds)}`
}

function list(workspace: string, args: string[]): string {
  const { options, rest } = readOptions(args, ["state", "feature", "size", "priority", "part", "kind", "similar-to", "sort", "initiative", "objective", "parked"])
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

  const parked = options.parked === undefined ? "no" : oneOf("parked", options.parked, ["yes", "all"])

  return view(workspace, (backlog, returned) => {
    if (selection.similarTo) backlog.named(selection.similarTo.map(String))
    if (options.initiative !== undefined) selection.initiative = backlog.groups(words(options.initiative)).map(({ id }) => id)
    if (options.objective !== undefined) {
      const objective = backlog.objective(oneLine(options.objective))
      const initiatives = [...backlog.initiatives.values()].filter((initiative) => initiative.objective === objective).map(({ id }) => id)
      selection.initiative = selection.initiative?.filter((id) => initiatives.includes(id)) ?? initiatives
    }
    const ideas = [...backlog.ideas.values()]
    if (ideas.length === 0) return "The idea backlog is empty."
    const isSelection = Object.keys(options).some((name) => name !== "sort")
    const fits = selectIdeas(ideas, isSelection ? selection : { state: ["triaged"] }, sort)
    const shown = fits.filter((idea) => parked === "all" || (idea.parked !== "") === (parked === "yes"))
    const hidden = parked === "no" ? fits.length - shown.length : 0
    const waiting = isSelection ? 0 : ideas.filter((idea) => idea.state !== "triaged").length
    const counts = [
      hidden > 0 && (hidden === 1 ? "1 parked idea fits too." : `${hidden} parked ideas fit too.`),
      waiting > 0 && (waiting === 1 ? "1 new idea waits for triage." : `${waiting} new ideas wait for triage.`),
    ].filter(Boolean)
    const list = shown.map(ideaLine).join("\n") || (isSelection ? "No idea matches." : "No triaged ideas.")
    return [list, counts.join("\n"), views.returnedPart(returned)].filter(Boolean).join("\n\n")
  })
}

let today = ""

/** What the PM gets to see: a parking whose trigger has come ends with it, and the text names these ideas. */
function view(workspace: string, text: (backlog: Backlog, returned: Returned[]) => string): string {
  const backlog = new Backlog(workspace)
  const returned = backlog.back(today)
  if (returned.length > 0) backlog.settle()
  const shown = text(backlog, returned)
  if (returned.length > 0) backlog.save()
  return shown
}

const noMore = (args: string[]): void => {
  if (args.length > 0) throw wrongCall(`Not needed here: ${args.join(" ")}`)
}
const withReturned = (text: string, returned: Returned[]): string => [text, views.returnedPart(returned)].filter(Boolean).join("\n\n")

function overview(workspace: string, args: string[]): string {
  noMore(args)
  return view(workspace, (backlog, returned) => withReturned(views.overview(backlog), returned))
}

function choice(workspace: string, args: string[]): string {
  noMore(args)
  return view(workspace, views.choice)
}

const show = (workspace: string, args: string[]): string => view(workspace, (backlog, returned) => withReturned(views.show(backlog, backlog.groups(args)), returned))
const candidates = (workspace: string, args: string[]): string => view(workspace, (backlog, returned) => withReturned(views.candidates(backlog, backlog.find(args)), returned))

function groups(workspace: string, args: string[]): string {
  noMore(args)
  return view(workspace, (backlog, returned) => withReturned(views.groups(backlog), returned))
}

/** Only the AI reads it, so no parking ends here. */
function triage(workspace: string, args: string[]): string {
  const { options, rest } = readOptions(args, [], ["left"])
  const backlog = new Backlog(workspace)
  const isLeft = (idea: Idea) => idea.state !== "triaged" || (options.left !== undefined && !backlog.initiativeOf(idea))
  return views.toSort(backlog, rest.length > 0 ? backlog.named(rest) : [...backlog.ideas.values()].filter(isLeft), options.left !== undefined)
}

function count(workspace: string, args: string[]): string {
  noMore(args)
  return views.ideas(ideaIds(join(workspace, "ideas")).length)
}

const lines = (ideas: Idea[]): string => ideas.map(ideaLine).join("\n")
const groupLine = (initiative: Initiative): string => `IN-${initiative.id} ${initiative.name} — ${initiative.objective}`

/** A text the PM will read as a name. */
function nameOption(options: Options, name: string): string {
  const text = oneLine(options[name] ?? "")
  if (!text) throw wrongCall(`--${name} is needed.`)
  return text
}

const addOnce = (list: string[], more: string[]): string[] => [...new Set([...list, ...more])]
const kept = (names: string[], of: string): string[] => (names.length > 0 ? [`Kept, because the PM set it: ${names.join(", ")} of ${of}`] : [])

function set(workspace: string, args: string[]): string {
  const { options, rest } = readOptions(args, ["title", "state", "size", "priority", "part", "kind", "feature", "similar", "initiative", "not-again"], ["by-pm"])
  const { "by-pm": byPm, ...given } = options
  if (Object.keys(given).length === 0) throw wrongCall("Nothing to set.")
  const none = (name: string) => options[name].trim().toLowerCase() === "none"
  const values: Record<string, Partial<Idea>> = {}
  if (options.title !== undefined) values.title = { title: nameOption(options, "title") }
  if (options.state !== undefined) values.state = { state: oneOf("state", options.state, STATES) }
  for (const [name, allowed] of [["size", SIZES], ["priority", PRIORITIES], ["kind", KINDS]] as const) {
    if (options[name] !== undefined) values[name] = { [name]: none(name) ? "" : oneOf(name, options[name], [...allowed, "none"]) }
  }
  if (options.part !== undefined) values.part = { part: none("part") ? "" : oneLine(options.part) }
  if (options.feature !== undefined) values.feature = { features: none("feature") ? [] : [...new Set(words(options.feature).map(featureId))] }

  const backlog = new Backlog(workspace)
  const ideas = backlog.named(rest)
  if (options.initiative !== undefined) {
    const [initiative, ...more] = backlog.groups([options.initiative])
    if (more.length > 0) throw wrongCall("An idea belongs to one initiative.")
    values.initiative = { initiative: initiative.id, state: "triaged" }
  }
  const similar = options.similar === undefined || none("similar") ? [] : backlog.named(words(options.similar)).map((idea) => idea.id)
  const notes: string[] = []
  for (const idea of ideas) {
    const stays = byPm ? [] : Object.keys(given).filter((name) => idea.byPm.includes(name))
    notes.push(...kept(stays, `I-${idea.id}`))
    for (const [name, value] of Object.entries(values)) if (!stays.includes(name)) Object.assign(idea, value)
    if (byPm) idea.byPm = addOnce(idea.byPm, Object.keys(given).filter((name) => name !== "state" && name !== "not-again"))
    idea.notAgain = addOnce(idea.notAgain, readNotAgain(options["not-again"] ?? ""))
    if (options.similar === undefined || stays.includes("similar")) continue
    // New links are added: the ones that are there may come from the other idea. Only `none` takes them all away
    const linked = none("similar") ? [] : [...idea.similar, ...similar]
    backlog.link(idea, linked)
    for (const other of backlog.ideas.values()) {
      if (other === idea) continue
      const rest = other.similar.filter((id) => id !== idea.id)
      if (linked.includes(other.id)) backlog.link(other, [...rest, idea.id])
      else if (rest.length < other.similar.length) backlog.link(other, rest)
    }
  }
  backlog.save()
  return [lines(ideas), ...notes].join("\n")
}

function group(workspace: string, args: string[]): string {
  const { options, rest } = readOptions(args, ["name", "objective"], ["by-pm"])
  const name = nameOption(options, "name")
  const objective = nameOption(options, "objective")
  const backlog = new Backlog(workspace)
  const named = backlog.named(rest)
  const stay = options["by-pm"] ? [] : named.filter((idea) => idea.byPm.includes("initiative") && backlog.initiativeOf(idea))
  const ideas = named.filter((idea) => !stay.includes(idea))
  const notes = stay.flatMap((idea) => kept(["initiative"], `I-${idea.id}`))
  if (ideas.length === 0) throw new Refused(1, notes.join("\n"))
  const id = nextId(workspace, "last-initiative-id", initiativeIds)
  const initiative: Initiative = { id, name, objective: backlog.objective(objective), place: undefined, why: "", aiWhy: "", byPm: options["by-pm"] ? ["name", "objective"] : [], notAgain: [], other: [], rest: "" }
  backlog.initiatives.set(id, initiative)
  for (const idea of ideas) {
    Object.assign(idea, { initiative: id, state: "triaged" })
    if (options["by-pm"]) idea.byPm = addOnce(idea.byPm, ["initiative"])
  }
  backlog.save()
  return [`New: ${groupLine(initiative)}`, lines(ideas), ...notes].join("\n")
}

function change(workspace: string, args: string[]): string {
  const { options, rest } = readOptions(args, ["name", "objective", "why", "ai-why", "not-again"], ["by-pm"])
  const { "by-pm": byPm, ...given } = options
  if (Object.keys(given).length === 0) throw wrongCall("Nothing to change.")
  const backlog = new Backlog(workspace)
  const initiatives = backlog.groups(rest)
  if (options.name !== undefined && initiatives.length > 1) throw wrongCall("--name fits one initiative only.")
  const notes: string[] = []
  for (const initiative of initiatives) {
    const stays = byPm ? [] : ["name", "objective"].filter((name) => given[name] !== undefined && initiative.byPm.includes(name))
    if (options.name !== undefined && !stays.includes("name")) initiative.name = nameOption(options, "name")
    if (options.objective !== undefined && !stays.includes("objective")) initiative.objective = backlog.objective(nameOption(options, "objective"))
    if (byPm) initiative.byPm = addOnce(initiative.byPm, ["name", "objective"].filter((name) => given[name] !== undefined))
    if (options.why !== undefined) Object.assign(initiative, { why: options.why.trim().toLowerCase() === "none" ? "" : options.why.trim(), aiWhy: "" })
    if (options["ai-why"] !== undefined) {
      if (initiative.why) stays.push("why")
      else initiative.aiWhy = options["ai-why"].trim()
    }
    initiative.notAgain = addOnce(initiative.notAgain, readNotAgain(options["not-again"] ?? ""))
    notes.push(...kept(stays, `IN-${initiative.id}`))
  }
  backlog.save()
  return [...initiatives.map(groupLine), ...notes].join("\n")
}

function renameObjective(workspace: string, args: string[]): string {
  const { options, rest } = readOptions(args, ["name"], ["by-pm"])
  if (rest.length !== 1) throw wrongCall("Name one objective.")
  const backlog = new Backlog(workspace)
  const old = backlog.objective(oneLine(rest[0]))
  const initiatives = [...backlog.initiatives.values()].filter((initiative) => initiative.objective === old)
  if (initiatives.length === 0) throw new Refused(1, `Not an objective in the idea backlog: ${rest[0]}`)
  const typed = nameOption(options, "name")
  const name = typed.toLowerCase() === old.toLowerCase() ? typed : backlog.objective(typed)
  for (const initiative of initiatives) {
    initiative.objective = name
    if (options["by-pm"]) initiative.byPm = addOnce(initiative.byPm, ["objective"])
  }
  backlog.save()
  return initiatives.map(groupLine).join("\n")
}

function order(workspace: string, args: string[]): string {
  const backlog = new Backlog(workspace)
  const next = args.length === 1 && args[0].toLowerCase() === "none" ? [] : backlog.groups(args)
  if (next.length > MOST_IN_NEXT) throw new Refused(1, "Next holds five at most: one of them has to go to Later.")
  const hidden = next.filter((initiative) => !backlog.isShown(initiative))
  if (hidden.length > 0) throw new Refused(1, `Only parked ideas, so it cannot be in Next: ${hidden.map((initiative) => `IN-${initiative.id} ${initiative.name}`).join(", ")}`)
  for (const initiative of backlog.initiatives.values()) initiative.place = next.includes(initiative) ? next.indexOf(initiative) + 1 : undefined
  backlog.save()
  return next.length === 0 ? "Nothing is in Next." : next.map((initiative, at) => `${at + 1}. ${groupLine(initiative)}`).join("\n")
}

function park(workspace: string, args: string[]): string {
  const { options, rest } = readOptions(args, ["until", "when"])
  if (options.until !== undefined && options.when !== undefined) throw wrongCall("Use --until or --when, not both.")
  if (options.until !== undefined && !isDate(options.until)) throw wrongCall(`--until: ${options.until} is not a date like 2027-01-31`)
  const trigger = options.until ?? (options.when === undefined ? NO_TRIGGER : nameOption(options, "when"))
  const backlog = new Backlog(workspace)
  const { ideas, initiatives } = backlog.find(rest)
  backlog.park(ideas, initiatives, trigger)
  backlog.save()
  return lines([...new Set([...initiatives.flatMap(({ id }) => backlog.ideasOf(id)), ...ideas])])
}

function unpark(workspace: string, args: string[]): string {
  const backlog = new Backlog(workspace)
  const { ideas, initiatives } = backlog.find(args)
  const back = [...new Set([...initiatives.flatMap(({ id }) => backlog.ideasOf(id).filter((idea) => idea.parkedWith === id)), ...ideas.filter((idea) => idea.parked !== "")])]
  backlog.unpark(back)
  backlog.save()
  return back.length === 0 ? "None of these was parked." : `No longer parked:\n${lines(back)}`
}

function ungroup(workspace: string, args: string[]): string {
  if (args.length > 0) throw wrongCall("ungroup takes no IDs.")
  const backlog = new Backlog(workspace)
  const stays = [...backlog.initiatives.values()].filter(({ place, why, aiWhy, byPm }) => place !== undefined || why || aiWhy || byPm.length > 0).map(({ id }) => id)
  const out = [...backlog.ideas.values()].filter((idea) => backlog.initiativeOf(idea) && !stays.includes(idea.initiative!) && !idea.byPm.includes("initiative"))
  for (const idea of out) idea.initiative = undefined
  backlog.save()
  return `Taken out of their initiatives: ${out.length === 1 ? "1 idea" : `${out.length} ideas`}`
}

/** The whole idea as a section of the one it is joined into. */
function joined(idea: Idea): string {
  const from = [idea.date && `Date: ${idea.date}`, idea.features.length > 0 && `from ${idea.features.join(", ")}`].filter(Boolean).join(", ")
  const header = [from, ...idea.other].filter(Boolean).join("\n")
  const body = idea.body.replace(/^(#{2,5} )/gm, "#$1").trimEnd()
  return [`## Joined from I-${idea.id}: ${idea.title || "(no title)"}`, header, body].filter(Boolean).join("\n\n")
}

function joinAny(workspace: string, args: string[]): string {
  const backlog = new Backlog(workspace)
  const { ideas, initiatives } = backlog.find(args)
  if (ideas.length > 0 && initiatives.length > 0) throw wrongCall("Join ideas or initiatives, not both.")
  if (ideas.length + initiatives.length < 2) throw wrongCall("Joining needs two of them.")
  const line = ideas.length > 0 ? ideaLine(joinIdeas(backlog, ideas)) : groupLine(joinInitiatives(backlog, initiatives))
  backlog.save()
  return line
}

function joinIdeas(backlog: Backlog, ideas: Idea[]): Idea {
  const [stays, ...others] = ideas.sort((a, b) => a.id - b.id)
  const gone = others.map((idea) => idea.id)
  stays.features = [...new Set([stays, ...others].flatMap((idea) => idea.features))]
  if (!backlog.initiativeOf(stays)) stays.initiative = others.find((idea) => backlog.initiativeOf(idea))?.initiative
  stays.body = `${[stays.body.trimEnd(), ...others.map(joined)].filter(Boolean).join("\n\n")}\n`
  for (const idea of backlog.ideas.values()) if (idea.similar.some((id) => gone.includes(id))) backlog.link(idea, [...idea.similar, stays.id])
  backlog.link(stays, [stays, ...others].flatMap((idea) => idea.similar))
  // What was active must not disappear behind a trigger
  if (others.some((idea) => idea.parked === "")) Object.assign(stays, { parked: "", parkedWith: undefined })
  backlog.remove(others)
  return stays
}

/** The one that stands higher in Next stays, or the older one when none is in Next. Joining is the PM's word: the ideas stay together from then on. */
function joinInitiatives(backlog: Backlog, initiatives: Initiative[]): Initiative {
  const [stays, ...others] = initiatives.sort((a, b) => (a.place ?? Infinity) - (b.place ?? Infinity) || a.id - b.id)
  const all = [stays, ...others]
  const texts = (why: (initiative: Initiative) => string) => [...new Set(all.map(why).filter(Boolean))].join("\n\n")
  Object.assign(stays, { why: texts(({ why }) => why), aiWhy: texts(({ aiWhy }) => aiWhy), rest: texts(({ rest }) => rest) })
  for (const field of ["name", "objective"] as const) {
    const byPm = all.find((initiative) => initiative.byPm.includes(field))
    if (byPm) Object.assign(stays, { [field]: byPm[field], byPm: addOnce(stays.byPm, [field]) })
  }
  Object.assign(stays, { notAgain: addOnce(stays.notAgain, others.flatMap(({ notAgain }) => notAgain)), other: addOnce(stays.other, others.flatMap(({ other }) => other)) })
  for (const { id } of others) {
    for (const idea of backlog.ideasOf(id)) {
      idea.initiative = stays.id
      if (idea.parkedWith === id) idea.parkedWith = stays.id
    }
  }
  for (const idea of backlog.ideasOf(stays.id)) idea.byPm = addOnce(idea.byPm, ["initiative"])
  return stays
}

function deleteAny(workspace: string, args: string[]): string {
  const backlog = new Backlog(workspace)
  const { ideas, initiatives } = backlog.find(args)
  const freed: Idea[] = []
  for (const { id, name } of initiatives) {
    for (const idea of backlog.ideasOf(id)) {
      Object.assign(idea, { initiative: undefined, state: "new", byPm: idea.byPm.filter((field) => field !== "initiative") })
      idea.notAgain = addOnce(idea.notAgain, [`initiative "${name.replaceAll(";", ",")}"`])
      freed.push(idea)
    }
  }
  backlog.remove(ideas)
  backlog.save()
  const left = freed.filter((idea) => !ideas.includes(idea))
  return [`Deleted:`, ...initiatives.map(groupLine), ...ideas.map(ideaLine), ...(left.length > 0 ? ["New again:", lines(left)] : [])].join("\n")
}

function take(workspace: string, [feature, ...args]: string[]): string {
  if (!feature) throw wrongCall("Name the feature folder.")
  const backlog = new Backlog(workspace)
  const { ideas, initiatives } = backlog.find(args)
  if (ideas.length === 0) throw wrongCall("Name the ideas to move, too.")
  mkdirSync(join(feature, "ideas"), { recursive: true })
  for (const { id } of initiatives) if (!existsSync(initiativePath(feature, id))) copyFileSync(initiativePath(workspace, id), initiativePath(feature, id))
  for (const { id } of ideas) copyFileSync(ideaPath(workspace, id), ideaPath(feature, id))
  backlog.remove(ideas)
  backlog.save()
  return `Moved into ${join(feature, "ideas")}:\n${lines(ideas)}`
}

/** The local date, or the one a test names. */
function takeToday(args: string[]): { today: string; args: string[] } {
  const at = args.indexOf("--today")
  if (at < 0) return { today: new Date().toLocaleDateString("sv-SE"), args }
  if (!isDate(args[at + 1] ?? "")) throw wrongCall("--today needs a date like 2027-01-31")
  return { today: args[at + 1], args: args.toSpliced(at, 2) }
}

const COMMANDS: Record<string, (workspace: string, args: string[]) => string> = { next, list, overview, choice, show, groups, triage, candidates, count, set, group, change, objective: renameObjective, order, park, unpark, ungroup, join: joinAny, delete: deleteAny, take }

const [command, workspace, ...typed] = process.argv.slice(2)
try {
  const { today: given, args } = takeToday(typed)
  today = given
  if (!Object.hasOwn(COMMANDS, command ?? "") || !workspace) throw wrongCall("A command and the workspace are needed.")
  if (!existsSync(workspace)) throw wrongCall(`No such folder: ${workspace}`)
  console.log(COMMANDS[command](workspace, args))
} catch (error) {
  if (!(error instanceof Refused)) throw error
  console.error(error.code === 2 ? `${error.message}\n${USAGE}` : error.message)
  process.exitCode = error.code
}
