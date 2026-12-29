// Usage: node scripts/feature-constitution.ts note <feature folder> <normal folder>
//        node scripts/feature-constitution.ts write <feature folder> <worktree> [--joined "<name>"]... [--product <normal folder>]
//        node scripts/feature-constitution.ts told <feature folder> <other feature ID> "<name>"
//        node scripts/feature-constitution.ts kept <feature folder> "<name>" <other feature ID> "<other name>"
//        node scripts/feature-constitution.ts forward <feature folder> <repo folder> "<name>" --level product|global [--joined "<name>"]
//        node scripts/feature-constitution.ts write-global <feature folder> <global repo folder> [--joined "<name>"]...
//        node scripts/feature-constitution.ts move-up <product repo folder> <global repo folder> <file with one name per line> [--joined "<name>"]...
// `write` puts what a feature folder holds for the product's constitution into the docs of a worktree (spec GLOS-18, KNOW-26).
// Another feature changed the same one: it prints each such `conflict:`, writes nothing and exits 1; --joined names one
// whose two changes are joined in the feature folder now. With --product it does the same, as `ask again:`, for a `kept`
// pair whose other entry the product has now; there --joined says that the PM answered.
// `note` keeps the text the product had before the feature changed it, read from the last commit of the normal folder.
// `told`: the PM knows of this entry of another open feature. `kept`: the PM keeps two entries that contradict each other.
// The last three commit on a branch of their own, with the same questions, and leave the normal folder as it is. `forward`
// brings one entry into the product or the global constitution before its feature. `write-global` writes what the feature
// holds for all products and the global constitution did not get yet. `move-up` takes entries out of the product
// constitution and puts them into the global one. A name can be `<part>/<name>` too; a complete design system is
// `Design system`. They print `branch: <repo folder> <branch>` for each branch that waits for its push or its merge, also
// after `Nothing to write.`, and `remote: none` under it when the repo has none. `move-up` names the global constitution's
// also when the product's side then asks or fails.
// A branch that waits with what somebody else brought, such as another product with the same feature number, is left alone:
// the next number is taken. `record.json` holds the name of the one `write-global` made.
// A text from before the feature that stands there again, after the feature's was there, is a `conflict:` too.
import { spawnSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { basename, join, resolve } from "node:path"
import { CONSTITUTION, DESIGN_FOLDER, entriesOf, type Files, type Part, PARTS, readCommit, readFolder, saveFiles, termsOf, withEntry } from "./constitution-files.ts"
import { type ConstitutionRecord, dueOnBranch, featureFiles, isPutBack, isWholeDesign, type Item, itemsIn, itemsOf, keyOf, knownKey, labelOf, type Level, levelKey, noteWritten, partItems, readable, readConstitutionRecord, saveConstitutionRecord, textIn, toldKey, withHeadOf, withItem, withPlacesOf } from "./constitution-items.ts"
import { missingFrom, statesOf } from "./docs-tree-state.ts"
import { baseRefOf, commitOnBranch, commonOf, hasBranch, hasRemote, isSameRepo, openBranch } from "./own-branch.ts"

const USAGE = `Usage: node scripts/feature-constitution.ts note <feature folder> <normal folder>
       node scripts/feature-constitution.ts write <feature folder> <worktree> [--joined "<name of an entry or term of the feature>"]... [--product <normal folder>]
       node scripts/feature-constitution.ts told <feature folder> <other feature ID> "<name>"
       node scripts/feature-constitution.ts kept <feature folder> "<name>" <other feature ID> "<other name>"
       node scripts/feature-constitution.ts forward <feature folder> <repo folder> "<name>" --level product|global [--joined "<name>"]
       node scripts/feature-constitution.ts write-global <feature folder F-<n>> <global repo folder> [--joined "<name>"]...
       node scripts/feature-constitution.ts move-up <product repo folder> <global repo folder> <file with one name per line> [--joined "<name>"]...`

const ALL = Object.keys(PARTS) as Part[]
/** The name of a complete design system. */
const WHOLE = PARTS["design-system"].title
const LABEL_OF_WHOLE = `design system entry ${WHOLE}`

/** The product's constitution as the last commit has it: what the PM changed by hand and did not commit is not the product's yet. */
function committed(normal: string): Files {
  const hasCommit = spawnSync("git", ["-C", normal, "rev-parse", "-q", "--verify", "HEAD"]).status === 0
  return hasCommit ? readCommit(normal, "HEAD") : new Map()
}

/** A rejected candidate and an exception are only there or not, so two features never contradict each other in one. */
const canConflict = ({ kind }: Item): boolean => kind !== "rejected" && kind !== "exception"

/** What a constitution holds of a design system that the feature's whole one replaces: it goes, as nothing is mixed. */
function replacedBy(source: Files, files: Files, level: Level): Item[] {
  if (!isWholeDesign(source)) return []
  const own = partItems(source, level, "design-system").map(({ name }) => name)
  return partItems(files, level, "design-system").filter(({ name, text }) => text !== null && !own.includes(name)).map((item) => ({ ...item, text: null }))
}

function note(feature: string, normal: string): void {
  const record = readConstitutionRecord(feature)
  const product = committed(normal)
  const source = featureFiles(feature, "product")
  // only once: what another feature adds to the product after it is a question, not a part of what is replaced
  const items = [...itemsOf(feature), ...(record.isReplacedKnown ? [] : replacedBy(source, product, "product"))]
  if (isWholeDesign(source)) record.isReplacedKnown = true
  else delete record.isReplacedKnown
  for (const item of items) if (item.level === "product" && canConflict(item)) record.known[knownKey(item)] ??= [textIn(product, item)]
  saveConstitutionRecord(feature, record)
}

// Putting items into a constitution

/** The text of a global entry the PM saw when the feature overruled it, or when it changed after that. */
const seenBelow = (item: Item, { overruled }: ConstitutionRecord): string[] => (item.level === "global" && overruled[keyOf(item)] ? [overruled[keyOf(item)]] : [])

/** Whether the branch holds a text that is neither the one from before the feature's change nor the feature's own, or an earlier one that was put back. */
function isConflict(item: Item, inBranch: string | null, record: ConstitutionRecord, states: () => Files[]): boolean {
  if (inBranch === item.text) return false
  if (isPutBack(item, inBranch, record, states)) return true
  return canConflict(item) && ![...(record.known[knownKey(item)] ?? [null]), ...seenBelow(item, record), record.forward[levelKey(item)]].includes(inBranch)
}

/** How a conflict names where the two texts stand. Without a feature nothing is known of a text before them. */
type Sides = { there: string; here: string; hasBefore: boolean }
const OF_FEATURE: Sides = { there: "on the branch", here: "in the feature folder", hasBefore: true }
const OF_PRODUCT: Sides = { there: "in the global constitution", here: "in the product", hasBefore: false }

function describeConflict(item: Item, branch: Files, source: Files, record: ConstitutionRecord, { there, here, hasBefore }: Sides): string {
  const inBranch = textIn(branch, item)
  const first = [...(record.known[knownKey(item)] ?? []), ...seenBelow(item, record)][0]
  const hasFiles = item.kind === "design" && /^(?:component|file) /.test(item.name)
  const before = first === undefined ? "(not known)" : first === null ? "(not there)" : hasFiles ? "(another version of its files)" : first
  const shown = (files: Files, text: string | null, none: string) => (text === null ? none : readable(files, { ...item, text }))
  return `conflict: ${labelOf(item)} ${item.name}\n${hasBefore ? `before:\n${before}\n` : ""}${there}:\n${shown(branch, inBranch, "(not there)")}\n${here}:\n${shown(source, item.text, "(removed)")}`
}

/** One question for a whole design system: its points can be hundreds. */
function describeReplaced(items: Item[], branch: Files, { here }: Sides): string {
  const lines = items.map((item) => `${item.text === null ? "removed" : textIn(branch, item) === null ? "added" : "changed"}: ${item.name}`)
  return [`conflict: ${LABEL_OF_WHOLE}`, `The complete one ${here} takes the place of what the global constitution holds:`, ...lines].join("\n")
}

/** Whether an earlier state had what stands in the feature's complete design system before its first section. */
const heldHead = (source: Files, states: () => Files[]): boolean => states().some((files) => isWholeDesign(files) && withHeadOf(files, source) === files)

/** The kept pairs of which this feature's entry is about to reach a constitution that has the other one now. */
function meetingPairs(items: Item[], { kept }: ConstitutionRecord, files: Files | undefined): ConstitutionRecord["kept"] {
  if (kept.length === 0 || !files) return []
  const held = [...ALL.flatMap((part) => entriesOf(files, part).map(({ name }) => name)), ...termsOf(files).map(({ term }) => term)]
  return kept.filter(({ name, other }) => held.includes(other) && items.some((item) => item.name === name && item.text !== null))
}

/**
 * `source` holds the items as they are to be written, `states` what the branch held earlier. `joined`: what the PM answered. `isWhole`: they are a whole design
 * system, which replaces what is there. `merged`: where a kept pair can meet. `movingUp`: the keys of what becomes global.
 */
type Work = { level: Level; items: Item[]; source: Files; states: () => Files[]; record: ConstitutionRecord; joined: string[]; isWhole?: boolean; merged?: Files; movingUp?: Set<string>; sides?: Sides }

type Outcome = { questions: string[] } | { questions?: undefined; after: Files; done: string[]; changed: Item[] }

/** The constitution with the items, or what has to be asked first. Without a question the record gets what was found and written. */
function putInto(before: Files, { level, items: own, source, states, record, joined, isWhole = false, merged, movingUp, sides = OF_FEATURE }: Work): Outcome {
  // the character that stands for bytes which are no UTF-8
  const damaged = own.find(({ text }) => text?.includes("\uFFFD"))
  if (damaged) throw new Error(`The ${labelOf(damaged)} "${damaged.name}" holds characters that are not UTF-8; save its file as UTF-8 first`)
  const items = [...own, ...(isWhole ? replacedBy(source, before, level) : [])]
  const conflicts = items.filter((item) => !joined.includes(item.name) && isConflict(item, textIn(before, item), record, states))
  const isOneQuestion = (item: Item) => isWhole && level === "global" && item.kind === "design"
  const replaced = joined.includes(WHOLE) ? [] : conflicts.filter(isOneQuestion)
  const isHeadChanged = isWhole && !joined.includes(WHOLE) && withHeadOf(before, source) !== before && heldHead(source, states)
  const pairs = meetingPairs(items, record, merged)
  const questions = [
    ...conflicts.filter((item) => !isOneQuestion(item)).map((item) => describeConflict(item, before, source, record, sides)),
    ...(replaced.length > 0 ? [describeReplaced(replaced, before, sides)] : []),
    ...(isHeadChanged ? [`conflict: ${LABEL_OF_WHOLE}\nThe complete one ${sides.here} was written before, and the text above the first section was changed since`] : []),
    ...pairs.filter(({ name }) => !joined.includes(name)).map(({ name, other }) => `ask again: "${name}" and "${other}" contradict each other`),
  ]
  if (questions.length > 0) return { questions }

  const done: string[] = []
  const changed: Item[] = []
  let after = before
  for (const item of items) {
    const old = textIn(after, item)
    noteWritten(record, item, old)
    if (old === item.text) continue
    // the entry moves up into the global constitution, which names no place of a product
    if (item.kind === "entry" && item.text === null && movingUp?.has(keyOf(item))) after = withPlacesOf(after, item.part!, item.name)
    after = withItem(after, item, source)
    changed.push(item)
    done.push(`${item.text === null ? "removed" : old === null ? "added" : "changed"} ${labelOf(item)}: ${item.name}`)
  }
  if (isWhole) {
    const whole = withHeadOf(after, source)
    if (whole !== after) done.push("changed design system: complete")
    after = whole
  }
  // the PM answered for these pairs, so they are not asked about a third time
  record.kept = record.kept.filter((pair) => !pairs.includes(pair))
  return { after, done, changed }
}

/** Prints the questions and returns the exit code for them. */
function ask(questions: string[]): number {
  console.log(questions.join("\n\n"))
  return 1
}

/** What the feature holds for all products too: its entry in the product goes because it becomes a global one. */
const movingUpIn = (feature: string): Set<string> => new Set(itemsOf(feature).filter((item) => item.level === "global" && item.text !== null).map(keyOf))

/** Returns the exit code. */
function write(feature: string, worktree: string, joined: string[], normal?: string): number {
  const source = featureFiles(feature, "product")
  const folder = join(worktree, CONSTITUTION)
  const before = readFolder(folder)
  const items = dueOnBranch(feature)
  const isWhole = isWholeDesign(source) && items.some((item) => item.kind === "design")
  const record = readConstitutionRecord(feature)
  const outcome = putInto(before, { level: "product", items, source, states: statesOf(worktree, "HEAD"), record, joined, isWhole, merged: normal ? committed(normal) : undefined, movingUp: movingUpIn(feature) })
  if (outcome.questions) return ask(outcome.questions)
  saveFiles(folder, before, outcome.after)
  saveConstitutionRecord(feature, record)
  console.log(outcome.done.length === 0 ? "Nothing to write." : [...outcome.done, "Written."].join("\n"))
  return 0
}

// Branches of their own

/** Commits what `decide` makes of the constitution on the branch. `lines` name the branch, when there is one that waits. */
function putOnBranch(repo: string, branch: string, message: string, decide: (before: Files, states: () => Files[]) => Outcome, isOther?: (tip: string) => boolean): { outcome: Outcome; lines: string[] } {
  let outcome: Outcome = { questions: [] }
  const made = commitOnBranch(repo, branch, message, (worktree) => {
    const folder = join(worktree, CONSTITUTION)
    const before = readFolder(folder)
    outcome = decide(before, statesOf(worktree, "HEAD"))
    if (!outcome.questions) saveFiles(folder, before, outcome.after)
  }, isOther)
  const isWaiting = made.commit !== null || hasBranch(repo, made.branch)
  return { outcome, lines: isWaiting ? [`branch: ${repo} ${made.branch}`, ...(hasRemote(repo) ? [] : ["remote: none"])] : [] }
}

const report = (done: string[], lines: string[]): void => console.log([...(done.length > 0 ? done : ["Nothing to write."]), ...lines].join("\n"))

/** The item of this name or key. */
function named(items: Item[], name: string, where: string): Item {
  const found = items.filter((item) => item.name === name || keyOf(item) === name)
  if (found.length === 0) throw new Error(`"${name}" is not in ${where}`)
  if (found.length > 1) throw new Error(`"${name}" stands there more than once; name one of them: ${found.map(keyOf).join(", ")}`)
  return found[0]
}

function checkNamesNoFeature(items: Item[]): void {
  const found = items.flatMap((item) => {
    const place = item.text?.match(/\(F-\d+\b[^)]*\)/)?.[0]
    return place ? [`${labelOf(item)} "${item.name}" holds ${place}`] : []
  })
  if (found.length > 0) throw new Error(`An entry for all products names no feature: ${found.join("; ")}`)
}

/** The files with the entries as a global constitution holds them, without the lists that name places of a product. */
function withoutLists(files: Files): Files {
  const listed = ALL.flatMap((part) => entriesOf(files, part)).filter(({ sections }) => sections.Generalises.length + sections.Exceptions.length > 0)
  return listed.reduce((files, entry) => withEntry(files, { ...entry, sections: { ...entry.sections, Generalises: [], Exceptions: [] } }), files)
}

/** What a feature holds for a level, in the form that level has. An exception is always the product's. */
function heldFor(feature: string, level: Level): { source: Files; items: Item[] } {
  const files = featureFiles(feature, level)
  return { source: level === "global" ? withoutLists(files) : files, items: dueOnBranch(feature, level).filter((item) => level === "product" || item.kind !== "exception") }
}

/** Never the name of a branch that `move-up` or `write-global` makes. */
function slugOf(name: string): string {
  const plain = name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-")
  const slug = plain.replace(/^-/, "").slice(0, 60).replace(/-$/, "") || "entry"
  return /^(?:move-up|f\d+)(?:-\d+)?$/.test(slug) ? `entry-${slug}` : slug
}

/** What a branch that waits changes in the constitution: this tells whose it is. */
function changedOn(repo: string, base: string, tip: string, level: Level): Item[] {
  const [from, to] = [commonOf(repo, base, tip), tip].map((commit) => readCommit(repo, commit))
  return [from, to].flatMap((files) => itemsIn(files, level)).filter((item) => textIn(from, item) !== textIn(to, item))
}

/** Whether the branch changes another entry than these. The places in the code of one that moves up belong to it, and to a whole design system all that it replaces. */
function holdsOther(items: Item[], repo: string, base: string, tip: string, isWhole = false): boolean {
  const isOwn = (other: Item) => (isWhole && other.kind === "design") || items.some((item) => keyOf(other) === keyOf(item) || (other.kind === "exception" && other.name === item.name))
  return !changedOn(repo, base, tip, items[0].level).every(isOwn)
}

/** Returns the exit code. */
function forward(feature: string, repo: string, name: string, level: Level, joined: string[]): number {
  const { source } = heldFor(feature, level)
  // also one that was brought forward before
  const items = itemsOf(feature).filter((item) => item.level === level && item.kind !== "exception")
  const item = named(items, name, `the feature folder's constitution/${level}`)
  if (level === "global") checkNamesNoFeature([item])
  const record = readConstitutionRecord(feature)
  const base = baseRefOf(repo)
  const merged = readCommit(repo, base)
  const { outcome, lines } = putOnBranch(repo, `constitution/${slugOf(item.name)}`, `docs: constitution entry "${item.name}"`, (before, states) =>
    putInto(before, { level, items: [item], source, states, record, joined, merged, movingUp: movingUpIn(feature) }), (tip) => holdsOther([item], repo, base, tip))
  if (outcome.questions) return ask(outcome.questions)
  record.forward[levelKey(item)] = item.text
  saveConstitutionRecord(feature, record)
  report(outcome.done, lines)
  return 0
}

/**
 * What of the feature's items for all products the global constitution did not get yet; what was changed there after it got
 * them stays. `waiting`: what the branch that is not merged yet holds, where a text the feature took back still stands.
 */
function dueInGlobal(items: Item[], source: Files, record: ConstitutionRecord, repo: string, base: string, merged: Files, waiting: Files): { items: Item[]; isWhole: boolean } {
  const isWritten = (item: Item) => (record.known[knownKey(item)] ?? []).slice(1).includes(item.text)
  const missing = missingFrom(items, record, repo, base, false)
  const still = missingFrom(missing.filter(isWritten), record, repo, base, true)
  const isTakenBack = (item: Item): boolean => {
    const text = textIn(waiting, item)
    const written = (record.known[knownKey(item)] ?? []).slice(1)
    // the feature's last text is another one than now: what stands there instead was edited by somebody, which is a question
    const isEdited = written.length > 0 && written.at(-1) !== item.text
    return text !== item.text && text !== textIn(merged, item) && (written.includes(text) || isEdited)
  }
  const due = items.filter((item) => (missing.includes(item) && (!isWritten(item) || still.includes(item))) || isTakenBack(item))

  const design = items.filter((item) => item.kind === "design")
  if (!isWholeDesign(source) || design.length === 0) return { items: due, isWhole: false }
  // all of its points can be there already, next to others that it replaces
  const replaced = replacedBy(source, merged, "global")
  const wasWritten = Object.keys(record.known).some((key) => key.startsWith("global design-system/"))
  const isReplacing = wasWritten ? missingFrom(replaced.filter(isWritten), record, repo, base, true).length > 0 : replaced.length > 0
  const isIncomplete = !isWholeDesign(merged) && !(wasWritten && heldHead(source, statesOf(repo, base)))
  const isWhole = due.some((item) => item.kind === "design") || isReplacing || isIncomplete
  return { items: isWhole ? items.filter((item) => item.kind === "design" || due.includes(item)) : due, isWhole }
}

/**
 * The feature's own branch in the global constitution that waits, or the name of a new one. Every product counts its
 * features from F-1, so the name alone says nothing: what the branch changes has to be something this feature wrote.
 */
function globalBranch(feature: string, repo: string, base: string, { known, globalBranch: saved }: ConstitutionRecord): { name: string; start: string } {
  const written = Object.keys(known).filter((key) => key.startsWith("global "))
  const isOther = (tip: string): boolean => {
    const changed = changedOn(repo, base, tip, "global")
    return written.length === 0 || (changed.length > 0 && !changed.some((item) => written.includes(knownKey(item))))
  }
  const own = saved === undefined ? undefined : openBranch(repo, saved, base, isOther)
  if (own && own.name === saved && own.start !== base) return own
  // a folder from before the name was saved finds its branch by what it holds
  return openBranch(repo, `constitution/f${basename(resolve(feature)).slice("F-".length)}`, base, saved === undefined ? isOther : () => true)
}

/** Returns the exit code. */
function writeGlobal(feature: string, repo: string, joined: string[]): number {
  const { source, items: held } = heldFor(feature, "global")
  checkNamesNoFeature(held)
  const record = readConstitutionRecord(feature)
  const base = baseRefOf(repo)
  const merged = readCommit(repo, base)
  const { name: branch, start } = globalBranch(feature, repo, base, record)
  const waiting = readCommit(repo, start)
  const { items, isWhole } = dueInGlobal(held, source, record, repo, base, merged, waiting)
  if (items.length === 0) {
    report([], [])
    return 0
  }
  const { outcome, lines } = putOnBranch(repo, branch, "docs: constitution entries for all products", (before, states) =>
    putInto(before, { level: "global", items, source, states, record, joined, isWhole, merged }))
  if (outcome.questions) return ask(outcome.questions)
  record.globalBranch = branch
  saveConstitutionRecord(feature, record)
  report(outcome.done, lines)
  return 0
}

// Moving up

/** The PM's words without the feature they came up in: `"…" (F-3)`, `"…" (F-3, F-4)`, `"…" (F-3, in a review)`. */
const withoutFeature = (origin: string): string => origin.replace(/ *\((?:F-\d+, *)*F-\d+\)/g, "").replace(/\((?:F-\d+, *)+/g, "(").trim()

/** The product's files with these entries as the global constitution is to hold them. */
function asGlobal(files: Files, items: Item[]): Files {
  const isMoving = (part: Part, name: string) => items.some((item) => item.part === part && item.name === name)
  const entries = ALL.flatMap((part) => entriesOf(files, part)).filter(({ part, name }) => isMoving(part, name))
  return entries.reduce((files, entry) => {
    const origins = entry.sections["Comes from"].map(withoutFeature).filter(Boolean)
    return withEntry(files, { ...entry, sections: { "Comes from": origins, Generalises: [], Exceptions: [] } })
  }, files)
}

/** The product's items the names stand for. `isWhole`: its complete design system is one of them. */
function itemsNamed(names: string[], product: Files): { items: Item[]; isWhole: boolean } {
  const held = ALL.flatMap((part) => partItems(product, "product", part))
  const design = held.filter((item) => item.kind === "design")
  const isComplete = isWholeDesign(product)
  const items = names.flatMap((name) => {
    if (name === WHOLE && design.length > 0) return design
    const item = named(held, name, "the product constitution")
    if (item.kind === "design" && isComplete) throw new Error(`"${name}" is part of a complete design system, which moves up as a whole, as "${WHOLE}"`)
    return [item]
  })
  return { items: [...new Set(items)], isWhole: isComplete && names.includes(WHOLE) }
}

const withoutDesign = (files: Files): Files => new Map([...files].filter(([path]) => !path.startsWith(DESIGN_FOLDER)))

/** Returns the exit code; undefined when an answer names nothing that moves. The global constitution comes first: stopped in between, an entry stands twice and is not lost. */
function moveUp(product: string, global: string, file: string, joined: string[]): number | undefined {
  const names = readFileSync(file, "utf8").replace(/^\uFEFF/, "").split("\n").map((line) => line.trim()).filter(Boolean)
  if (names.length === 0) throw new Error(`${file} holds no name`)
  const [productBase, globalBase] = [product, global].map(baseRefOf)
  if (isSameRepo(product, global)) throw new Error(`${product} and ${global} are the same repo; an entry moves up into another one`)
  const held = readCommit(product, productBase)
  const { items, isWhole } = itemsNamed(names, held)
  if (!joined.every((name) => name === WHOLE || items.some((item) => item.name === name))) return undefined
  const source = asGlobal(held, items)
  const rising = items.map((item): Item => ({ ...item, level: "global", text: textIn(source, item) }))
  checkNamesNoFeature(rising)
  // the product's branch from an earlier run still holds the entry as the base does, or not any more
  const record: ConstitutionRecord = { known: Object.fromEntries(items.map((item) => [knownKey(item), [item.text]])), forward: {}, overruled: {}, told: [], kept: [] }
  const leaving = items.map((item): Item => ({ ...item, text: null }))

  const up = putOnBranch(global, "constitution/move-up", "docs: constitution entries from a product", (before, states) =>
    putInto(before, { level: "global", items: rising, source, states, record, joined, isWhole, sides: OF_PRODUCT }), (tip) => holdsOther(rising, global, globalBase, tip, isWhole))
  if (up.outcome.questions) return ask(up.outcome.questions)
  const leaveProduct = () => putOnBranch(product, "constitution/move-up", "docs: constitution entries moved up into the global constitution", (before, states) => {
    const outcome = putInto(before, { level: "product", items: leaving, source, states, record, joined, movingUp: new Set(items.map(keyOf)) })
    return isWhole && !outcome.questions ? { ...outcome, after: withoutDesign(outcome.after) } : outcome
  }, (tip) => holdsOther(leaving, product, productBase, tip, isWhole))
  let down: ReturnType<typeof putOnBranch>
  try {
    down = leaveProduct()
  } catch (error) {
    // the global branch exists now, and nobody would know of it
    if (up.lines.length > 0) console.log(up.lines.join("\n"))
    throw error
  }
  if (down.outcome.questions) return ask([...down.outcome.questions, ...(up.lines.length > 0 ? [up.lines.join("\n")] : [])])

  const changed = [...up.outcome.changed, ...down.outcome.changed].map(keyOf)
  const moved = items.filter((item) => changed.includes(keyOf(item)))
  const done = moved.filter((item) => !isWhole || item.kind !== "design").map((item) => `moved up ${labelOf(item)}: ${item.name}`)
  report([...done, ...(isWhole && moved.some((item) => item.kind === "design") ? ["moved up design system: complete"] : [])], [...up.lines, ...down.lines])
  return 0
}

// The record

function told(feature: string, other: string, name: string): void {
  const record = readConstitutionRecord(feature)
  record.told = [...new Set([...record.told, toldKey(other, name)])]
  saveConstitutionRecord(feature, record)
}

function keep(feature: string, name: string, other: string, otherName: string): void {
  const record = readConstitutionRecord(feature)
  const isPair = (pair: ConstitutionRecord["kept"][number]) => pair.name === name && pair.feature === other && pair.other === otherName
  if (!record.kept.some(isPair)) record.kept.push({ name, feature: other, other: otherName })
  saveConstitutionRecord(feature, record)
}

// The command line

type Options = { joined: string[]; product?: string; level?: Level }

/** Undefined when they don't fit. */
function optionsOf(args: string[], allowed: string[], names?: string[]): Options | undefined {
  const options: Options = { joined: [] }
  for (let at = 0; at < args.length; at += 2) {
    const [flag, value] = args.slice(at, at + 2)
    if (!allowed.includes(flag) || !value) return undefined
    if (flag === "--joined" && (names?.includes(value) ?? true)) options.joined.push(value)
    else if (flag === "--product" && existsSync(value) && !options.product) options.product = value
    else if (flag === "--level" && (value === "product" || value === "global") && !options.level) options.level = value
    else return undefined
  }
  return options
}

const namesFor = (feature: string, level: Level): string[] => itemsOf(feature).filter((item) => item.level === level).map((item) => item.name)

/** Runs the command and returns the exit code; undefined for a wrong call. */
function run([command, feature, ...args]: string[]): number | undefined {
  if (!feature || !existsSync(feature)) return undefined
  const isId = (text?: string) => /^F-\d+$/.test(text ?? "")
  if (command === "note" && args.length === 1 && existsSync(args[0])) note(feature, args[0])
  else if (command === "told" && args.length === 2 && isId(args[0]) && args[1]) told(feature, args[0], args[1])
  else if (command === "kept" && args.length === 3 && isId(args[1]) && args[2] && itemsOf(feature).some((item) => item.name === args[0])) keep(feature, args[0], args[1], args[2])
  else if (command === "write" && args[0] && existsSync(args[0])) {
    const replaced = replacedBy(featureFiles(feature, "product"), readFolder(join(args[0], CONSTITUTION)), "product")
    const options = optionsOf(args.slice(1), ["--joined", "--product"], [...[...itemsOf(feature), ...replaced].map((item) => item.name), WHOLE])
    return options && write(feature, args[0], options.joined, options.product)
  } else if (command === "forward" && args[0] && existsSync(args[0]) && args[1]) {
    const options = optionsOf(args.slice(2), ["--joined", "--level"])
    if (!options?.level || !options.joined.every((name) => namesFor(feature, options.level!).includes(name))) return undefined
    return forward(feature, args[0], args[1], options.level, options.joined)
  } else if (command === "write-global" && args[0] && existsSync(args[0]) && isId(basename(resolve(feature)))) {
    const options = optionsOf(args.slice(1), ["--joined"], [...namesFor(feature, "global"), WHOLE])
    return options && writeGlobal(feature, args[0], options.joined)
  } else if (command === "move-up" && args[0] && existsSync(args[0]) && args[1] && existsSync(args[1])) {
    const options = optionsOf(args.slice(2), ["--joined"])
    return options && moveUp(feature, args[0], args[1], options.joined)
  } else return undefined
  return 0
}

try {
  const code = run(process.argv.slice(2))
  if (code === undefined) console.error(USAGE)
  process.exitCode = code ?? 2
} catch (error) {
  // exit 1 means a question to answer first
  console.error((error as Error).message)
  process.exitCode = 2
}
