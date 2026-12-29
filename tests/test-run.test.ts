import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, test } from "node:test"
import { savedTestRuns } from "../skills/setup/scripts/parts.mjs"
import { type Result, waitFor } from "../scripts/test-run.ts"
import { type Answer, fakeGh } from "./lib/fake-gh.ts"

const SCRIPT = join(import.meta.dirname, "..", "scripts", "test-run.ts")
const REPO = "repos/acme/shop"
const PULL = "https://github.com/acme/shop/pull/7"
const RUN = "https://github.com/acme/shop/actions/runs/1/job/2"
const FILE = ".github/workflows/product-pipeline-tests.yml"
const FIELDS = "number,url,mergeable,headRefOid,baseRefName,updatedAt"
const TAKEN = 'test-runs:\n  shop: taken\nlocks:\n  shop: taken\n'
const LOCK = [{ id: 5, name: "product-pipeline lock" }]
const ago = (seconds: number) => new Date(Date.now() - seconds * 1000).toISOString()

const pull = (more = {}) => ({ number: 7, url: PULL, mergeable: "MERGEABLE", headRefOid: "abc", baseRefName: "main", updatedAt: ago(600), ...more })
const check = (conclusion: string | null, name = "product-pipeline-tests", more = {}) => ({ name, status: conclusion ? "completed" : "in_progress", conclusion, html_url: RUN, check_suite: { id: 1 }, started_at: "2026-12-28T10:00:00Z", ...more })
const file = (text = "name: x\n") => ({ content: Buffer.from(text).toString("base64").replace(/(.{20})/g, "$1\n") })

/** GitHub with one open merge request of the branch `feature/x`; `more` replaces or adds answers. */
function gitHub(checks: unknown[], more: Record<string, Answer> = {}) {
  return fakeGh({
    [`api ${REPO}`]: { visibility: "public", default_branch: "main", permissions: { admin: true } },
    [`pr list -R acme/shop --head feature/x --state open --json ${FIELDS}`]: [pull()],
    [`pr view 7 -R acme/shop --json ${FIELDS}`]: pull(),
    [`api ${REPO}/commits/main`]: { sha: "def", commit: { committer: { date: ago(600) } } },
    [`api ${REPO}/commits/abc/check-runs?per_page=100`]: { check_runs: checks },
    [`api ${REPO}/commits/def/check-runs?per_page=100`]: { check_runs: checks },
    [`api ${REPO}/contents/${FILE}?ref=abc`]: file(),
    [`api ${REPO}/contents/${FILE}?ref=def`]: file(),
    [`api ${REPO}/compare/main...abc`]: { behind_by: 0 },
    [`api ${REPO}/rulesets?per_page=100`]: LOCK,
    ...more,
  })
}
function workspace(choices = TAKEN): string {
  const root = mkdtempSync(join(tmpdir(), "pp run-"))
  writeFileSync(join(root, "pipeline.yaml"), `repos:\n  - name: shop\n    url: https://github.com/acme/shop.git\n    role: code-writing\n  - name: old\n    url: https://github.com/acme/old\n    role: read-only\n  - name: lab\n    url: https://gitlab.com/acme/lab\n    role: code-writing\n${choices}`)
  return root
}
function run(env: Record<string, string>, root: string, command: string, ...args: string[]) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT, command, root, ...args], { env, encoding: "utf8", timeout: 30_000 })
  return { status, lines: stdout.trimEnd().split("\n"), stderr: stderr.trim() }
}
const result = (gh: { env: Record<string, string> }, { choices = TAKEN, of = "feature/x" } = {}) => {
  const { status, lines, stderr } = run(gh.env, workspace(choices), "result", "shop", of)
  assert.deepEqual([status, stderr], [0, ""])
  return lines
}

describe("the result of a test run", () => {
  test("all passed", () => {
    assert.deepEqual(result(gitHub([check("success")])), ["passed", `merge request: ${PULL}`, `run: ${RUN}`, "lock: on"])
  })

  test("by the number of a merge request, and on the base branch", () => {
    assert.deepEqual(result(gitHub([check("success")]), { of: "#7" }), ["passed", `merge request: ${PULL}`, `run: ${RUN}`, "lock: on"])
    assert.deepEqual(result(gitHub([check("success")]), { of: "base" }), ["passed", `run: ${RUN}`, "lock: on"])
  })

  test("everything that ended in another way is failed, and says how", () => {
    for (const end of ["failure", "cancelled", "timed_out", "skipped"]) {
      const lines = result(gitHub([check(end)]))
      assert.deepEqual([lines[0], lines.find((line) => line.startsWith("check:"))], ["failed", `check: product-pipeline-tests — ${end}`])
    }
  })

  test("a run that has not ended is running", () => {
    assert.equal(result(gitHub([check(null)]))[0], "running")
  })

  test("of two runs on the same commit the later one counts", () => {
    const early = check("failure", undefined, { started_at: "2026-12-28T09:00:00Z" })
    assert.equal(result(gitHub([check("success"), early]))[0], "passed")
    assert.equal(result(gitHub([early, check("success")]))[0], "passed")
  })

  test("two triggers that run the same check on one commit both count, whichever started last", () => {
    const push = check("success", undefined, { check_suite: { id: 2 }, started_at: "2026-12-28T11:00:00Z" })

    assert.equal(result(gitHub([check("failure"), push]))[0], "failed")
    assert.equal(result(gitHub([check(null), push]))[0], "running")
    assert.equal(result(gitHub([check("success"), push]))[0], "passed")
  })

  test("a conflict GitHub is still working out is asked for again", () => {
    const list = `pr list -R acme/shop --head feature/x --state open --json ${FIELDS}`
    const later = (mergeable: string) => gitHub([check("success")], { [list]: { inTurn: [[pull({ mergeable: "UNKNOWN" })], [pull({ mergeable })]] } })

    assert.deepEqual(result(later("CONFLICTING")), ["conflict", `merge request: ${PULL}`])
    assert.equal(result(later("MERGEABLE"))[0], "passed")
  })

  test("a merge request goes by its number, without a sign the shell would take for a comment", () => {
    const [script, root] = [SCRIPT, workspace()]
    const { stdout } = spawnSync("/bin/sh", ["-c", `"${process.execPath}" "${script}" result "${root}" shop 7`], { env: gitHub([check("success")]).env, encoding: "utf8" })

    assert.deepEqual(stdout.split("\n").slice(0, 2), ["passed", `merge request: ${PULL}`])
  })

  test("only the checks that count decide", () => {
    assert.equal(result(gitHub([check("success"), check("failure", "style")]))[0], "passed")
    const own = 'test-runs:\n  shop: own ["a","b"]\nlocks:\n  shop: declined\n'
    assert.equal(result(gitHub([check("success", "a"), check(null, "b")]), { choices: own })[0], "running")
    assert.equal(result(gitHub([check("success", "a"), check("success", "b")]), { choices: own })[0], "passed")
    assert.equal(result(gitHub([check("success", "a")]), { choices: own })[0], "not started")
  })

  test("no check soon after the push is running, later it is not started", () => {
    const list = `pr list -R acme/shop --head feature/x --state open --json ${FIELDS}`
    assert.equal(result(gitHub([], { [list]: [pull({ updatedAt: ago(30) })] }))[0], "running")
    assert.deepEqual(result(gitHub([])), ["not started", `merge request: ${PULL}`, "lock: on"])
  })

  test("a conflict with the base branch comes before the checks", () => {
    const list = `pr list -R acme/shop --head feature/x --state open --json ${FIELDS}`
    assert.deepEqual(result(gitHub([check("success")], { [list]: [pull({ mergeable: "CONFLICTING" })] })).slice(0, 2), ["conflict", `merge request: ${PULL}`])
  })

  test("a conflict blocks the merge also where no tests run in GitHub", () => {
    const list = `pr list -R acme/shop --head feature/x --state open --json ${FIELDS}`
    const choices = "test-runs:\n  shop: declined\n"
    assert.deepEqual(result(gitHub([], { [list]: [pull({ mergeable: "CONFLICTING" })] }), { choices }), ["conflict", `merge request: ${PULL}`])
    assert.deepEqual(result(gitHub([]), { choices }), ["none"])
  })

  test("the tests left out, and how far the merge request is behind", () => {
    const text = "# Product Pipeline\n# left out: pays with a card — needs the access data\n# left out: sends a mail — needs the mail server\nname: x\n"
    const lines = result(gitHub([check("success")], { [`api ${REPO}/contents/${FILE}?ref=abc`]: file(text), [`api ${REPO}/compare/main...abc`]: { behind_by: 3 } }))

    assert.deepEqual(lines, ["passed", `merge request: ${PULL}`, `run: ${RUN}`, "left out: pays with a card — needs the access data", "left out: sends a mail — needs the mail server", "behind main: 3", "lock: on"])
  })

  test("the lock is missing when the PM took it and it is not there, and is not named otherwise", () => {
    const rules = { [`api ${REPO}/rulesets?per_page=100`]: [{ id: 1, name: "mine" }] }
    assert.equal(result(gitHub([check("success")], rules)).at(-1), "lock: missing")
    for (const lock of ["private", "declined"]) assert.equal(result(gitHub([check("success")], rules), { choices: `test-runs:\n  shop: taken\nlocks:\n  shop: ${lock}\n` }).at(-1), `run: ${RUN}`)
  })
})

describe("the buckets", () => {
  const WITH_BUCKETS = { [`api ${REPO}/contents/${FILE}?ref=abc`]: file("jobs:\n  unit:\n    name: unit tests\n  functional:\n    name: functional tests\n  performance:\n    name: performance tests\n") }
  const LOG = `api ${REPO}/actions/jobs/9/logs`
  const link = (id: number) => `https://github.com/acme/shop/actions/runs/1/job/${id}`
  const bucket = (name: string, conclusion: string | null, id: number) => check(conclusion, `${name} tests`, { html_url: link(id) })
  const github = (gate: string | null | undefined, buckets: unknown[], more = {}) => gitHub([...(gate === undefined ? [] : [check(gate)]), ...buckets], { ...WITH_BUCKETS, ...more })

  test("a performance test that was too slow fails nothing, and is named with its time", () => {
    const log = "2026-12-29T10:00:00.1Z performance: sorting 3000 ideas — 7.4 of 6 seconds\n2026-12-29T10:00:01.1Z performance: opening the list — 1 of 2 seconds\nℹ fail 1\n"
    const gh = github("success", [bucket("unit", "success", 7), bucket("performance", "failure", 9)], { [LOG]: { text: log } })
    assert.deepEqual(result(gh), ["passed", `merge request: ${PULL}`, `run: ${RUN}`, "too slow: sorting 3000 ideas — 7.4 of 6 seconds", "lock: on"])
  })

  test("without its log, the link", () => {
    assert.ok(result(github("success", [bucket("performance", "failure", 9)])).includes(`too slow: ${link(9)}`))
  })

  for (const summary of ["ℹ fail 2", "Tests: 2 failed, 5 passed", "1 failed, 1 error"])
    test(`a broken performance test does not disappear behind a slow one: ${summary}`, () => {
      const lines = result(github("success", [bucket("performance", "failure", 9)], { [LOG]: { text: `x performance: a — 3 of 2 seconds\nTypeError\n${summary}\n` } }))
      assert.ok(lines.includes("too slow: a — 3 of 2 seconds"), lines.join("\n"))
      assert.ok(lines.includes(`performance: failure — ${link(9)}`), lines.join("\n"))
    })

  test("how many tests failed can't be read: the link stands next to the slow one", () => {
    const lines = result(github("success", [bucket("performance", "failure", 9)], { [LOG]: { text: "x performance: a — 3 of 2 seconds\nTypeError\n2 failing\n" } }))
    assert.ok(lines.includes(`perhaps more: ${link(9)}`), lines.join("\n"))
  })

  test("only slow tests failed: nothing is called broken", () => {
    const lines = result(github("success", [bucket("performance", "failure", 9)], { [LOG]: { text: "x performance: a — 3 of 2 seconds\nℹ fail 1\n" } }))
    assert.equal(lines.some((line) => /^(performance|perhaps more):/.test(line)), false)
  })

  test("a performance test that broke in another way is not called slow", () => {
    assert.ok(result(github("success", [bucket("performance", "failure", 9)], { [LOG]: { text: "x performance: a — 1 of 2 seconds\nTypeError\n" } })).includes(`performance: failure — ${link(9)}`))
  })

  test("a failed bucket is named, with the link to its own job", () => {
    const lines = result(github("failure", [bucket("unit", "success", 7), bucket("functional", "failure", 8), bucket("performance", "failure", 9)]))
    assert.deepEqual(lines.slice(0, 4), ["failed", `merge request: ${PULL}`, `run: ${link(8)}`, "bucket: functional tests — failure"])
  })

  test("it runs until the buckets that count have ended, also before GitHub shows the last check", () => {
    assert.equal(result(github(null, [bucket("performance", "success", 9)]))[0], "running")
    assert.equal(result(github(undefined, [bucket("unit", null, 7)]))[0], "running")
  })

  test("the performance tests still run: passed, and it says so", () => {
    const lines = result(github("success", [bucket("performance", null, 9)]))
    assert.equal(lines[0], "passed")
    assert.ok(lines.includes("performance: running"))
  })

  test("a file with one job reads as before, whatever else runs in the repo", () => {
    assert.deepEqual(result(gitHub([check("failure"), bucket("unit", "failure", 7)])).slice(2, 4), [`run: ${RUN}`, "check: product-pipeline-tests — failure"])
    assert.equal(result(gitHub([bucket("unit", null, 7)]))[0], "not started")
    assert.equal(result(gitHub([check("success"), bucket("performance", null, 9)])).includes("performance: running"), false)
  })

  test("an own test run is read as a whole", () => {
    const own = { choices: 'test-runs:\n  shop: own ["unit tests"]\nlocks:\n  shop: declined\n' }
    assert.deepEqual(result(github(undefined, [bucket("unit", "failure", 7), bucket("performance", "failure", 9)]), own).slice(2), [`run: ${link(7)}`, "check: unit tests — failure"])
  })

  test("they are no other checks", () => {
    const { lines } = run(github("success", [bucket("unit", "success", 7), check("success", "style")], { [`api ${REPO}/contents/${FILE}?ref=def`]: WITH_BUCKETS[`api ${REPO}/contents/${FILE}?ref=abc`] }).env, workspace(""), "look", "shop")
    assert.ok(lines.includes('other checks: ["style"]'), lines.join("\n"))
  })
})

describe("without a result", () => {
  test("no open merge request", () => {
    assert.deepEqual(result(gitHub([], { [`pr list -R acme/shop --head feature/x --state open --json ${FIELDS}`]: [] })), ["none", "no merge request"])
  })

  test("a repo without the test run names the other checks", () => {
    assert.deepEqual(result(gitHub([check("failure", "style"), check(null, "site")]), { choices: "test-runs:\n  shop: declined\n" }), ["none", "other check: style — failure", "other check: site — running"])
  })

  test("the PM said yes, but the repo has no test run yet", () => {
    const gone = { fails: 1, stderr: "gh: Not Found (HTTP 404)" }
    assert.deepEqual(result(gitHub([], { [`api ${REPO}/contents/${FILE}?ref=abc`]: gone, [`api ${REPO}/contents/${FILE}?ref=main`]: gone, [`api ${REPO}/rulesets?per_page=100`]: [] })), ["none", "no test run yet", `merge request: ${PULL}`])
  })

  test("a merge request the lock holds back, while the one that brings the test run is open, says so", () => {
    const gone = { fails: 1, stderr: "gh: Not Found (HTTP 404)" }
    assert.deepEqual(result(gitHub([], { [`api ${REPO}/contents/${FILE}?ref=abc`]: gone, [`api ${REPO}/contents/${FILE}?ref=main`]: gone })), ["none", "no test run yet", `merge request: ${PULL}`, "lock: on"])
  })

  test("a branch from before the test run that was not tested since is not started", () => {
    const gone = { fails: 1, stderr: "gh: Not Found (HTTP 404)" }
    assert.equal(result(gitHub([], { [`api ${REPO}/contents/${FILE}?ref=abc`]: gone, [`api ${REPO}/contents/${FILE}?ref=main`]: file() }))[0], "not started")
  })

  test("GitHub can't be asked: why, and a link", () => {
    const failing = (fails: number, stderr: string) => gitHub([], { [`api ${REPO}`]: { fails, stderr }, [`pr list -R acme/shop --head feature/x --state open --json ${FIELDS}`]: { fails, stderr } })
    const link = "link: https://github.com/acme/shop"
    assert.deepEqual(result({ env: { PATH: mkdtempSync(join(tmpdir(), "pp-none-")) } }), ["unreadable", "why: GitHub's command-line tool is missing", link])
    assert.deepEqual(result(failing(4, "To get started with GitHub CLI, please run:  gh auth login")), ["unreadable", "why: not logged in to GitHub", link])
    assert.deepEqual(result(failing(1, "gh: Must have admin rights (HTTP 403)")), ["unreadable", "why: no right to do this in GitHub", link])
    assert.deepEqual(result(failing(1, "error connecting to api.github.com")), ["unreadable", "why: GitHub can't be reached", link])
  })

  test("a repo that gets no offer is a wrong call, without a word to GitHub", () => {
    const gh = gitHub([])
    for (const name of ["old", "lab", "gone"]) {
      const { status, stderr } = run(gh.env, workspace(), "result", name, "base")
      assert.equal(status, 2)
      assert.match(stderr, new RegExp(`^${name} is no code-writing repo on GitHub`))
    }
    assert.deepEqual(gh.calls(), [])
  })

  test("a result of another commit than the one just pushed does not count", () => {
    const gh = gitHub([check("success")])
    const at = (commit: string) => run(gh.env, workspace(), "result", "shop", "feature/x", "--at", commit).lines

    assert.equal(at("abc")[0], "passed")
    assert.deepEqual(at("0ld"), ["running", `merge request: ${PULL}`])
  })
})

describe("what setup needs to know", () => {
  test("look", () => {
    const { lines } = run(gitHub([check("success"), check("failure", "test (ubuntu, 24)")]).env, workspace(""), "look", "shop")

    assert.deepEqual(lines, ["visibility: public", "base: main", "may set the lock: yes", "our test run: yes", 'other checks: ["test (ubuntu, 24)"]', "newest run: passed", "lock: on"])
  })

  test("look at a private repo asks nothing about the lock", () => {
    const gh = gitHub([], { [`api ${REPO}`]: { visibility: "private", default_branch: "main", permissions: { admin: true } }, [`api ${REPO}/rulesets?per_page=100`]: { fails: 1, stderr: "Upgrade to GitHub Pro (HTTP 403)" } })

    assert.equal(run(gh.env, workspace(""), "look", "shop").lines.at(-1), "lock: off")
  })

  test("choose saves the choices and asks GitHub nothing", () => {
    const gh = gitHub([])
    const root = workspace("")
    run(gh.env, root, "choose", "shop", "run=own", 'checks=["a, b"]', "lock=declined")

    assert.deepEqual(savedTestRuns(readFileSync(join(root, "pipeline.yaml"), "utf8")), { shop: { run: "own", checks: ["a, b"], lock: "declined" } })
    assert.deepEqual(gh.calls(), [])
  })

  test("a choice that does not exist, and own without its checks, change nothing", () => {
    const root = workspace("")
    const before = readFileSync(join(root, "pipeline.yaml"), "utf8")
    for (const args of [["run=maybe"], ["run=own"], ["run=own", "checks=a"], ["lock=on"], ["color=red"], []]) assert.equal(run({ PATH: "" }, root, "choose", "shop", ...args).status, 2, args.join(" "))
    assert.equal(readFileSync(join(root, "pipeline.yaml"), "utf8"), before)
  })
})

describe("waiting for a run", () => {
  /** A clock that only moves while it waits. */
  function clock() {
    let time = 0
    return { now: () => time, sleep: async (ms: number) => void (time += ms) }
  }
  const states = (...all: Result["state"][]) => {
    let i = 0
    return () => ({ state: all[Math.min(i++, all.length - 1)], lines: [] })
  }
  const MINUTE = 60_000

  test("ends with the first state that is not running", async () => {
    for (const end of ["passed", "failed", "conflict", "none", "unreadable"] as const) assert.equal((await waitFor(states("running", "running", end, "running"), clock())).state, end)
  })

  test("gives up after 15 minutes and says that it is running", async () => {
    const time = clock()
    assert.equal((await waitFor(states("running"), time)).state, "running")
    assert.ok(time.now() >= 14 * MINUTE && time.now() <= 15 * MINUTE, String(time.now()))
  })

  test("goes on while only the performance tests run, 15 minutes at most", async () => {
    const slow = { state: "passed" as const, lines: ["performance: running"] }
    const all: Result[] = [slow, slow, { state: "passed", lines: ["too slow: x"] }]
    assert.deepEqual((await waitFor(() => all.shift()!, clock())).lines, ["too slow: x"])
    const time = clock()
    assert.equal((await waitFor(() => slow, time)).state, "passed")
    assert.ok(time.now() >= 14 * MINUTE && time.now() <= 15 * MINUTE)
  })

  test("a run that has not started gets three minutes", async () => {
    assert.equal((await waitFor(states("not started", "running", "passed"), clock())).state, "passed")
    const time = clock()
    assert.equal((await waitFor(states("not started"), time)).state, "not started")
    assert.equal(time.now(), 3 * MINUTE)
  })
})
