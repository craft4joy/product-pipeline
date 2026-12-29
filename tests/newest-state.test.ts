import assert from "node:assert/strict"
import { execFileSync, spawn, spawnSync } from "node:child_process"
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import { type AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { beforeEach, describe, test } from "node:test"
import { baseOf } from "../skills/setup/scripts/newest-state.mjs"

const ROOT = join(import.meta.dirname, "..")
const HOOK = join(ROOT, "hooks", "workspace-update.mjs")
const FILES = join(ROOT, "skills", "setup", "scripts", "workspace-files.mjs")
const HOME = mkdtempSync(join(tmpdir(), "pp-home-"))
const ENV: NodeJS.ProcessEnv = { ...process.env, HOME, USERPROFILE: HOME, GIT_CONFIG_NOSYSTEM: "1" }
const FILE = "docs/constitution/CORE_PRINCIPLES.md"

let root: string
let author: string
const git = (dir: string, ...args: string[]): string => execFileSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@example.com", ...args], { encoding: "utf8", env: ENV, stdio: "pipe" }).trim()
function put(dir: string, file: string, text: string): void {
  mkdirSync(dirname(join(dir, file)), { recursive: true })
  writeFileSync(join(dir, file), text)
}
const remote = (name: string) => join(root, `${name}.git`)
/** A merge into the remote, from somewhere else. */
function merge(name: string, text: string): void {
  const dir = join(author, name)
  put(dir, FILE, text)
  git(dir, "add", ".")
  git(dir, "commit", "-qm", text)
  git(dir, "push", "-q", "origin", "HEAD")
}
function newRemote(name: string, branch: string): void {
  git(root, "init", "-q", "--bare", "-b", branch, remote(name))
  git(root, "clone", "-q", remote(name), join(author, name))
  merge(name, "one")
}
/** A workspace with the docs home `app`, set up, and connected to the shared global constitution. */
function workspace(name: string, { connected = true } = {}): string {
  const dir = join(root, name)
  mkdirSync(join(dir, "repos"), { recursive: true })
  git(root, "clone", "-q", remote("app"), join(dir, "repos/app"))
  const shared = "  - name: shared\n    role: code-writing\n    folder: ../shared one\n"
  put(dir, "pipeline.yaml", `repos:\n  - name: app\n    role: code-writing\n    docs-home: true\n${connected ? `${shared}global-constitution: shared\n` : ""}`)
  assert.equal(spawnSync(process.execPath, [FILES, "checksums", dir, "--protections", "none"], { env: ENV }).status, 0)
  return dir
}
/** A session start; returns the line for the PM. */
function start(dir: string, env = {}): string {
  const input = JSON.stringify({ hook_event_name: "SessionStart", source: "startup", cwd: dir })
  const { status, stdout, stderr } = spawnSync(process.execPath, [HOOK], { input, encoding: "utf8", cwd: HOME, env: { ...ENV, CLAUDE_PROJECT_DIR: dir, ...env }, timeout: 30_000 })
  assert.deepEqual([status, stderr], [0, ""])
  return stdout && JSON.parse(stdout).systemMessage
}
/** The same without holding up this process, for several at once and for a server that runs in it. */
function starting(dir: string, env = {}): Promise<string> {
  const child = spawn(process.execPath, [HOOK], { cwd: HOME, env: { ...ENV, CLAUDE_PROJECT_DIR: dir, ...env } })
  child.stdin.end(JSON.stringify({ hook_event_name: "SessionStart", source: "startup", cwd: dir }))
  let [stdout, stderr] = ["", ""]
  child.stdout.on("data", (text) => (stdout += text))
  child.stderr.on("data", (text) => (stderr += text))
  return new Promise((resolve, reject) => child.on("close", (status) => {
    if (status !== 0 || stderr) reject(new Error(`${status} ${stderr}`))
    else resolve(stdout && JSON.parse(stdout).systemMessage)
  }))
}
const failed = (why: string) => `Product Pipeline: not updated: the global constitution (${why}).`
const text = (dir: string) => readFileSync(join(dir, FILE), "utf8")
const app = (dir: string) => join(dir, "repos/app")
let shared: string

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "pp newest state-"))
  author = join(root, "author")
  shared = join(root, "shared one")
  mkdirSync(author)
  newRemote("app", "main")
  newRemote("shared", "trunk")
  git(root, "clone", "-q", remote("shared"), shared)
})

describe("the newest merged state at a session start", () => {
  test("the shared global constitution and each docs home come forward, without words", () => {
    const [one, two] = [workspace("one"), workspace("work space two")]
    merge("shared", "two")
    merge("app", "two")

    assert.equal(start(one), "")
    assert.deepEqual([text(shared), text(app(one)), text(app(two))], ["two", "two", "one"])

    merge("shared", "three")
    assert.equal(start(two), "")
    assert.deepEqual([text(shared), text(app(two))], ["three", "two"])
  })

  test("workspaces that start at the same moment bring no words, and the folder ends up at the newest state", async () => {
    const all = ["one", "two", "three"].map((name) => workspace(name))
    for (let round = 0; round < 8; round++) {
      merge("shared", `round ${round}`)
      assert.deepEqual(await Promise.all(all.map((dir) => starting(dir))), ["", "", ""], `round ${round}`)
      assert.equal(text(shared), `round ${round}`)
      assert.equal(git(shared, "status", "--porcelain"), "")
    }
  })

  test("--update does the same; --check fetches nothing", () => {
    const dir = workspace("one")
    merge("shared", "two")
    const run = (option: string) => spawnSync(process.execPath, [HOOK, option, "."], { cwd: dir, env: ENV, encoding: "utf8" }).stdout
    const before = git(shared, "rev-parse", "origin/trunk")

    assert.equal(run("--check"), "")
    assert.equal(git(shared, "rev-parse", "origin/trunk"), before)
    assert.ok(!existsSync(join(shared, ".git/FETCH_HEAD")))
    assert.equal(run("--update"), "")
    assert.equal(text(shared), "two")
  })

  test("a docs home on another branch, or with changes in the way, stays and brings no words", () => {
    const dir = workspace("one")
    git(app(dir), "checkout", "-q", "-b", "mine")
    merge("app", "two")
    assert.equal(start(dir), "")
    assert.equal(text(app(dir)), "one")

    git(app(dir), "checkout", "-q", "main")
    put(app(dir), FILE, "by hand")
    assert.equal(start(dir), "")
    assert.equal(text(app(dir)), "by hand")
  })

  test("a workspace setup never ran in is left alone", () => {
    const dir = workspace("one")
    put(dir, "pipeline.yaml", readFileSync(join(dir, "pipeline.yaml"), "utf8").replace(/^(protections|setup):\n(  .*\n)*/gm, ""))
    merge("shared", "two")

    assert.match(start(dir), /run \/setup once/)
    assert.equal(text(shared), "one")
  })
})

describe("a global constitution that can't be brought up to date", () => {
  test("uncommitted changes: its folder is not touched", () => {
    const dir = workspace("one")
    merge("shared", "two")
    put(shared, FILE, "by hand")

    assert.equal(start(dir), failed("uncommitted changes in its folder"))
    assert.equal(text(shared), "by hand")
    assert.equal(git(shared, "log", "--format=%s"), "one")
  })

  test("another branch checked out, or commits that are not merged", () => {
    const dir = workspace("one")
    git(shared, "checkout", "-q", "-b", "mine")
    assert.equal(start(dir), failed("trunk is not checked out in its folder"))

    git(shared, "checkout", "-q", "trunk")
    git(shared, "commit", "-q", "--allow-empty", "-m", "own")
    merge("shared", "two")
    assert.equal(start(dir), failed("its folder holds commits that are not merged"))
    assert.equal(text(shared), "one")
  })

  test("its folder is missing, is no repo, or is refused", () => {
    const dir = workspace("one")
    renameSync(shared, join(root, "renamed"))
    assert.equal(start(dir), failed("its folder is missing"))
    mkdirSync(shared)
    assert.equal(start(dir), failed("its folder is no git repo"))

    const yaml = readFileSync(join(dir, "pipeline.yaml"), "utf8")
    put(dir, "pipeline.yaml", yaml.replace("../shared one", ".."))
    assert.match(start(dir), /^Product Pipeline: not updated: the global constitution \(the folder of the repo "shared" .* holds the workspace/)
    put(dir, "pipeline.yaml", yaml.replace("    docs-home: true\n", "    docs-home: true\n    folder: ..\n"))
    assert.match(start(dir), /the docs home \(the folder of the repo "app" .* holds the workspace/)
  })

  test("a remote that is gone is named for it, and not for the docs home", () => {
    const dir = workspace("one")
    rmSync(remote("app"), { recursive: true })
    assert.equal(start(dir), "")
    rmSync(remote("shared"), { recursive: true })
    assert.match(start(dir), /^Product Pipeline: not updated: the global constitution \([^\n]+\)\.$/)
  })

  test("a remote that never answers holds the session up for less than 10 seconds", { skip: process.platform === "win32" }, () => {
    const dir = workspace("one")
    const [sleeper, calls] = [join(root, "sleeper"), join(root, "calls")]
    writeFileSync(sleeper, `#!/bin/sh\necho "$@" >> "${calls}"\nsleep 30\n`)
    chmodSync(sleeper, 0o755)
    for (const repo of [shared, app(dir)]) git(repo, "remote", "set-url", "origin", "ssh://git@example.invalid/x.git")

    const begin = Date.now()
    const line = start(dir, { GIT_SSH_COMMAND: `"${sleeper}"` })

    assert.ok(Date.now() - begin < 10_000, `${Date.now() - begin} ms`)
    assert.equal(line, failed("its remote did not answer"))
    const lines = readFileSync(calls, "utf8").trim().split("\n")
    assert.equal(lines.length, 2)
    for (const call of lines) assert.match(call, /BatchMode=yes/)
  })
})

describe("nothing asks for a password", { skip: process.platform === "win32" }, () => {
  /** A program that notes that it was started. */
  function noting(name: string): { program: string; calls: () => string } {
    const [program, calls] = [join(root, name), join(root, `${name} calls`)]
    writeFileSync(program, `#!/bin/sh\necho "$@" >> "${calls}"\necho secret\n`)
    chmodSync(program, 0o755)
    return { program, calls: () => (existsSync(calls) ? readFileSync(calls, "utf8") : "") }
  }

  test("a remote that wants a login: no askpass program is started, and the line says it", async () => {
    const dir = workspace("one")
    const server = createServer((_, response) => response.writeHead(401, { "WWW-Authenticate": 'Basic realm="x"' }).end())
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
    try {
      git(shared, "remote", "set-url", "origin", `http://127.0.0.1:${(server.address() as AddressInfo).port}/x.git`)
      const { program, calls } = noting("askpass")
      const line = failed("its remote asks for a login, and git has none saved")
      const env = { GIT_ASKPASS: undefined, SSH_ASKPASS: undefined, no_proxy: "127.0.0.1" }

      assert.equal(await starting(dir, { ...env, GIT_ASKPASS: program }), line)
      assert.equal(await starting(dir, { ...env, SSH_ASKPASS: program }), line)
      git(shared, "config", "core.askPass", program)
      assert.equal(await starting(dir, env), line)
      assert.equal(calls(), "")
    } finally {
      server.close()
    }
  })

  test("ssh is told not to ask, whichever way it is chosen", () => {
    const dir = workspace("one")
    git(shared, "remote", "set-url", "origin", "ssh://git@example.invalid/x.git")
    const env = { GIT_SSH_COMMAND: undefined, GIT_SSH: undefined }
    const [own, configured, plink] = [noting("own ssh"), noting("configured"), noting("plink")]

    start(dir, { ...env, GIT_SSH: own.program })
    assert.match(own.calls(), /BatchMode=yes/)
    start(dir, { ...env, GIT_SSH_COMMAND: `"${plink.program}"` })
    assert.match(plink.calls(), /^-batch /)
    git(shared, "config", "core.sshCommand", `"${configured.program}"`)
    start(dir, env)
    assert.match(configured.calls(), /BatchMode=yes/)
  })
})

describe("without a global constitution, or without a remote", () => {
  test("none is fetched and none is named", () => {
    const dir = workspace("one", { connected: false })
    merge("shared", "two")
    merge("app", "two")
    assert.equal(start(dir), "")
    assert.deepEqual([text(app(dir)), text(shared)], ["two", "one"])
    assert.ok(!existsSync(join(shared, ".git/FETCH_HEAD")))

    put(dir, "pipeline.yaml", `${readFileSync(join(dir, "pipeline.yaml"), "utf8")}global-constitution: none\n`)
    assert.equal(start(dir), "")
  })

  test("a global constitution without a remote brings no words, unless it holds uncommitted changes", () => {
    const dir = workspace("one")
    git(shared, "remote", "remove", "origin")
    assert.equal(start(dir), "")
    put(shared, FILE, "by hand")
    assert.equal(start(dir), failed("uncommitted changes in its folder"))
  })
})

describe("the base branch of a repo", () => {
  test("the remote's default branch, else main, master or the only one", () => {
    assert.deepEqual(baseOf(shared), { ref: "origin/trunk", branch: "trunk" })
    git(shared, "remote", "remove", "origin")
    assert.deepEqual(baseOf(shared), { ref: "trunk", branch: "trunk" })
    git(shared, "branch", "constitution/f1")
    git(shared, "branch", "constitution-migration")
    git(shared, "branch", "constitution-migration-2")
    assert.deepEqual(baseOf(shared), { ref: "trunk", branch: "trunk" })
    git(shared, "branch", "other")
    assert.throws(() => baseOf(shared), /none is main or master/)
    git(shared, "branch", "master")
    assert.deepEqual(baseOf(shared), { ref: "master", branch: "master" })
    git(shared, "branch", "main")
    assert.deepEqual(baseOf(shared), { ref: "main", branch: "main" })
  })

  test("a repo without a commit says so", () => {
    git(root, "init", "-q", join(root, "empty"))
    assert.throws(() => baseOf(join(root, "empty")), /it has no commit yet/)
  })
})
