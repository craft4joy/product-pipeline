// The tests of the list about the test run in GitHub, from the outside: test-run.ts against a stand-in for `gh`, and the
// shell step of the workflow template.
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, test } from "node:test"
import { type Answer, fakeGh } from "../lib/fake-gh.ts"

const ROOT = join(import.meta.dirname, "..", "..")
const SCRIPT = join(ROOT, "scripts", "test-run.ts")
const TEMPLATE = readFileSync(join(ROOT, "skills", "setup", "templates", "product-pipeline-tests.yml"), "utf8")
const REPO = "repos/acme/shop"
const RULESETS = `api ${REPO}/rulesets?per_page=100`
const SET = `api -X POST ${REPO}/rulesets --input -`
const FILE = ".github/workflows/product-pipeline-tests.yml"

const made: string[] = []
after(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })))

const check = (conclusion: string, name: string) => ({ name, status: "completed", conclusion, html_url: "https://github.com/acme/shop/actions/runs/1/job/2", check_suite: { id: 1 }, started_at: "2026-12-28T10:00:00Z" })

/** A public repo whose merge request 7 has these checks. */
function gitHub(checks: unknown[], more: Record<string, Answer> = {}) {
  const at = new Date(Date.now() - 600_000).toISOString()
  const gh = fakeGh({
    [`api ${REPO}`]: { visibility: "public", default_branch: "main", permissions: { admin: true } },
    [`pr view 7 -R acme/shop --json number,url,mergeable,headRefOid,baseRefName,updatedAt`]: { number: 7, url: "https://github.com/acme/shop/pull/7", mergeable: "MERGEABLE", headRefOid: "abc", baseRefName: "main", updatedAt: at },
    [`api ${REPO}/commits/abc/check-runs?per_page=100`]: { check_runs: checks },
    [`api ${REPO}/contents/${FILE}?ref=abc`]: { content: Buffer.from(TEMPLATE).toString("base64") },
    [`api ${REPO}/compare/main...abc`]: { behind_by: 0 },
    [RULESETS]: [],
    [SET]: { id: 5 },
    ...more,
  })
  made.push(gh.env.PATH)
  return gh
}

function testRun(gh: ReturnType<typeof gitHub>, choices: string, ...[command, ...args]: string[]): string[] {
  const workspace = mkdtempSync(join(tmpdir(), "pp-list3-run-"))
  made.push(workspace)
  writeFileSync(join(workspace, "pipeline.yaml"), `repos:\n  - name: shop\n    url: https://github.com/acme/shop\n    role: code-writing\n${choices}`)
  const words = command === "lock" ? ["lock", args.shift()!] : [command]
  const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT, ...words, workspace, "shop", ...args], { env: gh.env, encoding: "utf8", timeout: 30_000 })
  assert.equal(status, 0, stderr)
  return stdout.trim().split("\n")
}
const OURS = "test-runs:\n  shop: taken\nlocks:\n  shop: taken\n"

/** The check names the lock set on GitHub asks for. */
function requiredByLock(gh: ReturnType<typeof gitHub>): string[] {
  const sent = gh.calls().find(({ args }) => args.includes("POST"))
  assert.ok(sent, "no lock was set")
  const { rules } = JSON.parse(sent.input)
  return rules.find((rule: { type: string }) => rule.type === "required_status_checks").parameters.required_status_checks.map((one: { context: string }) => one.context)
}

/** The job of the template that the lock asks for: the jobs it needs, and whether it passes with these results of the jobs. */
function sumUp(results: Record<string, "success" | "failure">): "passes" | "fails" {
  const job = TEMPLATE.split(/^ {2}(?=product-pipeline-tests:)/m)[1]
  const needs = job.match(/needs: \[(.+)\]/)![1].split(",").map((name) => name.trim())
  const step = job.match(/- run: (.+)$/m)![1]
  const { status } = spawnSync("bash", ["-e", "-c", step], { env: { RESULTS: needs.map((name) => results[name]).join(" ") } })
  return status === 0 ? "passes" : "fails"
}
const ALL = { unit: "success", functional: "success", performance: "success" } as const

/** Sets the lock from a passed run, and gives the checks it asks for. */
function lockedChecks(): string[] {
  const gh = gitHub([check("success", "product-pipeline-tests")])
  assert.deepEqual(testRun(gh, OURS, "lock", "on", "7"), ["lock: on"])
  return requiredByLock(gh)
}

test("TEST-5-1 with the lock, a failed unit or functional test fails the check the merge needs", () => {
  assert.deepEqual(lockedChecks(), ["product-pipeline-tests"])
  assert.equal(sumUp(ALL), "passes")
  assert.equal(sumUp({ ...ALL, unit: "failure" }), "fails")
  assert.equal(sumUp({ ...ALL, functional: "failure" }), "fails")
})

test("TEST-31-1 only a failed performance test on a public repo with the lock leaves the merge request free to merge", () => {
  assert.deepEqual(lockedChecks(), ["product-pipeline-tests"])
  assert.equal(sumUp({ ...ALL, performance: "failure" }), "passes")
})

test("TEST-6-1 a change whose only failed test is a performance test needs no override of the lock", () => {
  const required = lockedChecks()
  assert.ok(!required.includes("performance tests") && !required.includes("performance"), `${required}`)
  assert.equal(sumUp({ ...ALL, unit: "failure" }), "fails")
  assert.equal(sumUp({ ...ALL, performance: "failure" }), "passes")
})

test("TEST-8-1 the lock is switched on when the first run of the merge request fails only in a performance test", () => {
  const gh = gitHub([check("success", "unit tests"), check("success", "functional tests"), check("failure", "performance tests"), check("success", "product-pipeline-tests")])
  assert.deepEqual(testRun(gh, OURS, "lock", "on", "7"), ["lock: on"])
  assert.deepEqual(requiredByLock(gh), ["product-pipeline-tests"])
})

test("TEST-34-4 in a repo with a test run of its own, a slow performance test fails the result as a whole and gets no free merge", () => {
  const own = 'test-runs:\n  shop: own ["test"]\nlocks:\n  shop: taken\n'
  const ownRun = (gh: ReturnType<typeof gitHub>, ...args: string[]) => testRun(gh, own, ...args)
  const passed = gitHub([check("success", "test")])
  assert.equal(ownRun(passed, "result", "7")[0], "passed")
  const slow = gitHub([check("failure", "test")])
  assert.equal(ownRun(slow, "result", "7")[0], "failed")
  assert.deepEqual(ownRun(slow, "lock", "on", "7"), ["lock: waits — the newest run has not passed"])
})
