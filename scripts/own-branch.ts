// Commits a change to the docs of a repo on a branch of its own. The repo's normal folder, what is checked out there, its
// index and its uncommitted changes stay as they are: the work is done in a worktree in the temp folder.
import { execFileSync } from "node:child_process"
import { existsSync, mkdtempSync, realpathSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { isAbsolute, join, resolve } from "node:path"
import { baseOf, reasonOf } from "../skills/setup/scripts/newest-state.mjs"
import { type Files, readFolder } from "./constitution-files.ts"

export function git(folder: string, args: string[], options: { input?: string; env?: NodeJS.ProcessEnv } = {}): string {
  try {
    return execFileSync("git", ["-C", folder, ...args], { encoding: "utf8", stdio: "pipe", maxBuffer: 1024 * 1024 * 1024, ...options }).trim()
  } catch (error) {
    // every line: a hook says in its own words why it refuses
    const words = String((error as { stderr?: string }).stderr ?? "").trim()
    throw new Error(`${folder}: git ${args.find((arg) => /^[a-z][a-z-]*$/.test(arg))} failed: ${words || (error as Error).message}`)
  }
}

function gitIfItCan(folder: string, ...args: string[]): string | undefined {
  try {
    return git(folder, args)
  } catch {
    return undefined
  }
}

/** The ref of the last merged state. An error names the repo. */
export function baseRefOf(repo: string): string {
  try {
    return baseOf(repo).ref
  } catch (error) {
    throw new Error(`${repo}: ${reasonOf(error)}`)
  }
}

export const hasRemote = (repo: string): boolean => git(repo, ["remote"]).split(/\r?\n/).includes("origin")
export const hasBranch = (repo: string, branch: string): boolean => commitOf(repo, `refs/heads/${branch}`) !== undefined

export const commitOf = (repo: string, ref: string): string | undefined => gitIfItCan(repo, "rev-parse", "-q", "--verify", `${ref}^{commit}`)

/** Whether the base holds everything of the branch, also when it was merged as one new commit. */
export function isMerged(repo: string, base: string, tip: string): boolean {
  if (gitIfItCan(repo, "merge-base", "--is-ancestor", tip, base) !== undefined) return true
  const picked = gitIfItCan(repo, "cherry", base, tip)
  if (picked && picked.split("\n").every((line) => line.startsWith("-"))) return true
  return gitIfItCan(repo, "merge-tree", "--write-tree", base, tip) === git(repo, ["rev-parse", `${base}^{tree}`])
}

/** The commit the two have in common. */
export const commonOf = (repo: string, base: string, tip: string): string => gitIfItCan(repo, "merge-base", base, tip) ?? base

/** Also through a link, or as a worktree of the other. */
export function isSameRepo(one: string, other: string): boolean {
  const home = (repo: string) => realpathSync(git(repo, ["rev-parse", "--path-format=absolute", "--git-common-dir"]))
  return home(one) === home(other)
}

/** The first of `<branch>`, `<branch>-2`, … that is not merged yet and not `isOther`. `local` is its tip here, `start` where the work goes on. */
export function openBranch(repo: string, branch: string, base: string, isOther: (tip: string) => boolean): { name: string; local?: string; start: string } {
  for (let count = 1; ; count++) {
    const name = count === 1 ? branch : `${branch}-${count}`
    const local = commitOf(repo, `refs/heads/${name}`)
    const remote = commitOf(repo, `refs/remotes/origin/${name}`)
    const isBehind = local && remote && gitIfItCan(repo, "merge-base", "--is-ancestor", local, remote) !== undefined
    const tip = isBehind ? remote : (local ?? remote)
    if (!tip || !(isMerged(repo, base, tip) || isOther(tip))) return { name, local, start: tip ?? base }
  }
}

/** The folder in which the branch is checked out. */
export function folderOn(repo: string, branch: string): string | undefined {
  const blocks = git(repo, ["worktree", "list", "--porcelain"]).split(/\n\n/).map((block) => block.split("\n"))
  return blocks.filter((lines) => lines.includes(`branch refs/heads/${branch}`)).map(([first]) => first.replace(/^worktree /, "")).find((folder) => existsSync(folder))
}

/** Moving a branch that is checked out would change what git says about the files there. */
export function checkNotCheckedOut(repo: string, branch: string): void {
  const folder = folderOn(repo, branch)
  if (folder) throw new Error(`${repo}: ${branch} is checked out in ${folder}; switch to another branch there first`)
}

/** The paths below docs/ whose content differs. */
function changedPaths(before: Files, after: Files): string[] {
  const isSame = (path: string) => before.has(path) && after.has(path) && before.get(path)!.equals(after.get(path)!)
  return [...new Set([...before.keys(), ...after.keys()])].filter((path) => !isSame(path)).map((path) => `docs/${path}`)
}

/** A relative hooks folder can be one that git does not track, so a new worktree lacks it: the normal folder's is used. */
function hooksOf(repo: string): string[] {
  const path = gitIfItCan(repo, "config", "--type=path", "core.hooksPath")
  if (!path || isAbsolute(path) || !existsSync(join(repo, path))) return []
  return ["-c", `core.hooksPath=${resolve(repo, path)}`]
}

/** Runs `work` in a worktree of its own on the commit, detached, so that no branch changes. `hooks` go before `commit`. */
export function inOwnWorktree<T>(repo: string, start: string, work: (worktree: string, hooks: string[]) => T): T {
  const hooks = hooksOf(repo)
  const temp = realpathSync(mkdtempSync(join(tmpdir(), "pp-branch-")))
  const worktree = join(temp, "worktree")
  // Ctrl-C stops the git command that runs, and with it this function; without a listener it would end before it cleans up
  const signals = ["SIGINT", "SIGTERM", "SIGHUP"] as const
  const goOn = () => {}
  for (const signal of signals) process.on(signal, goOn)
  try {
    git(repo, ["worktree", "add", "--quiet", "--detach", worktree, start])
    return work(worktree, hooks)
  } finally {
    rmSync(temp, { recursive: true, force: true })
    // its folder is gone, so git only forgets it; it is not there when git could not make it
    gitIfItCan(repo, "worktree", "remove", worktree)
    for (const signal of signals) process.off(signal, goOn)
  }
}

/**
 * Runs `change` in a worktree on the branch's state, or the last merged one for a new branch, and commits what it changed
 * below docs/. `commit` is null when that is nothing; then no branch is made either. A branch that is merged gets a number,
 * and so does one of which `isOther` says that something else lies on it.
 */
export function commitOnBranch(repo: string, branch: string, message: string, change: (worktree: string) => void, isOther: (tip: string) => boolean = () => false): { branch: string; commit: string | null } {
  const { name, local, start } = openBranch(repo, branch, baseRefOf(repo), isOther)
  return inOwnWorktree(repo, start, (worktree, hooks) => {
    const docs = join(worktree, "docs")
    const before = readFolder(docs)
    change(worktree)
    const paths = changedPaths(before, readFolder(docs))
    if (paths.length === 0) return { branch: name, commit: null }

    // --force only adds what .gitignore names: the entry must not get lost without a word
    git(worktree, ["add", "--all", "--force", "--pathspec-from-file=-", "--pathspec-file-nul"], { input: paths.join("\0"), env: { ...process.env, GIT_LITERAL_PATHSPECS: "1" } })
    if (git(worktree, ["diff", "--cached", "--name-only"]) === "") return { branch: name, commit: null }
    checkNotCheckedOut(repo, name)
    git(worktree, [...hooks, "commit", "--quiet", "-m", message])
    const commit = git(worktree, ["rev-parse", "HEAD"])
    // the last value makes git refuse when the branch moved, or came into being, since
    git(repo, ["update-ref", "-m", `commit: ${message}`, `refs/heads/${name}`, commit, local ?? ""])
    return { branch: name, commit }
  })
}
