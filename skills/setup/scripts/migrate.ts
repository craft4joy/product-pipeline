// Moves a workspace from the old structure to the constitution (spec SETUP-64 to SETUP-68): in the docs home on the branch
// `constitution-migration`, in the folder of every open feature, and on these features' branches. The usage below names
// the commands.
//
// `list` prints { rules: [{ id, feature?, name, statement, behaviours, namedIn, unclear }], words: [{ id, word, use }], running,
// features: [{ id, branch?, pushed }] }. `words` are those of a rule that its glossary avoids, with the term to use, or that
// were a term once. `unclear` are the places, as `<file>:<line>`, where a rule's name can also be ordinary text or the name of
// a behaviour or a term: `apply` does not change them. The plan for `apply` holds { rules: [{ id, part, group?, name?, statement?, once? }], workflow: [{ name,
// group, statement, once }] }, with every rule of `list`; a name or statement that is left out stays.
//
// Nothing is changed before everything is checked. Then the journal, docs/agents/constitution-migration.json, keeps the plan
// and each file of the feature folders before and after its change. When the run is cut off, `apply` with the same plan, or
// with the journal as the plan, goes on: a branch that has no old file left is done, and a file with its new text too.
// After a whole run the journal holds the plan and the printed lines, and `apply` with it prints them again: what they ask for
// is still open, and another session may have to go on. `end` deletes it. Nothing is pushed: `push:` lines name the branches that wait for it.
//
// `left: <file>:<line>: <old name>` names each place where an old name stands after the move, for somebody to settle. A file
// on a branch is `<repo folder> <branch>:<path>`; a feature's branch names only what the migration's does not. Rejected
// candidates and the PM's words under `Comes from` keep the old names without such a line.
import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { basename, join } from "node:path"
import { isDeepStrictEqual } from "node:util"
import { type Change, parseChange } from "../../../scripts/change.ts"
import { mark, openFeatures, readState as readCheck, writeWhole } from "../../../scripts/check-state.ts"
import { entriesOf, type Files, type Part, PARTS, readCommit, readFolder, removedOf, saveFiles, settled, termsOf, withEntry } from "../../../scripts/constitution-files.ts"
import { type ConstitutionRecord, itemsIn, textIn, withItem } from "../../../scripts/constitution-items.ts"
import { readLevels } from "../../../scripts/levels.ts"
import { followsLines } from "../../../scripts/merge-record.ts"
import { baseRefOf, checkNotCheckedOut, commitOf, commitOnBranch, commonOf, folderOn, git, hasRemote, inOwnWorktree, isMerged, openBranch } from "../../../scripts/own-branch.ts"
import { type Behaviour, parseTree } from "../../../scripts/tree.ts"
import { asDocs, behavioursNamedIn, danglingIn, entryNames, hasOld, leftIn, type Move, movedDocs, movedKnown, movedMergeRecord, NEW, renaming, type Rule, rulesIn, type Target, textOf, withMoved } from "./old-structure.ts"
import { docsHomeOf, folderOf, folderProblem } from "./repos.mjs"

const USAGE = `Usage: node migrate.ts list <workspace>
       node migrate.ts apply <workspace> <plan.json>
       node migrate.ts end <workspace>`
const BRANCH = "constitution-migration"
const MESSAGE = "docs: rules and glossary move into the constitution"
const JOURNAL = "docs/agents/constitution-migration.json"

type RulePlan = { id: string; part: Part; group?: string; name?: string; statement?: string; once?: boolean }
type StepPlan = { name: string; group: string; statement: string; once?: boolean }
type Plan = { rules: RulePlan[]; workflow: StepPlan[] }

/** Per file of a feature folder its text before and after; null for no file. */
type Texts = { [path: string]: { before: string | null; after: string | null } }
/** `said`: per feature branch what the second run of a cut-off `apply` has to say again. */
type Journal = Plan & { base: string | null; features: { [id: string]: Texts }; said: { [branch: string]: string[] } }
/** What the journal holds after a whole run. */
type Finished = Plan & { lines: string[] }

// What is there

/** `files`: those the migration reads. `build`: its lines. */
type Feature = { id: string; folder: string; files: Files; build: string[]; isRunning: boolean }
/** `docs`: the docs home's `docs/` as it was merged last, at the commit `base`. */
type State = { workspace: string; home?: { name: string; folder: string }; base?: string; docs: Files; features: Feature[]; global: Files; globalProblem?: string }

const READ = /^(?:terms\.md|rules\/.+|knowledge-record\.json|modules\/.+\.md|change\.md|spec\.md|merge-record\.json|constitution\/.+)$/

function linesOfFile(folder: string, file: string): string[] {
  const path = join(folder, file)
  return existsSync(path) ? readFileSync(path, "utf8").split(/\r?\n/) : []
}

/** A task that is begun and not ended, or a round of changes that is neither built nor given up. */
function isRunning(build: string[], wanted: string[]): boolean {
  const tasks = new Map(build.flatMap((line) => {
    const [, task, word] = line.match(/^Task (\d+): (started|complete|skipped)\b/) ?? []
    return task ? [[task, word] as const] : []
  }))
  const round = wanted.findLast((line) => /^Round \d+: /.test(line))
  return [...tasks.values()].includes("started") || (round !== undefined && !/: (?:not )?built$/.test(round.trimEnd()))
}

function readState(workspace: string, journal?: Journal): State {
  const { global = new Map(), globalProblem } = readLevels(workspace)
  const yaml = readFileSync(join(workspace, "pipeline.yaml"), "utf8")
  const repo = docsHomeOf(yaml)
  const problem = repo && folderProblem(workspace, repo)
  if (problem) throw new Error(problem)
  const home = repo && { name: repo.name, folder: folderOf(workspace, repo) }
  const base = home && (journal?.base ?? commitOf(home.folder, baseRefOf(home.folder)))
  const features = openFeatures(workspace).map((folder): Feature => {
    const id = basename(folder)
    const files = new Map([...readFolder(folder)].filter(([path]) => READ.test(path)))
    // as it was before the run that was cut off
    for (const [path, { before }] of Object.entries(journal?.features[id] ?? {})) before === null ? files.delete(path) : files.set(path, Buffer.from(before))
    const build = linesOfFile(folder, "build.md")
    return { id, folder, files, build, isRunning: isRunning(build, linesOfFile(folder, "wanted-changes.md")) }
  })
  return { workspace, home, base, docs: base ? docsAt(home!.folder, base) : new Map(), features, global, globalProblem }
}

const docsAt = (repo: string, commit: string): Files => readCommit(repo, commit, "docs")

type Ruled = { id: string; feature?: Feature; rule: Rule }

const productRules = ({ docs, home }: State): Map<string, Rule> => rulesIn(docs, `${home?.folder}/docs/`)
const featureRules = ({ files, folder }: Feature): Map<string, Rule> => rulesIn(files, `${folder}/`)

/** Every rule that has to find its part. A rule that a feature takes out is none. */
function allRules(state: State): Ruled[] {
  return [
    ...[...productRules(state)].map(([id, rule]) => ({ id, rule })),
    ...state.features.flatMap((feature) => [...featureRules(feature)].filter(([, rule]) => !rule.gone).map(([id, rule]) => ({ id: `${feature.id}/${id}`, feature, rule }))),
  ]
}

// The branch of a feature

/** `tip`: where its work goes on, `local` its tip on this computer. */
type Branch = { name: string; tip: string; local?: string; isPushed: boolean }

/** The feature's branch in the docs home; undefined without one, and once the PM merged it. */
function branchOf({ home, base }: State, { build }: Feature): Branch | undefined {
  if (!home) return undefined
  const about = build.flatMap((line) => {
    const [, repo, name, from] = line.match(/^(?:Repo|Docs home): (.+?) — branch (\S+) —.*? at (\w+)\s*$/) ?? []
    return repo === home.name ? [{ name, from }] : []
  }).at(-1)
  if (!about || build.some((line) => line.startsWith(`Merged: ${home.name} —`))) return undefined
  const local = commitOf(home.folder, `refs/heads/${about.name}`)
  const remote = commitOf(home.folder, `refs/remotes/origin/${about.name}`)
  if (!local && !remote) return undefined
  if (local && remote && !isIn(home.folder, local, remote) && !isIn(home.folder, remote, local)) throw new Error(`${home.folder}: ${about.name} and origin/${about.name} hold different commits; bring them together first`)
  const tip = local && (!remote || isIn(home.folder, remote, local)) ? local : remote!
  // a branch without a commit of its own looks merged, but its build has only just begun
  if (!tip.startsWith(about.from) && isMerged(home.folder, base!, tip)) return undefined
  return { name: about.name, tip, local, isPushed: remote !== undefined }
}

/** Finding out whether a branch is merged makes git write objects. While `look` runs, they go into a folder that is deleted. */
function leavingNoTrace<T>({ home }: State, look: () => T): T {
  if (!home) return look()
  const { GIT_OBJECT_DIRECTORY, GIT_ALTERNATE_OBJECT_DIRECTORIES } = process.env
  const temp = mkdtempSync(join(tmpdir(), "pp-objects-"))
  process.env.GIT_ALTERNATE_OBJECT_DIRECTORIES = git(home.folder, ["rev-parse", "--path-format=absolute", "--git-path", "objects"])
  process.env.GIT_OBJECT_DIRECTORY = temp
  try {
    return look()
  } finally {
    for (const [name, value] of Object.entries({ GIT_OBJECT_DIRECTORY, GIT_ALTERNATE_OBJECT_DIRECTORIES })) value === undefined ? delete process.env[name] : (process.env[name] = value)
    rmSync(temp, { recursive: true, force: true })
  }
}

/** Whether the later commit holds the earlier one. */
const isIn = (repo: string, earlier: string, later: string): boolean => commonOf(repo, later, earlier) === earlier

// The names that stay

/** Those of all behaviours and terms, wherever the migration changes a text: a rule's name within them is not the rule. */
function stayingNames(state: State): string[] {
  const docs = [state.docs, ...state.features.flatMap((feature) => {
    const branch = branchOf(state, feature)
    return branch ? [docsAt(state.home!.folder, branch.tip)] : []
  })]
  const features = state.features.flatMap(({ files }) => {
    const { added, modified, removed } = changeOf(files)
    const texts = [...files].filter(([path]) => NAMING.test(path)).map(([, content]) => content.toString())
    return [...[...added, ...modified, ...removed].map(({ name }) => name), ...texts.flatMap(behavioursNamedIn), ...termNames(asDocs(files))]
  })
  return [...new Set([...docs.flatMap((docs) => [...treeOf(docs).flatMap((doc) => doc.behaviours).map(({ name }) => name), ...termNames(docs)]), ...features, ...termsOf(state.global).map(({ term }) => term)])].map((name) => name.trim()).filter(Boolean)
}

const termNames = (docs: Files): string[] => glossariesIn(docs).flatMap((files) => [...termsOf(files).map(({ term }) => term), ...removedOf(files, "glossary")])
const changeOf = (files: Files): Change => parseChange(files.get("change.md")?.toString().replaceAll("\r\n", "\n") ?? "")

// list

const behaviourName = ({ name, id }: Behaviour): string => `${name} (${id})`
const treeOf = (docs: Files) => parseTree(Object.fromEntries([...docs].flatMap(([path, content]) => (path.startsWith("behaviour/") ? [[path.slice("behaviour/".length), content.toString().replaceAll("\r\n", "\n")]] : []))))

function list(state: State): string {
  const all = allRules(state)
  const tree = treeOf(state.docs).flatMap((doc) => doc.behaviours)
  const changes = new Map(state.features.map(({ id, files }) => [id, changeOf(files)]))
  const itemsOf = ({ added, modified }: Change): Behaviour[] => [...added, ...modified]
  const names = all.map(({ rule }) => rule.name)
  const staying = stayingNames(state)
  const rules = all.map(({ id, feature, rule: { name, statement } }) => {
    // the other names are looked for too, so that one is not found within a longer one
    const marked = renaming(new Map([...names.map((other) => [other, other] as const), [name, "\0"]]), staying)
    const isNamed = ([, content]: [string, Buffer]) => marked.rename(content.toString()) !== content.toString()
    // where the rule is meant, `apply` puts the new name
    const unclearIn = ([path, content]: [string, Buffer]) => leftIn(path, marked.rename(content.toString()), marked).map((found) => `${path}:${found.split(":")[0]}`)
    const follows = (behaviour: Behaviour) => `, ${followsLines(behaviour).map((line) => line.slice("Follows: ".length)).join(", ")}, `.includes(`, ${name}, `)
    const inDocs = feature ? [] : [...state.docs].filter(([path]) => /^(?:GLOSSARY|(?:behaviour|rules|constitution)\/.+)\.md$/.test(path) && basename(path) !== "REJECTED.md")
    const inFeatures = state.features.filter((other) => !feature || other === feature).map(({ id: of, files }) => ({ of, files: [...files].filter(([path]) => path.endsWith(".md") && basename(path) !== "REJECTED.md") }))
    const unclear = [
      ...inDocs.flatMap(unclearIn).map((place) => `docs/${place}`),
      ...inFeatures.flatMap(({ of, files }) => files.flatMap(unclearIn).map((place) => `features/open/${of}/${place}`)).sort(byPlace),
    ]
    const places = [
      ...inDocs.filter(([path]) => path !== `rules/${id}.md`).filter(isNamed).map(([path]) => `docs/${path}`),
      ...inFeatures.flatMap(({ of, files }) =>
        files.filter(([path]) => `${of}/${path}` !== `${feature?.id}/rules/${id.split("/")[1]}.md` && (feature || path !== `rules/${id}.md`))
          .filter(isNamed).map(([path]) => `features/open/${of}/${path}`).sort(byPlace)),
    ]
    const following = [...tree, ...(feature ? itemsOf(changes.get(feature.id)!) : [])].filter(follows).map(behaviourName)
    return { id, ...(feature && { feature: feature.id }), name, statement, behaviours: [...new Set(following)], namedIn: places, unclear }
  })
  const features = state.features.map((feature) => {
    const branch = branchOf(state, feature)
    return { id: feature.id, ...(branch && { branch: branch.name }), pushed: branch?.isPushed ?? false }
  })
  return JSON.stringify({ rules, words: wordsOf(state, all), running: state.features.filter((feature) => feature.isRunning).map(({ id }) => id), features }, null, 2)
}

/** The module files first, as they are what the others are generated from. */
const byPlace = (a: string, b: string): number => Number(b.includes("/modules/")) - Number(a.includes("/modules/")) || a.localeCompare(b, "en")

/** The word alone, in the singular, the plural or the possessive. */
function anyForm(word: string): RegExp {
  const plain = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  const forms = /y$/i.test(word) ? `(?:${plain}|${plain.slice(0, -1)}ies)` : `${plain}(?:e?s)?`
  return new RegExp(`(?<![\\p{L}])${forms}(?:['’]s?)?(?![\\p{L}])`, "iu")
}

function wordsOf(state: State, all: Ruled[]): { id: string; word: string; use: string }[] {
  const product = productTerms(state.docs)
  const gone = goneTerms(state, product)
  return all.flatMap(({ id, feature, rule }) => {
    const own = feature ? asDocs(feature.files) : new Map()
    const removed = feature ? glossariesIn(own).flatMap((files) => removedOf(files, "glossary")) : []
    const changed = productTerms(own)
    const terms = [...product.filter(({ term }) => !removed.includes(term) && !changed.some((other) => other.term === term)), ...changed]
    const isTerm = (word: string) => terms.some(({ term }) => term.toLowerCase() === word.toLowerCase())
    const avoided = new Map<string, string[]>()
    for (const { term, text } of terms)
      for (const word of (text.match(/^_Avoid_:(.*)$/m)?.[1] ?? "").split(",").map((word) => word.trim()).filter((word) => word && !isTerm(word))) avoided.set(word, [...(avoided.get(word) ?? []), term])
    for (const word of [...gone, ...removed]) if (!isTerm(word) && ![...avoided.keys()].some((other) => other.toLowerCase() === word.toLowerCase())) avoided.set(word, [])
    const text = `${rule.name}\n${rule.statement}`.replace(/`[^`\n]*`/g, "")
    return [...avoided].filter(([word]) => anyForm(word).test(text)).map(([word, use]) => ({ id, word, use: use.join(" or ") }))
  })
}

const glossariesIn = (docs: Files): Files[] => ["GLOSSARY.md", `${NEW}GLOSSARY.md`].flatMap((path) => (docs.has(path) ? [new Map([["GLOSSARY.md", docs.get(path)!]])] : []))
const productTerms = (docs: Files) => glossariesIn(docs).flatMap(termsOf)

/** The names that were a term in an earlier state of the product's glossary. */
function goneTerms({ home, base }: State, now: { term: string }[]): string[] {
  if (!home || !base) return []
  const paths = ["docs/GLOSSARY.md", "docs/constitution/GLOSSARY.md"]
  const commits = git(home.folder, ["log", "--first-parent", "--format=%H", base, "--", ...paths]).split("\n").filter(Boolean)
  const earlier = commits.flatMap((commit) => paths.flatMap((path) => {
    const { status, stdout } = spawnSync("git", ["-C", home.folder, "show", `${commit}:${path}`], { maxBuffer: 1024 * 1024 * 1024 })
    return status === 0 ? termsOf(new Map([["GLOSSARY.md", stdout]])).map(({ term }) => term) : []
  }))
  return [...new Set(earlier)].filter((term) => !now.some((other) => other.term === term))
}

// The plan

function readPlan(file: string): Plan {
  const wrong = (what: string) => new Error(`${file}: ${what}`)
  let plan: Plan
  try {
    plan = JSON.parse(readFileSync(file, "utf8"))
  } catch (error) {
    throw wrong((error as Error).message)
  }
  const { rules, workflow = [] } = plan ?? {}
  if (!Array.isArray(rules) || !Array.isArray(workflow)) throw wrong("`rules` and `workflow` must be lists")
  const isText = (text: unknown) => typeof text === "string" && text.trim() !== ""
  const isTextOrNone = (text: unknown) => text === undefined || isText(text)
  for (const item of rules) if (!isText(item?.id) || ![item.group, item.name, item.statement].every(isTextOrNone)) throw wrong(`not a rule: ${JSON.stringify(item)}`)
  for (const item of workflow) if (![item?.name, item?.group, item?.statement].every(isText)) throw wrong(`not a workflow entry: ${JSON.stringify(item)}`)
  return { rules, workflow }
}

/** What moves where: `product` for the docs home, `features` for each open feature. */
type Moves = { product: Move; features: Map<string, Move> }

/** The plan together with the rules it speaks of. Every problem is named at once. */
function movesOf(state: State, { rules, workflow }: Plan): Moves {
  const all = allRules(state)
  const problems: string[] = []
  const targets = new Map<string, Target>()
  for (const { id, rule } of all) {
    const planned = rules.filter((item) => item.id === id)
    const problem = planned.length === 0 ? "it has no part in the plan" : planned.length > 1 ? "it stands in the plan twice" : problemOf(planned[0])
    if (problem) problems.push(`${id}: ${problem}`)
    else targets.set(id, { rule, part: planned[0].part, group: planned[0].group, name: (planned[0].name ?? rule.name).trim(), statement: planned[0].statement, once: planned[0].once })
  }
  for (const { id } of rules) if (!all.some((rule) => rule.id === id) && !isMovedBefore(state, id)) problems.push(`${id}: there is no rule with this ID`)
  for (const step of workflow) {
    const problem = problemOf({ ...step, part: "workflow" })
    if (problem) problems.push(`${step.name}: ${problem}`)
  }

  const product = new Map([...productRules(state).keys()].flatMap((id) => (targets.has(id) ? [[id, targets.get(id)!] as const] : [])))
  const staying = stayingNames(state)
  const move = (own: Map<string, Target>): Move => ({ own, product, ...renaming(new Map([...product.values(), ...own.values()].map(({ rule, name }) => [rule.name, name])), staying) })
  problems.push(...doubles([...[...product.values()].map(({ name }) => name), ...workflow.map(({ name }) => name.trim())], "the product"))
  problems.push(...doubles([...product.values()].map(({ rule }) => rule.name), "the product, today"))
  const features = new Map(state.features.map((feature) => {
    const own = new Map([...featureRules(feature).keys()].flatMap((id) => (targets.has(`${feature.id}/${id}`) ? [[id, targets.get(`${feature.id}/${id}`)!] as const] : [])))
    for (const [id, target] of own) {
      const same = product.get(id)
      if (same && same.part !== target.part) problems.push(`${feature.id}/${id}: it is the same rule as ${id}; give both the same part`)
      const named = [...product.values()].find((other) => other.rule.name === target.rule.name)
      if (named && named.name !== target.name) problems.push(`${feature.id}/${id}: it has the name of a rule of the product, "${target.rule.name}"; give both the same new name`)
    }
    // the feature's own rules stand in place of those in the same file
    problems.push(...doubles([...[...product].filter(([id]) => !featureRules(feature).has(id)).map(([, { name }]) => name), ...workflow.map(({ name }) => name.trim()), ...[...own.values()].map(({ name }) => name)], feature.id))
    return [feature.id, move(own)]
  }))
  if (problems.length > 0) throw new Error([...new Set(problems)].join("\n"))
  return { product: move(new Map()), features }
}

const doubles = (names: string[], where: string): string[] => [...new Set(names.filter((name, index) => names.indexOf(name) !== index))].map((name) => `${where}: two entries would have the name "${name}"`)

function problemOf({ part, group, name, once }: Partial<RulePlan>): string | undefined {
  if (part === undefined) return "it has no part in the plan"
  if (!Object.hasOwn(PARTS, part)) return `"${part}" is no part`
  if (part === "glossary" || part === "design-system") return `no rule can stand in the part ${part}: it has no statements`
  const { groups } = PARTS[part]
  if (groups && !groups.includes(group ?? "")) return `"${group ?? ""}" is no heading of the part ${part}; it has ${groups.join(", ")}`
  if (!groups && group !== undefined) return `the part ${part} has no headings`
  if (once !== undefined && (typeof once !== "boolean" || (once && part !== "workflow"))) return "`once` is for the workflow only"
  if (name && /[\r\n]|\*\*/.test(name)) return `"${name}" can't be a name`
  return undefined
}

/** After a whole run the old files are gone where the rule was, and the new ones are there. */
function isMovedBefore({ docs, features }: State, id: string): boolean {
  const [feature] = id.includes("/") ? id.split("/") : []
  const place = feature ? features.find((other) => other.id === feature)?.files : docs
  return place !== undefined && !hasOld(feature ? asDocs(place) : place) && [...place.keys()].some((path) => path.startsWith(NEW))
}

/** The docs home's `docs/` after the move, with the PM's steps in the workflow. */
function movedProduct(docs: Files, move: Move, { workflow }: Plan, where: string): Files {
  const moved = hasOld(docs) ? movedDocs(docs, move, where) : docs
  const own = below(moved)
  const steps = workflow.reduce((files, { name, group, statement, once = false }) =>
    withMoved(files, { part: "workflow", name: name.trim(), group, statement: settled(statement), once, overrules: [], sections: { "Comes from": [], Generalises: [], Exceptions: [] } }, `the workflow entry "${name}"`), own)
  return steps === own ? moved : new Map([...moved, ...[...steps].map(([path, content]) => [NEW + path, content] as const)])
}

/** A feature's files that name entries. */
const NAMING = /^(?:modules\/.+|change|spec)\.md$/

/** What changes in a feature's folder. */
function movedFeature(state: State, feature: Feature, move: Move): Texts {
  const { files, folder } = feature
  const text = (path: string) => (files.has(path) ? textOf(files.get(path)!, `${folder}/${path}`) : undefined)
  const json = (path: string) => {
    try {
      return JSON.parse(text(path)!)
    } catch (error) {
      throw new Error(`${folder}/${path} can't be read: ${(error as Error).message}`)
    }
  }
  const after = new Map([...files].filter(([path]) => !/^(?:terms\.md$|rules\/|knowledge-record\.json$)/.test(path) || basename(path).startsWith(".")))
  for (const [path, content] of movedDocs(asDocs(files), move, `${folder}/`, { isFolder: true })) if (path.startsWith(NEW)) after.set(`${NEW}product/${path.slice(NEW.length)}`, content)
  for (const path of files.keys()) if (NAMING.test(path)) after.set(path, Buffer.from(move.rename(text(path)!)))
  const put = (path: string, value: object) => after.set(path, Buffer.from(`${JSON.stringify(value, null, 2)}\n`))
  if (files.has("knowledge-record.json")) {
    const record: Partial<ConstitutionRecord> = files.has(RECORD) ? json(RECORD) : {}
    const known = movedKnown(json("knowledge-record.json"), move, `${folder}/knowledge-record.json`)
    // what the new record knows came later
    for (const [key, texts] of Object.entries(record.known ?? {})) known[key] = [...(known[key] ?? []), ...texts].filter((text, index, all) => index === 0 || text !== all[index - 1])
    if (files.has(RECORD) || Object.keys(known).length > 0) put(RECORD, { known: {}, forward: {}, overruled: {}, told: [], kept: [], ...record, known })
  }
  if (files.has("merge-record.json")) {
    const record = json("merge-record.json")
    const branch = branchOf(state, feature)
    const docs = branch && docsAt(state.home!.folder, branch.tip)
    const now = movedMergeRecord(record, move, (id) => (docs?.get(`rules/${id}.md`) ?? files.get(`rules/${id}.md`) ?? state.docs.get(`rules/${id}.md`))?.toString())
    if (!isDeepStrictEqual(now, record)) put("merge-record.json", now)
  }
  const paths = [...new Set([...after.keys(), ...files.keys()])].filter((path) => !(files.has(path) && after.get(path)?.equals(files.get(path)!)))
  return Object.fromEntries(paths.sort().map((path) => [path, { before: text(path) ?? null, after: after.has(path) ? textOf(after.get(path)!, path) : null }]))
}

const RECORD = `${NEW}record.json`

// The checks before the first change

/** `docs`: the branch's own after the move, `from` those of the commit it started from. */
type BranchWork = { feature: Feature; branch: Branch; folder?: string; docs: Files; from: Files }
/** `left`: the lines about the feature folders. */
type Work = { needsBranch: boolean; folders: Map<string, Texts>; branches: BranchWork[]; notMoved: string[]; left: string[] }

function prepare(state: State, plan: Plan, moves: Moves): Work {
  const { home, base, docs, features, global, globalProblem } = state
  const running = features.filter((feature) => feature.isRunning).map(({ id }) => id)
  if (running.length > 0) throw new Error(`${running.join(", ")}: a build or a round of changes is running; the migration starts after it has ended or stopped`)

  const moved = movedProduct(docs, moves.product, plan, `${home?.folder}/docs/`)
  const needsBranch = !isSame(docs, moved)
  if (needsBranch && !home) throw new Error("pipeline.yaml names no docs home for the workflow entries")
  const names = [...entryNames(below(moved)), ...entryNames(global)]
  const dangling = danglingInTree(docs, names, moves.product, `${home?.folder}/docs/`)
  const left: string[] = []
  const folders = new Map(features.map((feature) => {
    const move = moves.features.get(feature.id)!
    const texts = movedFeature(state, feature, move)
    const now = new Map([...feature.files, ...Object.entries(texts).map(([path, { after }]) => [path, Buffer.from(after ?? "")] as const)])
    const live = [...names, ...["product", "global"].flatMap((level) => entryNames(below(now, `${NEW}${level}/`)))]
    for (const [path, content] of feature.files) if (NAMING.test(path)) dangling.push(...danglingIn(content.toString(), live, move.rename).map((found) => `${feature.folder}/${path}:${found}`))
    const gone = Object.entries(texts).filter(([, { after }]) => after === null).map(([path]) => path)
    left.push(...leftLines(new Map([...now].filter(([path]) => !gone.includes(path))), move, `${feature.folder}/`))
    return [feature.id, { texts, live }] as const
  }))

  const branches = features.flatMap((feature): BranchWork[] => {
    const branch = branchOf(state, feature)
    if (!home || !base || !branch) return []
    const own = docsAt(home.folder, branch.tip)
    if (!hasOld(own)) return []
    const where = `${home.folder}, ${branch.name}: docs/`
    const start = docsAt(home.folder, commonOf(home.folder, base, branch.tip))
    const move = moves.features.get(feature.id)!
    checkRulesKnown(own, start, move, featureRules(feature), where)
    const work = { feature, branch, docs: movedDocs(own, move, where), from: movedDocs(start, move, `${home.folder}, before ${branch.name}: docs/`) }
    dangling.push(...danglingInTree(own, [...folders.get(feature.id)!.live, ...entryNames(below(work.docs))], move, where))
    return [{ ...work, folder: checkFolder(home.folder, base, branch, own, work.docs) }]
  })
  if (dangling.length > 0) throw new Error([...dangling.map((line) => `names nothing after the move: ${line}`), ...(globalProblem ? [`The global constitution could not be read: ${globalProblem}`] : []), "Correct these lines first"].join("\n"))

  const next = home && needsBranch ? openBranch(home.folder, BRANCH, base!, () => false) : undefined
  if (next?.local && hasOld(docsAt(home!.folder, next.start))) checkNotCheckedOut(home!.folder, next.name)
  if (needsBranch) checkReadable(state.workspace)
  // git asks for it only when it commits
  if (needsBranch || branches.length > 0) git(home!.folder, ["var", "GIT_COMMITTER_IDENT"])
  return { needsBranch, folders: new Map([...folders].map(([id, { texts }]) => [id, texts])), branches, notMoved: needsBranch ? uncommitted(home!.folder).filter(isOldPath) : [], left }
}

/** The files, below `docs/` or a feature folder, in which the migration puts the new names. */
const RENAMED = /^(?:behaviour\/[^/]+|(?:constitution|constitution\/product)\/(?!REJECTED)[A-Z_]+|modules\/.+|change|spec)\.md$/

/** The `left:` lines. Those of `known`, which has the same line in the same file, are not named again. */
function leftLines(files: Files, move: Move, where: string, known: Files = new Map()): string[] {
  return [...files].filter(([path]) => RENAMED.test(path)).sort(([a], [b]) => a.localeCompare(b, "en")).flatMap(([path, content]) => {
    const [lines, others] = [content, known.get(path)].map((text) => text?.toString().split(/\r?\n/) ?? [])
    return leftIn(path, content.toString(), move).filter((found) => !others.includes(lines[parseInt(found) - 1])).map((found) => `left: ${where}${path}:${found}`)
  })
}

/** The state of the check, which is written right after the first commit. */
function checkReadable(workspace: string): void {
  try {
    readCheck(workspace)
  } catch (error) {
    throw new Error(`${workspace}/docs/agents/constitution-check.json can't be read: ${(error as Error).message}`)
  }
}

const isOldPath = (path: string): boolean => /^docs\/(?:GLOSSARY\.md$|rules\/)/.test(path)
const below = (files: Files, folder = NEW): Files => new Map([...files].filter(([path]) => path.startsWith(folder)).map(([path, content]) => [path.slice(folder.length), content]))
const isSame = (one: Files, other: Files): boolean => one.size === other.size && [...one].every(([path, content]) => other.get(path)?.equals(content))

const danglingInTree = (docs: Files, live: string[], { rename }: Move, where: string): string[] =>
  [...docs].filter(([path]) => /^behaviour\/[^/]+\.md$/.test(path)).flatMap(([path, content]) => danglingIn(content.toString(), live, rename).map((found) => `${where}${path}:${found}`))

/** A rule on the branch that is neither the product's nor in the feature's folder has no part. One the product took out since goes. */
function checkRulesKnown(own: Files, start: Files, { own: planned, product }: Move, inFolder: Map<string, Rule>, where: string): void {
  for (const id of rulesIn(own, where).keys()) {
    const path = `rules/${id}.md`
    const isKnown = planned.has(id) || product.has(id) || inFolder.has(id) || start.get(path)?.equals(own.get(path)!)
    if (!isKnown) throw new Error(`${where}${path}: this rule stands neither in the product nor in the feature's folder; write it into the folder's rules/ first, or delete it on the branch`)
  }
}

/** The paths with uncommitted changes, also new ones. */
const uncommitted = (folder: string): string[] =>
  execFileSync("git", ["--no-optional-locks", "-C", folder, "status", "--porcelain", "-z", "--no-renames", "--untracked-files=all"], { encoding: "utf8", stdio: "pipe", maxBuffer: 1024 * 1024 * 1024 }).split("\0").filter(Boolean).map((line) => line.slice(3))

/** The folder in which the branch is checked out, once nothing there is in the way. */
function checkFolder(repo: string, base: string, { name, tip }: Branch, before: Files, after: Files): string | undefined {
  const folder = folderOn(repo, name)
  if (!folder) return undefined
  if (realpathSync(folder) === realpathSync(repo)) throw new Error(`${repo}: ${name} is checked out in the normal folder; switch to another branch there first`)
  if (commitOf(folder, "MERGE_HEAD")) throw new Error(`${folder}: a merge is not finished there; end it first`)
  const merged = git(repo, ["diff", "--name-only", "--no-renames", "-z", `${commonOf(repo, base, tip)}`, base]).split("\0").filter(Boolean)
  const changed = [...new Set([...before.keys(), ...after.keys()])].filter((path) => !(before.has(path) && after.get(path)?.equals(before.get(path)!))).map((path) => `docs/${path}`)
  const isInWay = (path: string) => /^docs\/(?:GLOSSARY\.md$|rules\/|constitution\/)/.test(path) || [...merged, ...changed].some((other) => path === other || other.startsWith(`${path.replace(/\/$/, "")}/`) || path.startsWith(`${other}/`))
  const found = uncommitted(folder).filter(isInWay)
  if (found.length > 0) throw new Error(`${folder} has uncommitted changes in the way: ${found.join(", ")}; commit them or take them back first`)
  return folder
}

// The changes

function apply(workspace: string, file: string): string[] {
  const plan = readPlan(file)
  const journalFile = join(workspace, JOURNAL)
  const found: Journal | Finished | undefined = existsSync(journalFile) ? JSON.parse(readFileSync(journalFile, "utf8")) : undefined
  if (found && !isDeepStrictEqual({ rules: found.rules, workflow: found.workflow }, plan)) throw new Error(`A migration with another plan was cut off. Finish it first: apply ${workspace} ${journalFile}`)
  if (found && "lines" in found) return found.lines
  const journal = found
  const state = readState(workspace, journal)
  const { moves, work } = leavingNoTrace(state, () => {
    const moves = movesOf(state, plan)
    return { moves, work: prepare(state, plan, moves) }
  })
  const { needsBranch, folders: prepared, branches } = work
  const folders = journal ? new Map(Object.entries(journal.features)) : new Map([...prepared].filter(([, texts]) => Object.keys(texts).length > 0))
  for (const [id, texts] of folders) checkUnchanged(join(workspace, "features", "open", id), texts)
  if (!needsBranch && folders.size === 0 && branches.length === 0) return ["Nothing to migrate."]

  try {
    return change(state, plan, moves, { ...work, folders }, journalFile, journal?.said ?? {})
  } catch (error) {
    const next = existsSync(journalFile) ? "The migration is not finished. When this is settled, run the same command again: it goes on where it stopped." : "Nothing is changed yet."
    throw new Error(`${(error as Error).message}\n${next}`)
  }
}

function change(state: State, plan: Plan, moves: Moves, { needsBranch, folders, branches, notMoved, left }: Work, journalFile: string, said: Journal["said"]): string[] {
  const { workspace, home, base } = state
  const lines: string[] = []
  const journal: Journal = { ...plan, base: base ?? null, features: Object.fromEntries(folders), said }
  const saveJournal = () => writeWhole(journalFile, `${JSON.stringify(journal, null, 2)}\n`)
  // before the first commit: from then on, only this plan can go on
  saveJournal()
  let made: string | undefined
  if (home && needsBranch) {
    const { branch } = commitProduct(state, plan, moves.product, folders, journalFile)
    if (tipOf(home.folder, branch)) {
      made = branch
      // right away: the PM can merge the branch while the rest still waits
      mark(workspace, "product", home.folder, made)
    }
    // also when an earlier run made the commit: nothing else names the branch
    if (made) lines.push(`migrated: ${home.folder} ${branch}`)
    lines.push(...notMoved.map((path) => `not moved: ${home.folder}/${path} has uncommitted changes`))
  }

  for (const [id, texts] of folders) {
    const folder = join(workspace, "features", "open", id)
    writeTexts(folder, texts)
    lines.push(`migrated: ${folder}`)
  }

  const partner = home && partnerOf(home.folder, made)
  const product = partner && docsAt(home!.folder, partner.commit)
  const leftInProduct = product && needsBranch ? leftLines(product, moves.product, `${home!.folder} ${partner.name}:docs/`) : []
  const again = Object.entries(said).filter(([name]) => !branches.some(({ branch }) => branch.name === name)).flatMap(([, lines]) => lines)
  lines.push(...again.filter((line) => !line.startsWith("left: ")))
  const leftOnBranches = again.filter((line) => line.startsWith("left: "))
  for (const work of branches) {
    const { name } = work.branch
    lines.push(moveBranch(home!.folder, work, partner, (line, commit) => {
      const found = leftLines(docsAt(home!.folder, commit), moves.features.get(work.feature.id)!, `${home!.folder} ${name}:docs/`, product)
      leftOnBranches.push(...found)
      // before the branch changes: afterwards it counts as done
      journal.said = { ...journal.said, [name]: [...(line.startsWith("migrated without") ? [line] : []), ...found] }
      saveJournal()
    }))
  }

  // also a branch that an earlier run changed
  const isMoved = ({ name, tip }: Branch) => branches.some(({ branch }) => branch.name === name) || (made !== undefined && isIn(home!.folder, partner!.commit, tip))
  const pushed = state.features.flatMap((feature) => branchOf(state, feature) ?? []).filter((branch) => branch.isPushed && isMoved(branch))
  const finished: Finished = { ...plan, lines: [...lines, ...leftInProduct, ...left, ...leftOnBranches, ...pushLines(state, [...(made ? [made] : []), ...pushed.map(({ name }) => name)])] }
  writeWhole(journalFile, `${JSON.stringify(finished, null, 2)}\n`)
  return finished.lines
}

/** Deletes the journal once what the lines of `apply` ask for is done. */
function end(workspace: string): string {
  const file = join(workspace, JOURNAL)
  if (existsSync(file) && !("lines" in JSON.parse(readFileSync(file, "utf8")))) throw new Error(`The migration is not finished. Finish it first: apply ${workspace} ${file}`)
  rmSync(file, { force: true })
  return "Ended."
}

/** The docs home's own move. When git refuses it, nothing is changed, and the journal goes: another plan can follow. */
function commitProduct({ workspace, home }: State, plan: Plan, move: Move, folders: Map<string, Texts>, journalFile: string): ReturnType<typeof commitOnBranch> {
  const repo = home!.folder
  try {
    return commitOnBranch(repo, BRANCH, MESSAGE, (worktree) => {
      const docs = readFolder(join(worktree, "docs"))
      const where = `${repo}, ${BRANCH}: docs/`
      const added = [...rulesIn(docs, where).keys()].find((id) => !move.product.has(id))
      if (added) throw new Error(`${repo}: docs/rules/${added}.md came since the plan was made; make the plan again`)
      saveFiles(join(worktree, "docs"), docs, movedProduct(docs, move, plan, where))
    })
  } catch (error) {
    const base = baseRefOf(repo)
    const isBegun = openBranch(repo, BRANCH, base, () => false).start !== base
      || [...folders].some(([id, texts]) => Object.entries(texts).some(([path, { before }]) => readIfThere(join(workspace, "features", "open", id, path)) !== before))
    if (!isBegun) rmSync(journalFile)
    throw error
  }
}

/** What a feature's branch is merged with. Without a branch that waits, the last merged state can have the new structure already. */
function partnerOf(repo: string, made?: string): { name: string; commit: string } | undefined {
  const name = made ?? baseRefOf(repo)
  const commit = made ? tipOf(repo, made)! : commitOf(repo, name)!
  return made || below(docsAt(repo, commit)).size > 0 ? { name, commit } : undefined
}

const tipOf = (repo: string, branch: string): string | undefined => commitOf(repo, `refs/heads/${branch}`) ?? commitOf(repo, `refs/remotes/origin/${branch}`)

/** The branches whose commits the remote does not have. */
function pushLines({ home }: State, branches: string[]): string[] {
  if (!home || !hasRemote(home.folder)) return []
  return branches.flatMap((branch) => (tipOf(home.folder, branch) !== commitOf(home.folder, `refs/remotes/origin/${branch}`) ? [`push: ${home.folder} ${branch}`] : []))
}

const readIfThere = (path: string): string | null => (existsSync(path) ? readFileSync(path, "utf8") : null)

function checkUnchanged(folder: string, texts: Texts): void {
  for (const [path, { before, after }] of Object.entries(texts))
    if (![before, after].includes(readIfThere(join(folder, path)))) throw new Error(`${join(folder, path)} was changed since the migration was cut off; put its text from ${JOURNAL} back first`)
}

/** First what is new, then what goes: cut off in between, nothing is missing. */
function writeTexts(folder: string, texts: Texts): void {
  for (const [path, { after }] of Object.entries(texts)) if (after !== null && readIfThere(join(folder, path)) !== after) writeWhole(join(folder, path), after)
  for (const [path, { after }] of Object.entries(texts)) if (after === null) rmSync(join(folder, path), { force: true })
  const rules = join(folder, "rules")
  if (existsSync(rules) && readdirSync(rules).length === 0) rmdirSync(rules)
}

// A feature's branch

/** Commits the move onto the feature's branch, together with the migration when both fit. Returns the line that says so, which `beforeMove` gets with the commit. */
function moveBranch(repo: string, { branch, folder, docs, from }: BranchWork, partner: { name: string; commit: string } | undefined, beforeMove: (line: string, commit: string) => void): string {
  let conflicts: string[] = []
  const commit = inOwnWorktree(repo, branch.tip, (worktree, hooks) => {
    if (partner && !isIn(repo, partner.commit, branch.tip)) conflicts = mergeInto(worktree, partner.commit, docs, from)
    if (!partner || conflicts.length > 0) writeDocs(worktree, docs)
    git(worktree, [...hooks, "commit", "--quiet", "-m", MESSAGE])
    return git(worktree, ["rev-parse", "HEAD"])
  })
  const line = `migrated${conflicts.length > 0 ? ` without merging ${partner!.name}, which conflicts in ${conflicts.join(", ")}` : ""}: ${repo} ${branch.name}`
  beforeMove(line, commit)
  // git refuses both when the branch moved since, and the first one when a file there is in the way
  if (folder) git(folder, ["merge", "--ff-only", "--no-autostash", "--quiet", commit])
  else git(repo, ["update-ref", "-m", `commit: ${MESSAGE}`, `refs/heads/${branch.name}`, commit, branch.local ?? ""])
  return line
}

/** Makes `docs/` hold exactly this and adds it. */
function writeDocs(worktree: string, docs: Files): void {
  saveFiles(join(worktree, "docs"), readFolder(join(worktree, "docs")), docs)
  git(worktree, ["add", "--all", "--force", "--", "docs"])
}

/** The places the migration writes itself. What else conflicts is not its to settle. */
const isOurs = (path: string): boolean => /^docs\/(?:GLOSSARY\.md$|rules\/|constitution\/|behaviour\/)/.test(path)

/** Leaves the merge ready for its commit, or takes it back and returns the files that conflict. */
function mergeInto(worktree: string, commit: string, own: Files, from: Files): string[] {
  try {
    git(worktree, ["-c", "rerere.enabled=false", "merge", "--no-commit", "--no-ff", "--no-autostash", "--quiet", commit])
  } catch (error) {
    if (!commitOf(worktree, "MERGE_HEAD")) throw error
  }
  const other = docsAt(worktree, commit)
  const joined = new Map([...readFolder(join(worktree, "docs"))].filter(([path]) => !isOurs(`docs/${path}`)))
  const conflicts = git(worktree, ["diff", "--name-only", "--diff-filter=U", "-z"]).split("\0").filter((path) => path && !isOurs(path))
  for (const path of [...new Set([...own.keys(), ...from.keys(), ...other.keys()])].filter((path) => isOurs(`docs/${path}`)).sort()) {
    const content = joinedFile(path, from.get(path), own.get(path), other.get(path))
    if (content === "conflict") conflicts.push(`docs/${path}`)
    else if (content) joined.set(path, content)
  }
  if (conflicts.length > 0) git(worktree, ["merge", "--abort"])
  else writeDocs(worktree, joined)
  return conflicts
}

const isEqual = (one?: Buffer, other?: Buffer): boolean => (one && other ? one.equals(other) : one === other)

/** What both sides made of a file; undefined when it goes. */
function joinedFile(path: string, from: Buffer | undefined, own: Buffer | undefined, other: Buffer | undefined): Buffer | undefined | "conflict" {
  if (isEqual(own, from) || isEqual(own, other)) return other
  if (isEqual(other, from)) return own
  const text = own && other && joinedText(from ?? Buffer.from(""), own, other)
  if (text) return text
  return /^constitution\/[A-Z_]+\.md$/.test(path) ? joinedEntries(path.slice(NEW.length), from, own, other) : "conflict"
}

/** Git's merge of the lines; undefined when they conflict. */
function joinedText(...[from, own, other]: Buffer[]): Buffer | undefined {
  const temp = mkdtempSync(join(tmpdir(), "pp-join-"))
  try {
    const files = [own, from, other].map((content, index) => {
      writeFileSync(join(temp, String(index)), content)
      return join(temp, String(index))
    })
    const { status, stdout } = spawnSync("git", ["merge-file", "-p", ...files], { maxBuffer: 1024 * 1024 * 1024 })
    return status === 0 ? stdout : undefined
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

/** The other side's file with each entry, term and candidate the branch changed: neighbours are a conflict for git only. */
function joinedEntries(file: string, ...sides: (Buffer | undefined)[]): Buffer | undefined | "conflict" {
  const [from, own, other] = sides.map((content): Files => (content ? new Map([[file, content]]) : new Map()))
  if (proseOf(from) !== proseOf(own)) return "conflict"
  const gone = itemsIn(from, "product").filter((item) => textIn(own, item) === null).map((item) => ({ ...item, text: null }))
  let joined = other
  for (const item of [...itemsIn(own, "product"), ...gone]) {
    const [before, there] = [textIn(from, item), textIn(other, item)]
    if (item.text === before || item.text === there) continue
    if (there !== before || item.kind === "exception") return "conflict"
    joined = withItem(joined, item, own)
  }
  for (const part of Object.keys(PARTS) as Part[])
    for (const entry of entriesOf(joined, part)) {
      const [mine, old] = [own, from].map((files) => entriesOf(files, part).find(({ name }) => name === entry.name)?.sections)
      if (!mine) continue
      const both = (list: "Generalises" | "Exceptions") => {
        const [now, before] = [mine[list], old?.[list] ?? []]
        const kept = entry.sections[list].filter((line) => now.includes(line) || !before.includes(line))
        return [...kept, ...now.filter((line) => !before.includes(line) && !kept.includes(line))]
      }
      joined = withEntry(joined, { ...entry, sections: { ...entry.sections, Generalises: both("Generalises"), Exceptions: both("Exceptions") } })
    }
  return joined.get(file)
}

/** What a glossary says outside its terms and headings. */
function proseOf(files: Files): string {
  const text = settled(files.get("GLOSSARY.md")?.toString() ?? "")
  return text.replace(/^\*\*.+?\*\*:.*(?:\n(?!\s*$|#|\*\*.+?\*\*:).*)*/gm, "").split("\n").filter((line) => line.trim() !== "" && !line.startsWith("## ")).join("\n")
}

// The command line

/** What the command prints; undefined for a wrong call. */
function run([command, workspace, ...args]: string[]): string | undefined {
  if (!workspace || !existsSync(workspace)) return undefined
  if (command === "apply" && args.length === 1) return apply(workspace, args[0]).join("\n")
  if (command === "end" && args.length === 0) return end(workspace)
  if (command !== "list" || args.length > 0) return undefined
  const journal = join(workspace, JOURNAL)
  if (existsSync(journal)) throw new Error(`The migration was cut off. Finish it: apply ${workspace} ${journal}`)
  const state = readState(workspace)
  return leavingNoTrace(state, () => list(state))
}

try {
  const output = run(process.argv.slice(2))
  if (output === undefined) console.error(USAGE)
  else console.log(output)
  process.exitCode = output === undefined ? 2 : 0
} catch (error) {
  console.error((error as Error).message)
  process.exitCode = 1
}
