// Usage: node scripts/move-glossary.ts copy|clear <normal folder> <worktree>
// Moves the uncommitted changes of docs/GLOSSARY.md onto the feature's branch (spec GLOS-18).
// `copy` merges them into the worktree's glossary and prints `copied` or `nothing to move`; on a conflict it prints the
// terms and changes no glossary. After the commit, `clear` takes them out of the normal folder and prints `cleared`.
// Whatever could lose an edit of the PM exits 1, says why and leaves both glossaries as they are.
import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"

const FILE = "docs/GLOSSARY.md"

/** What `copy` saw: the normal folder's glossary, the worktree's at HEAD, and whether that HEAD held the terms already. */
type Copied = { normal: string; before: string | null; held: boolean }

const git = (dir: string, ...args: string[]): Buffer => execFileSync("git", ["-C", dir, ...args])
const lines = (dir: string, ...args: string[]): string => git(dir, ...args).toString().trim()

/** The blob of the glossary in `HEAD` or, without a revision, in the index; null when there is none. */
function blob(dir: string, revision: "HEAD" | ""): string | null {
  const { status, stdout } = spawnSync("git", ["-C", dir, "rev-parse", "-q", "--verify", `${revision}:${FILE}`], { encoding: "utf8" })
  return status === 0 ? stdout.trim() : null
}

const headText = (dir: string): Buffer | null => (blob(dir, "HEAD") ? git(dir, "cat-file", "--filters", `HEAD:${FILE}`) : null)
const fileText = (dir: string): Buffer | null => (existsSync(join(dir, FILE)) ? readFileSync(join(dir, FILE)) : null)
const fileBlob = (dir: string): string => lines(dir, "hash-object", FILE)
const recordPath = (worktree: string): string => resolve(worktree, lines(worktree, "rev-parse", "--git-path", "move-glossary"))
const readCopied = (path: string): Copied | undefined => (existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : undefined)

function stop(why: string): never {
  console.log(why)
  process.exit(1)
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
function entries(text: Buffer | null): Map<string, string> {
  const found = (text?.toString() ?? "").matchAll(/^\*\*(.+?)\*\*:.*(?:\n(?!\s*$|#|\*\*).*)*/gm)
  return new Map([...found].map(([entry, term]) => [term, entry.trimEnd()]))
}

/** The terms the normal folder adds, changes or removes, to be written by hand. */
function changedTerms(base: Buffer | null, theirs: Buffer): string {
  const [old, now] = [entries(base), entries(theirs)]
  const written = [...now].filter(([term, entry]) => old.get(term) !== entry).map(([, entry]) => entry)
  const removed = [...old.keys()].filter((term) => !now.has(term)).map((term) => `removed: ${term}`)
  const all = [...written, ...removed]
  return all.length > 0 ? all.join("\n\n") : `no term differs: see \`git diff HEAD -- ${FILE}\` in the normal folder`
}

function copy(normal: string, worktree: string): void {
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
  const hash = fileBlob(normal)
  // A second run for the same terms keeps what the first one saw, so a commit in between still counts
  const earlier = readCopied(record)
  const before = blob(worktree, "HEAD")
  const held = merged !== null && merged.equals(headText(worktree) ?? Buffer.alloc(0))
  const copied: Copied = earlier?.normal === hash ? earlier : { normal: hash, before, held }
  if (merged) {
    mkdirSync(dirname(join(worktree, FILE)), { recursive: true })
    writeFileSync(join(worktree, FILE), merged)
  }
  writeFileSync(record, JSON.stringify(copied))
  if (!merged) stop(`conflict: write these terms into ${FILE} of the worktree by hand\n\n${changedTerms(base, theirs)}`)
  console.log("copied")
}

function clear(normal: string, worktree: string): void {
  const record = recordPath(worktree)
  const copied = readCopied(record)
  if (!copied) stop("not cleared: copy has not run for this worktree")
  if (!existsSync(join(normal, FILE)) || fileBlob(normal) !== copied.normal)
    stop(`not cleared: ${FILE} of the normal folder changed since copy, so all of it stays uncommitted`)
  const [head, staged] = [blob(normal, "HEAD"), blob(normal, "")]
  if (staged !== head && staged !== copied.normal) stop(`not cleared: the staged ${FILE} of the normal folder differs from the file`)
  const uncommitted = lines(worktree, "status", "--porcelain", "--untracked-files=all", "--", FILE) !== ""
  if (uncommitted || (!copied.held && blob(worktree, "HEAD") === copied.before))
    stop(`not cleared: the terms are not committed in the worktree's ${FILE}`)
  if (head) git(normal, "checkout", "-q", "HEAD", "--", FILE)
  else {
    git(normal, "rm", "-q", "--cached", "--ignore-unmatch", "--force", "--", FILE)
    rmSync(join(normal, FILE))
  }
  rmSync(record)
  console.log("cleared")
}

const [command, normal, worktree] = process.argv.slice(2)
const run = command === "copy" ? copy : command === "clear" ? clear : undefined
if (!run || !normal || !worktree) {
  console.error("usage: node scripts/move-glossary.ts copy|clear <normal folder> <worktree>")
  process.exit(2)
}
run(normal, worktree)
