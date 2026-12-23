// Usage: node scripts/move-glossary.ts copy|clear <normal folder> <worktree>
// Moves the uncommitted changes of docs/GLOSSARY.md onto the feature's branch (spec GLOS-18).
// `copy` merges them into the worktree's glossary and prints `copied` or `nothing to move`; on a conflict it prints the
// terms and the diff and changes no glossary. After the commit, `clear` takes them out of the normal folder and prints
// `cleared` and the path of the backup it keeps in the normal folder's git folder.
// Whatever could lose an edit of the PM exits 1, says why and leaves both glossaries as they are.
import { execFileSync, spawnSync } from "node:child_process"
import { constants, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"

const FILE = "docs/GLOSSARY.md"
const changed = `not cleared: ${FILE} of the normal folder changed since copy, so all of it stays uncommitted`

/**
 * What `copy` saw: the hash of the normal folder's glossary, the text of its HEAD it was changed from, the worktree's text
 * at HEAD, and whether the merge was clean.
 */
type Copied = { normal: string; base: string | null; before: string | null; clean: boolean }

const git = (dir: string, ...args: string[]): Buffer => execFileSync("git", ["-C", dir, ...args])
const lines = (dir: string, ...args: string[]): string => git(dir, ...args).toString().trim()

/** The blob of the glossary in `HEAD` or, without a revision, in the index; null when there is none. */
function blob(dir: string, revision: "HEAD" | ""): string | null {
  const { status, stdout } = spawnSync("git", ["-C", dir, "rev-parse", "-q", "--verify", `${revision}:${FILE}`], { encoding: "utf8" })
  return status === 0 ? stdout.trim() : null
}

const headText = (dir: string): Buffer | null => (blob(dir, "HEAD") ? git(dir, "cat-file", "--filters", `HEAD:${FILE}`) : null)
const fileText = (dir: string): Buffer | null => (existsSync(join(dir, FILE)) ? readFileSync(join(dir, FILE)) : null)
/** The blob git would store for the bytes as the glossary. Never reads the file again: it may have changed. */
const hashOf = (dir: string, text: Buffer): string =>
  execFileSync("git", ["-C", dir, "hash-object", "--stdin", `--path=${FILE}`], { input: text }).toString().trim()
const recordPath = (worktree: string): string => resolve(worktree, lines(worktree, "rev-parse", "--git-path", "move-glossary"))
const readCopied = (path: string): Copied | undefined => (existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : undefined)

function stop(why: string): never {
  console.log(why)
  process.exit(1)
}

/** Stops when a `clear` that was killed left the glossary it had moved aside: the folder then lacks it, or has a newer one. */
function stopAtLeftover(normal: string, action: "copied" | "cleared"): void {
  const docs = join(normal, dirname(FILE))
  for (const name of existsSync(docs) ? readdirSync(docs) : []) {
    const path = join(docs, name, "GLOSSARY.md")
    if (name.startsWith(".move-glossary-") && existsSync(path))
      stop(`not ${action}: ${path} holds the PM's glossary, left over from an interrupted clear`)
  }
}

/** The three-way merge of the two changes against `base`, or null on a conflict. */
function merge(ours: Buffer | null, base: Buffer | null, theirs: Buffer): Buffer | null {
  const dir = mkdtempSync(join(tmpdir(), "pp-glossary-"))
  try {
    const paths = [ours, base, theirs].map((text, index) => {
      const path = join(dir, String(index))
      writeFileSync(path, text ?? "")
      return path
    })
    const { status, stdout, stderr } = spawnSync("git", ["merge-file", "-p", ...paths])
    // The status is the number of conflicts; an error is negative, which arrives as 128 or more
    if (status === null || status > 127) throw new Error(stderr.toString())
    return status === 0 ? stdout : null
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

/** The glossary's entries by term: from the bold term to the next empty line or heading. */
function entries(text: Buffer | string | null): Map<string, string> {
  const found = (text?.toString() ?? "").replaceAll("\r\n", "\n").matchAll(/^\*\*(.+?)\*\*:.*(?:\n(?!\s*$|#|\*\*).*)*/gm)
  return new Map([...found].map(([entry, term]) => [term, entry.trimEnd()]))
}

/** The terms the normal folder adds, changes or removes, to be written by hand. */
function changedTerms(base: Buffer | null, theirs: Buffer): string {
  const [old, now] = [entries(base), entries(theirs)]
  const written = [...now].filter(([term, entry]) => old.get(term) !== entry).map(([, entry]) => entry)
  const removed = [...old.keys()].filter((term) => !now.has(term)).map((term) => `removed: ${term}`)
  return [...written, ...removed].join("\n\n")
}

/** The whole change of the normal folder's glossary: not all of it is part of a term. */
function diff(base: Buffer | null, theirs: Buffer): string {
  const dir = mkdtempSync(join(tmpdir(), "pp-glossary-"))
  try {
    writeFileSync(join(dir, "HEAD"), base ?? "")
    writeFileSync(join(dir, "normal-folder"), theirs)
    return spawnSync("git", ["diff", "--no-index", "--no-color", "--no-ext-diff", "HEAD", "normal-folder"], { cwd: dir }).stdout.toString()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

/**
 * The terms of a conflict that the worktree's HEAD does not hold: an added one is missing, a removed one still there, or a
 * changed one is missing or still reads as before the copy. The wording written by hand may differ.
 */
function missingTerms(copied: Copied, theirs: Buffer, committed: Buffer | null): string[] {
  const [base, mine, before, now] = [entries(copied.base), entries(theirs), entries(copied.before), entries(committed)]
  const written = [...mine].filter(([term, entry]) => {
    if (base.get(term) === entry) return false
    if (!now.has(term)) return true
    return now.get(term) === before.get(term) && now.get(term) !== entry
  })
  const removed = [...base.keys()].filter((term) => !mine.has(term) && now.has(term))
  return [...written.map(([term]) => term), ...removed]
}

function copy(normal: string, worktree: string): void {
  stopAtLeftover(normal, "copied")
  const record = recordPath(worktree)
  const base = headText(normal)
  const theirs = fileText(normal)
  if (theirs === null && base !== null) stop(`not copied: ${FILE} is deleted in the normal folder`)
  if (theirs === null || base?.equals(theirs)) {
    rmSync(record, { force: true })
    console.log("nothing to move")
    return
  }
  const merged = merge(fileText(worktree), base, theirs)
  const hash = hashOf(normal, theirs)
  const seen: Copied = {
    normal: hash,
    base: base?.toString() ?? null,
    before: headText(worktree)?.toString() ?? null,
    clean: merged !== null,
  }
  // A second run for the same change keeps what the first one saw, so a commit in between still counts
  const earlier = readCopied(record)
  const same = earlier?.normal === seen.normal && earlier.base === seen.base && earlier.clean === seen.clean
  if (merged) {
    mkdirSync(dirname(join(worktree, FILE)), { recursive: true })
    writeFileSync(join(worktree, FILE), merged)
  }
  writeFileSync(record, JSON.stringify(same ? earlier : seen))
  if (!merged)
    stop(`conflict: write these terms into ${FILE} of the worktree by hand\n\n${changedTerms(base, theirs)}\n\n${diff(base, theirs)}`)
  console.log("copied")
}

/** Why the worktree's HEAD does not hold the copied change, or undefined when it does. */
function uncommitted(copied: Copied, theirs: Buffer, worktree: string): string | undefined {
  const why = `the terms are not committed in the worktree's ${FILE}`
  if (lines(worktree, "status", "--porcelain", "--untracked-files=all", "--", FILE) !== "") return why
  const committed = headText(worktree)
  if (copied.clean) {
    const base = copied.base === null ? null : Buffer.from(copied.base)
    return merge(committed, base, theirs)?.equals(committed ?? Buffer.alloc(0)) ? undefined : why
  }
  const missing = missingTerms(copied, theirs, committed)
  if (missing.length > 0) return `${why}: ${missing.join(", ")}`
  // A change outside the terms cannot be checked, but without any commit it is certainly not there
  return (committed?.toString() ?? null) === copied.before ? why : undefined
}

/** Keeps a copy of the file in the normal folder's git folder, never over an older one, and returns its path. */
function backUp(normal: string, file: string): string {
  for (let number = 1; ; number++) {
    const name = number === 1 ? "move-glossary-backup.md" : `move-glossary-backup-${number}.md`
    const path = resolve(normal, lines(normal, "rev-parse", "--git-path", name))
    try {
      copyFileSync(file, path, constants.COPYFILE_EXCL)
      return path
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error
    }
  }
}

/**
 * Puts the normal folder's glossary back to `text`, or removes it for null, and returns the backup of what it held. The
 * file is moved aside before it is compared, so a save of the PM at any time either shows in the moved file or makes a new
 * file, which is never overwritten.
 */
function takeOut(normal: string, hash: string, text: Buffer | null): string {
  const file = join(normal, FILE)
  const folder = mkdtempSync(join(dirname(file), ".move-glossary-"))
  const aside = join(folder, "GLOSSARY.md")
  renameSync(file, aside)
  if (hashOf(normal, readFileSync(aside)) !== hash) {
    if (existsSync(file)) stop(`not cleared: ${FILE} was saved again while clear ran; the version before is in ${aside}`)
    copyFileSync(aside, file, constants.COPYFILE_EXCL)
    rmSync(folder, { recursive: true })
    stop(changed)
  }
  const backup = backUp(normal, aside)
  rmSync(folder, { recursive: true })
  let saved = existsSync(file)
  if (!saved && text) {
    try {
      writeFileSync(file, text, { flag: "wx" })
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error
      saved = true
    }
  }
  if (saved) stop(`not cleared: ${FILE} was saved again while clear ran and stays as saved; the version before is in ${backup}`)
  return backup
}

function clear(normal: string, worktree: string): void {
  stopAtLeftover(normal, "cleared")
  const record = recordPath(worktree)
  const copied = readCopied(record)
  if (!copied) stop("not cleared: copy has not run for this worktree")
  const theirs = fileText(normal)
  if (theirs === null || hashOf(normal, theirs) !== copied.normal) stop(changed)
  const [head, staged] = [blob(normal, "HEAD"), blob(normal, "")]
  if (staged !== head && staged !== copied.normal) stop(`not cleared: the staged ${FILE} of the normal folder differs from the file`)
  const why = uncommitted(copied, theirs, worktree)
  if (why) stop(`not cleared: ${why}`)
  const backup = takeOut(normal, copied.normal, headText(normal))
  rmSync(record)
  // Reported first: the file is taken out by now, whatever happens to the index
  console.log(`cleared\nbackup: ${backup}`)
  if (staged === head) return
  try {
    if (head) git(normal, "reset", "-q", "HEAD", "--", FILE)
    else git(normal, "rm", "-q", "--cached", "--ignore-unmatch", "--force", "--", FILE)
  } catch (error) {
    stop(`but the staged ${FILE} of the normal folder could not be taken out of the index: ${(error as Error).message}`)
  }
}

const [command, normal, worktree] = process.argv.slice(2)
const run = command === "copy" ? copy : command === "clear" ? clear : undefined
if (!run || !normal || !worktree) {
  console.error("usage: node scripts/move-glossary.ts copy|clear <normal folder> <worktree>")
  process.exit(2)
}
run(normal, worktree)
