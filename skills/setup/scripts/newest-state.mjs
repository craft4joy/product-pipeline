// The last merged state of a repo, and bringing the global constitution and the docs home to it at a session start.
// Plain JavaScript on purpose, like parts.mjs.
import { execFileSync, spawn } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { ranBefore } from "./parts.mjs"
import { docsHomeOf, folderOf, folderProblem, globalConstitutionOf, reposOf } from "./repos.mjs"

/** So that a session starts within 10 seconds, also when a remote never answers. */
const FETCH_LIMIT = 7000

/** Git's messages come in English, so that the ones looked for are found. */
const env = () => ({ ...process.env, LC_ALL: "C" })

function git(folder, ...args) {
  return execFileSync("git", ["-C", folder, ...args], { encoding: "utf8", stdio: "pipe", env: env() }).trim()
}

function gitIfItCan(folder, ...args) {
  try {
    return git(folder, ...args)
  } catch {
    return ""
  }
}

/** Why something failed, in one line. */
export function reasonOf(error) {
  if (error.code === "ENOENT" && error.path === "git") return "git is not installed"
  const lines = String(error.stderr || error.message).split(/\r?\n/).map((line) => line.trim())
  const line = lines.find((line) => line && !/^(hint|warning):/i.test(line)) ?? "git failed"
  return line.replace(/^(fatal|error): /, "").replace(/\.$/, "")
}

/** Git would go up to a repo around the folder, such as the workspace's own. */
function checkRepo(folder) {
  if (!existsSync(folder)) throw new Error("its folder is missing")
  let prefix
  try {
    prefix = git(folder, "rev-parse", "--show-prefix")
  } catch (error) {
    throw new Error(/not a git repository/.test(error.stderr) ? "its folder is no git repo" : reasonOf(error))
  }
  if (prefix !== "") throw new Error("its folder is no git repo")
}

/**
 * The branch that merged work is on: the remote's default branch as `origin/<branch>`, without a remote the local
 * `main`, `master` or the only branch. Reads only what is on this computer.
 */
export function baseOf(repo) {
  checkRepo(repo)
  const branches = (place) => git(repo, "for-each-ref", "--format=%(refname)", place).split("\n").filter(Boolean).map((ref) => ref.slice(place.length))
  // the branches the pipeline makes for the constitution never hold merged work
  const pick = (all) => {
    const names = all.filter((name) => !/^constitution(?:\/|-migration(?:-\d+)?$)/.test(name))
    return ["main", "master"].find((name) => names.includes(name)) ?? (names.length === 1 ? names[0] : undefined)
  }

  const place = "refs/remotes/origin/"
  const remote = branches(place).filter((name) => name !== "HEAD")
  if (remote.length > 0) {
    const named = gitIfItCan(repo, "symbolic-ref", "-q", `${place}HEAD`).slice(place.length)
    const branch = remote.includes(named) ? named : pick(remote)
    if (!branch) throw new Error("the default branch of its remote is not known; `git remote set-head origin --auto` in its folder finds it")
    return { ref: `origin/${branch}`, branch }
  }
  const local = branches("refs/heads/")
  const branch = pick(local)
  if (!branch) throw new Error(local.length === 0 ? "it has no commit yet" : "it has several branches, and none is main or master")
  return { ref: branch, branch }
}

/** Where the global constitution lies, or what is wrong with that; undefined without one. */
export function globalRepo(workspace, yaml) {
  const name = globalConstitutionOf(yaml)
  if (name === undefined || name === "none") return undefined
  const repo = reposOf(yaml).find((repo) => repo.name === name)
  if (!repo) return { problem: `its repo "${name}" does not stand under repos: in pipeline.yaml` }
  const problem = folderProblem(workspace, repo)
  return problem ? { problem } : { folder: folderOf(workspace, repo) }
}

// --- bringing up to date

/** Runs git without holding up the other repo. With a limit, git and what it started are stopped after it. */
function run(folder, args, { limit, env: more } = {}) {
  return new Promise((resolve, reject) => {
    // a group of its own, so that ssh is stopped together with git
    const detached = limit !== undefined && process.platform !== "win32"
    const child = spawn("git", ["-C", folder, ...args], { env: { ...env(), ...more }, stdio: ["ignore", "pipe", "pipe"], detached, windowsHide: true })
    let stdout = ""
    let stderr = ""
    child.stdout.setEncoding("utf8").on("data", (text) => (stdout += text))
    child.stderr.setEncoding("utf8").on("data", (text) => (stderr += text))
    const timer = limit && setTimeout(() => {
      try {
        if (detached) process.kill(-child.pid)
        else child.kill()
      } catch {
        // it has just ended
      }
      end(() => reject(new Error("its remote did not answer")))
    }, limit)
    const end = (settle) => {
      clearTimeout(timer)
      child.stdout.destroy()
      child.stderr.destroy()
      child.unref()
      settle()
    }
    const done = (code) => end(() => (code === 0 ? resolve(stdout) : reject(Object.assign(new Error("git failed"), { stderr }))))
    child.on("error", (error) => end(() => reject(error)))
    child.on("close", done)
    // an ssh that stays open for the next connection holds the output open, and `close` never comes
    child.on("exit", (code) => setTimeout(done, 200, code))
  })
}

/**
 * Nothing asks for a password at a session start: there is nobody to see it. An empty GIT_ASKPASS is what keeps git from
 * starting `core.askPass` and SSH_ASKPASS too. What a credential helper has saved is still used.
 */
function quietly(folder) {
  const program = process.env.GIT_SSH && `'${process.env.GIT_SSH.replaceAll("'", "'\\''")}'`
  const ssh = process.env.GIT_SSH_COMMAND || gitIfItCan(folder, "config", "core.sshCommand") || program || "ssh"
  return {
    GIT_TERMINAL_PROMPT: "0",
    GIT_ASKPASS: "",
    GCM_INTERACTIVE: "never",
    SSH_ASKPASS_REQUIRE: "never",
    GIT_SSH_COMMAND: `${ssh} ${/plink/i.test(ssh) ? "-batch" : "-o BatchMode=yes"}`,
  }
}

const UNCOMMITTED = "uncommitted changes in its folder"

/** What another session that brings the same folder forward at this moment can cause: a lock, or a state halfway. */
const isPassing = (error) => error.message === UNCOMMITTED || /cannot lock ref|\.lock'|would be overwritten/i.test(error.stderr)

/** Tries again for about a second while the cause can pass by itself. */
async function patiently(action) {
  for (let left = 5; ; left--) {
    try {
      return await action()
    } catch (error) {
      if (left === 0 || !isPassing(error)) throw error
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
  }
}

/**
 * Fetches, then moves the folder forward under the conditions of `git pull --ff-only`. Throws with why it could not.
 * `isClean`: any uncommitted change stops it, not only one that is in the way.
 */
async function bringForward(folder, { isClean }) {
  checkRepo(folder)
  const hasRemote = gitIfItCan(folder, "remote").split(/\r?\n/).includes("origin")
  if (hasRemote) await fetchNewest(folder)
  await patiently(() => moveForward(folder, { isClean, hasRemote }))
}

async function fetchNewest(folder) {
  const env = quietly(folder)
  const end = Date.now() + FETCH_LIMIT
  // a new name of the remote's default branch is taken over; an older git passes over this setting
  const args = ["-c", "remote.origin.followRemoteHEAD=always", "fetch", "--quiet", "origin"]
  try {
    await patiently(() => run(folder, args, { limit: Math.max(end - Date.now(), 1), env }))
  } catch (error) {
    throw /could not read (Username|Password)/.test(error.stderr) ? new Error("its remote asks for a login, and git has none saved") : error
  }
}

async function moveForward(folder, { isClean, hasRemote }) {
  const { ref, branch } = baseOf(folder)
  if (isClean && (await run(folder, ["--no-optional-locks", "status", "--porcelain"]))) throw new Error(UNCOMMITTED)
  if (!hasRemote) return
  if (git(folder, "branch", "--show-current") !== branch) throw new Error(`${branch} is not checked out in its folder`)
  try {
    await run(folder, ["merge", "--ff-only", "--no-autostash", "--quiet", ref])
  } catch (error) {
    throw /not possible to fast-forward/i.test(error.stderr) ? new Error("its folder holds commits that are not merged") : error
  }
}

async function globalProblem(workspace, yaml) {
  try {
    const repo = globalRepo(workspace, yaml)
    if (repo?.folder) await bringForward(repo.folder, { isClean: true })
    return repo?.problem
  } catch (error) {
    return reasonOf(error)
  }
}

/** Only a folder that must not be used is named: the release brings the docs home up to date again and says what stops it. */
async function docsHomeProblem(workspace, yaml) {
  try {
    const repo = docsHomeOf(yaml)
    const problem = repo && folderProblem(workspace, repo)
    if (repo && !problem) await bringForward(folderOf(workspace, repo), { isClean: false })
    return problem
  } catch {
    return undefined
  }
}

/** Brings the folders of both constitutions to the newest merged state. `failed` holds words for the PM, each with the cause. */
export async function bringUpToDate(workspace) {
  const yaml = readFileSync(join(workspace, "pipeline.yaml"), "utf8").replace(/^\uFEFF/, "")
  // another tool's pipeline.yaml, or a workspace that setup has to go through first
  if (!ranBefore(yaml)) return { failed: [] }
  const [global, docsHome] = await Promise.all([globalProblem(workspace, yaml), docsHomeProblem(workspace, yaml)])
  return { failed: [global && `the global constitution (${global})`, docsHome && `the docs home (${docsHome})`].filter(Boolean) }
}
