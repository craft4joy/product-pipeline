// The test run of a repo in GitHub: the PM's choices, its result and the lock on the base branch.
//
// Usage: node test-run.ts result <workspace> <repo> <branch | number | base> [--at <commit>] [--wait]   the state of the newest run first, then what belongs to it
//        node test-run.ts look <workspace> <repo>                                        what setup needs to know for its offer
//        node test-run.ts lock on|off <workspace> <repo> [number]                        on: once the newest run of the base branch, or of that merge request, has passed
//        node test-run.ts choose <workspace> <repo> [run=taken|declined|own] [checks=<JSON list>] [lock=taken|declined|private]
//
// `base` is the default branch in GitHub, a number a merge request. `--at` names the commit just pushed: the result of another one does not count. `--wait` ends when the run does, its performance tests included, after 15 minutes at the latest.
import { readFileSync, realpathSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"
import { savedTestRuns, withTestRun } from "../skills/setup/scripts/parts.mjs"
import { gitHubOf, offeredRepos } from "../skills/setup/scripts/repos.mjs"
import { gh, ghIfThere, ghText, Unreadable } from "./github.ts"

export type Result = { state: "passed" | "failed" | "running" | "not started" | "conflict" | "none" | "unreadable"; lines: string[] }
type Choice = { run?: "taken" | "declined" | "own"; checks?: string[]; lock?: "taken" | "declined" | "private" }
type Repo = { workspace: string; path: string; slug: string; link: string; choice: Choice }
type Check = { name: string; status: string; conclusion: string | null; html_url: string; check_suite?: { id: number }; started_at: string | null }
type Pull = { number: number; url: string; mergeable: string; headRefOid: string; baseRefName: string; updatedAt: string }

const MINUTE = 60_000
/** GitHub needs a moment after a push before it shows the run. */
const START = 3 * MINUTE
const FILE = ".github/workflows/product-pipeline-tests.yml"
const CHECK = "product-pipeline-tests"
/** The jobs of our workflow file next to it, one per bucket. */
const BUCKETS = ["unit tests", "functional tests", "performance tests"]
const PERFORMANCE = "performance tests"
const LOCK = "product-pipeline lock"

class WrongCall extends Error {}

function repoOf(workspace: string, name: string): Repo {
  const yaml = readFileSync(join(workspace, "pipeline.yaml"), "utf8")
  const repo = offeredRepos(yaml).find((one) => one.name === name)
  if (!repo) throw new WrongCall(`${name} is no code-writing repo on GitHub in pipeline.yaml.`)
  const { owner, name: slug } = gitHubOf(repo.url)!
  return { workspace, path: `repos/${owner}/${slug}`, slug: `${owner}/${slug}`, link: `https://github.com/${owner}/${slug}`, choice: savedTestRuns(yaml)[name] ?? {} }
}

// --- what GitHub knows

/** The checks of a commit: of a repeated one the last. Two triggers, such as a push and its merge request, run the same name side by side, and both count. */
function checksOf(repo: Repo, sha: string): Check[] {
  const all: Check[] = gh(["api", `${repo.path}/commits/${sha}/check-runs?per_page=100`]).check_runs
  const newest = new Map<string, Check>()
  for (const check of all) {
    const key = `${check.check_suite?.id} ${check.name}`
    if (!newest.has(key) || (check.started_at ?? "") > (newest.get(key)!.started_at ?? "")) newest.set(key, check)
  }
  return [...newest.values()]
}

const checksThatCount = ({ choice }: Repo) => (choice.run === "own" ? choice.checks! : [CHECK])
const hasLock = (repo: Repo) => lockOf(repo) !== undefined
const lockOf = (repo: Repo): { id: number } | undefined => gh(["api", `${repo.path}/rulesets?per_page=100`]).find((set: { name: string }) => set.name === LOCK)

/** The text of our workflow file at a commit or branch. */
function workflowAt(repo: Repo, ref: string): string | undefined {
  const file = ghIfThere(["api", `${repo.path}/contents/${FILE}?ref=${ref}`])
  return file && Buffer.from(file.content, "base64").toString("utf8")
}

function stateOf(checks: Check[], names: string[]): "passed" | "failed" | "running" | "missing" {
  const counting = checks.filter((check) => names.includes(check.name))
  if (counting.some(hasFailed)) return "failed"
  if (counting.some((check) => check.status !== "completed")) return "running"
  return names.every((name) => counting.some((check) => check.name === name)) ? "passed" : "missing"
}

/** The checks of the buckets that belong to our run; none for a file with a single job, whose names mean something else. */
function bucketsOf(checks: Check[], file = ""): Check[] {
  const names = BUCKETS.filter((name) => file.split(/\r?\n/).includes(`    name: ${name}`))
  const suites = new Set(checks.filter(({ name }) => name === CHECK).map((check) => check.check_suite?.id))
  return checks.filter((check) => names.includes(check.name) && (suites.size === 0 || suites.has(check.check_suite?.id)))
}

const hasFailed = (check: Check) => check.status === "completed" && check.conclusion !== "success"

/** What the performance tests say. They never decide the state. */
function performanceLines(repo: Repo, buckets: Check[]): string[] {
  const checks = buckets.filter(({ name }) => name === PERFORMANCE)
  if (checks.some(({ status }) => status !== "completed")) return ["performance: running"]
  return [...new Set(checks.filter(hasFailed).flatMap((check) => slowIn(repo, check)))]
}

function slowIn(repo: Repo, check: Check): string[] {
  let text: string
  try {
    text = ghText(["api", `${repo.path}/actions/jobs/${check.html_url.split("/").at(-1)}/logs`])
  } catch (error) {
    if (!(error instanceof Unreadable)) throw error
    return [`too slow: ${check.html_url}`]
  }
  const times = [...text.matchAll(/performance: (.+ — ([\d.]+) of ([\d.]+) seconds)/g)]
  const slow = times.filter(([, , time, limit]) => Number(time) > Number(limit)).map(([, line]) => `too slow: ${line}`)
  const failed = [...text.matchAll(/\bfail(?:ed)? (\d+)\b|\b(\d+) failed\b/g)].map(([, after, before]) => Number(after ?? before))
  if (slow.length > 0 && failed.length === 0) return [...slow, `perhaps more: ${check.html_url}`]
  // More tests failed than were too slow: another one broke
  const hasBroken = slow.length === 0 || failed.some((count) => count > slow.length) || /\b[1-9]\d* errors?\b/.test(text)
  return hasBroken ? [...slow, `performance: ${check.conclusion} — ${check.html_url}`] : slow
}

const FIELDS = "number,url,mergeable,headRefOid,baseRefName,updatedAt"
function pullOf(repo: Repo, of: string): Pull | undefined {
  const [, number] = of.match(/^#?(\d+)$/) ?? []
  const read = (): Pull | undefined =>
    number ? gh(["pr", "view", number, "-R", repo.slug, "--json", FIELDS]) : gh(["pr", "list", "-R", repo.slug, "--head", of, "--state", "open", "--json", FIELDS])[0]
  let pull = read()
  // The first look makes GitHub work out whether there is a conflict
  for (let tries = 0; pull?.mergeable === "UNKNOWN" && tries < 4; tries++) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000)
    pull = read()
  }
  return pull
}

// --- the result

function resultOf(repo: Repo, of: string, at?: string): Result {
  const lines: string[] = []
  try {
    let sha: string
    let since: string
    let base: string
    if (of === "base") {
      base = gh(["api", repo.path]).default_branch
      const newest = gh(["api", `${repo.path}/commits/${base}`])
      sha = newest.sha
      since = newest.commit.committer.date
    } else {
      const pull = pullOf(repo, of)
      if (!pull) return { state: "none", lines: ["no merge request"] }
      sha = pull.headRefOid
      since = pull.updatedAt
      base = pull.baseRefName
      const isConflict = pull.mergeable === "CONFLICTING"
      if (hasRun(repo) || isConflict) lines.push(`merge request: ${pull.url}`)
      if (at && sha !== at && hasRun(repo)) return { state: "running", lines }
      if (isConflict) return { state: "conflict", lines }
    }
    const checks = checksOf(repo, sha)
    if (!hasRun(repo)) return { state: "none", lines: checks.map((check) => `other check: ${check.name} — ${check.conclusion ?? "running"}`) }

    const counting = checks.filter((check) => checksThatCount(repo).includes(check.name))
    const seen = stateOf(checks, checksThatCount(repo))
    const file = repo.choice.run === "own" ? undefined : workflowAt(repo, sha)
    if (seen === "missing" && repo.choice.run === "taken" && file === undefined && workflowAt(repo, base) === undefined) {
      const isHeldBack = repo.choice.lock === "taken" && hasLock(repo)
      return { state: "none", lines: ["no test run yet", ...lines, ...(isHeldBack ? ["lock: on"] : [])] }
    }
    const buckets = repo.choice.run === "own" ? [] : bucketsOf(checks, file)
    // GitHub shows the check that sums up the buckets only once they have ended
    const state = seen !== "missing" ? seen : buckets.length ? "running" : Date.now() - Date.parse(since) < START ? "running" : "not started"

    const failedBuckets = buckets.filter((check) => check.name !== PERFORMANCE && hasFailed(check))
    const shown = state !== "failed" ? counting : failedBuckets.length ? failedBuckets : counting.filter(hasFailed)
    lines.push(...shown.map((check) => `run: ${check.html_url}`))
    if (state === "failed") lines.push(...shown.map((check) => `${failedBuckets.length ? "bucket" : "check"}: ${check.name} — ${check.conclusion}`))
    if (state === "passed") lines.push(...performanceLines(repo, buckets))
    lines.push(...[...(file ?? "").matchAll(/^# (left out: .+)$/gm)].map(([, line]) => line.trimEnd()))
    if (of !== "base") {
      const behind = gh(["api", `${repo.path}/compare/${base}...${sha}`]).behind_by
      if (behind > 0) lines.push(`behind ${base}: ${behind}`)
    }
    if (repo.choice.lock === "taken") lines.push(`lock: ${hasLock(repo) ? "on" : "missing"}`)
    return { state, lines }
  } catch (error) {
    if (!(error instanceof Unreadable)) throw error
    const known = lines.findLast((line) => line.startsWith("run: ")) ?? lines.find((line) => line.startsWith("merge request: "))
    return { state: "unreadable", lines: [`why: ${error.message}`, `link: ${known?.replace(/^[a-z ]+: /, "") ?? repo.link}`] }
  }
}

const hasRun = ({ choice }: Repo) => choice.run === "taken" || choice.run === "own"

type Clock = { limit?: number; pause?: number; now?: () => number; sleep?: (ms: number) => Promise<unknown> }

/** Reads again until the run has ended, or `limit` is reached. */
export async function waitFor(read: () => Result, { limit = 15 * MINUTE, pause = 15_000, now = Date.now, sleep = (ms) => new Promise((done) => setTimeout(done, ms)) }: Clock = {}): Promise<Result> {
  const start = now()
  for (;;) {
    const result = read()
    const waits = result.state === "running" || result.lines.includes("performance: running") || (result.state === "not started" && now() - start < START)
    if (!waits || now() - start + pause > limit) return result
    await sleep(pause)
  }
}

// --- setup

function look(repo: Repo): string[] {
  const { visibility, default_branch: base, permissions } = gh(["api", repo.path])
  const { sha } = gh(["api", `${repo.path}/commits/${base}`])
  const checks = checksOf(repo, sha)
  const newest = stateOf(checks, checksThatCount(repo))
  const file = workflowAt(repo, sha)
  const ours = [CHECK, ...bucketsOf(checks, file).map((check) => check.name)]
  return [
    `visibility: ${visibility === "public" ? "public" : "private"}`,
    `base: ${base}`,
    `may set the lock: ${permissions?.admin ? "yes" : "no"}`,
    `our test run: ${file === undefined ? "no" : "yes"}`,
    `other checks: ${JSON.stringify([...new Set(checks.map((check) => check.name))].filter((name) => !ours.includes(name)))}`,
    `newest run: ${newest === "missing" ? "none" : newest}`,
    `lock: ${visibility === "public" && hasLock(repo) ? "on" : "off"}`,
  ]
}

const CHOICES: Record<string, string[]> = { run: ["taken", "declined", "own"], lock: ["taken", "declined", "private"] }

function choose(repo: Repo, name: string, args: string[]): string[] {
  const choice: Record<string, unknown> = {}
  for (const arg of args) {
    const [, key, value] = arg.match(/^(run|lock|checks)=(.+)$/s) ?? []
    if (key === "checks") choice.checks = checkNames(value)
    else if (CHOICES[key]?.includes(value)) choice[key] = value
    else throw new WrongCall(`"${arg}" is no choice.`)
  }
  if (args.length === 0 || (choice.run === "own") !== Boolean(choice.checks)) throw new WrongCall("Name run=… or lock=…, and checks=… together with run=own.")
  const path = join(repo.workspace, "pipeline.yaml")
  writeFileSync(path, withTestRun(readFileSync(path, "utf8"), name, choice))
  return [`saved: ${name}, ${args.join(", ")}`]
}

function checkNames(text: string): string[] {
  let names: unknown
  try {
    names = JSON.parse(text)
  } catch {
    // no JSON: refused below
  }
  if (!Array.isArray(names) || names.length === 0 || names.some((name) => typeof name !== "string")) throw new WrongCall('checks= takes a JSON list of names, such as ["test"].')
  return names
}

// --- the lock

/** GitHub calls it a ruleset. The admin role, 5, may override it in a merge request, but not push past it. */
const lockFor = (base: string, checks: string[]) => ({
  name: LOCK,
  target: "branch",
  enforcement: "active",
  conditions: { ref_name: { include: [`refs/heads/${base}`], exclude: [] } },
  bypass_actors: [{ actor_id: 5, actor_type: "RepositoryRole", bypass_mode: "pull_request" }],
  rules: [
    { type: "pull_request", parameters: { required_approving_review_count: 0, dismiss_stale_reviews_on_push: false, require_code_owner_review: false, require_last_push_approval: false, required_review_thread_resolution: false } },
    { type: "required_status_checks", parameters: { strict_required_status_checks_policy: true, required_status_checks: checks.map((context) => ({ context })) } },
  ],
})

function lockOn(repo: Repo, of: string): string {
  if (!hasRun(repo) || repo.choice.lock !== "taken") throw new WrongCall("The PM has not taken the test run and the lock of this repo in pipeline.yaml.")
  try {
    const { visibility, default_branch: base } = gh(["api", repo.path])
    if (visibility !== "public") return "lock: not set — a private repo has no lock"
    if (hasLock(repo)) return "lock: on"
    const { state, lines } = resultOf(repo, of)
    if (state === "unreadable") return `lock: not set — ${lines[0].replace("why: ", "")}`
    if (state !== "passed") return "lock: waits — the newest run has not passed"
    gh(["api", "-X", "POST", `${repo.path}/rulesets`, "--input", "-"], JSON.stringify(lockFor(base, checksThatCount(repo))))
    return "lock: on"
  } catch (error) {
    if (error instanceof Unreadable) return `lock: not set — ${error.message}`
    throw error
  }
}

function lockOff(repo: Repo): string {
  try {
    // GitHub refuses to show the locks of a private repo without a paid plan; there is none
    const lock = gh(["api", repo.path]).visibility === "public" ? lockOf(repo) : undefined
    if (lock) gh(["api", "-X", "DELETE", `${repo.path}/rulesets/${lock.id}`])
    return "lock: off"
  } catch (error) {
    if (error instanceof Unreadable) return `lock: not removed — ${error.message}`
    throw error
  }
}

// --- command line

const USAGE = "Usage: node test-run.ts result|look|choose|lock on|lock off <workspace> <repo> …"

async function main([first, ...args]: string[]): Promise<string[]> {
  const command = first === "lock" ? `lock ${args.shift()}` : first
  const [workspace, name, ...rest] = args
  if (!workspace || !name) throw new WrongCall(USAGE)
  const repo = repoOf(workspace, name)
  if (command === "result") {
    const { values, positionals } = parseArgs({ args: rest, options: { wait: { type: "boolean" }, at: { type: "string" } }, allowPositionals: true })
    const [of] = positionals
    if (!of) throw new WrongCall(USAGE)
    const read = () => resultOf(repo, of, values.at)
    const { state, lines } = values.wait ? await waitFor(read) : read()
    return [state, ...lines]
  }
  if (command === "look") return look(repo)
  if (command === "lock on") return [lockOn(repo, rest[0] ?? "base")]
  if (command === "lock off") return [lockOff(repo)]
  if (command === "choose") return choose(repo, name, rest)
  throw new WrongCall(USAGE)
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log((await main(process.argv.slice(2))).join("\n"))
  } catch (error) {
    console.error((error as Error).message)
    process.exitCode = error instanceof WrongCall ? 2 : 1
  }
}
