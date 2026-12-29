import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, test } from "node:test"
import { type Answer, fakeGh } from "./lib/fake-gh.ts"

const SCRIPT = join(import.meta.dirname, "..", "scripts", "test-run.ts")
const REPO = "repos/acme/shop"
const RULESETS = `api ${REPO}/rulesets?per_page=100`
const SET = `api -X POST ${REPO}/rulesets --input -`
const DELETE = `api -X DELETE ${REPO}/rulesets/5`
const MINE = { id: 4, name: "mine" }
const OURS = { id: 5, name: "product-pipeline lock" }

const check = (conclusion: string | null, name = "product-pipeline-tests") => ({ name, status: conclusion ? "completed" : "in_progress", conclusion, html_url: "https://github.com/acme/shop/runs/1", started_at: "2026-12-28T10:00:00Z" })

/** GitHub whose base branch and merge request 7 have these checks. */
function gitHub(checks: unknown[], more: Record<string, Answer> = {}) {
  const at = new Date(Date.now() - 600_000).toISOString()
  return fakeGh({
    [`api ${REPO}`]: { visibility: "public", default_branch: "main", permissions: { admin: true } },
    [`api ${REPO}/commits/main`]: { sha: "def", commit: { committer: { date: at } } },
    [`pr view 7 -R acme/shop --json number,url,mergeable,headRefOid,baseRefName,updatedAt`]: { number: 7, url: "https://github.com/acme/shop/pull/7", mergeable: "MERGEABLE", headRefOid: "abc", baseRefName: "main", updatedAt: at },
    [`api ${REPO}/commits/def/check-runs?per_page=100`]: { check_runs: checks },
    [`api ${REPO}/commits/abc/check-runs?per_page=100`]: { check_runs: [check("success")] },
    [`api ${REPO}/contents/.github/workflows/product-pipeline-tests.yml?ref=def`]: { content: "" },
    [`api ${REPO}/contents/.github/workflows/product-pipeline-tests.yml?ref=abc`]: { content: "" },
    [`api ${REPO}/compare/main...abc`]: { behind_by: 0 },
    [RULESETS]: [MINE],
    [SET]: { id: 5 },
    [DELETE]: "",
    ...more,
  })
}
type GitHub = ReturnType<typeof gitHub>

function lock(gh: GitHub, args: string[], choices = "test-runs:\n  shop: taken\nlocks:\n  shop: taken\n") {
  const root = mkdtempSync(join(tmpdir(), "pp lock-"))
  writeFileSync(join(root, "pipeline.yaml"), `repos:\n  - name: shop\n    url: https://github.com/acme/shop\n    role: code-writing\n${choices}`)
  const { status, stdout } = spawnSync(process.execPath, [SCRIPT, "lock", args[0], root, "shop", ...args.slice(1)], { env: gh.env, encoding: "utf8", timeout: 30_000 })
  return { status, out: stdout.trim() }
}
const changes = (gh: GitHub) => gh.calls().filter(({ args }) => args.includes("-X"))
const rulesetFor = (...checks: string[]) => ({
  name: "product-pipeline lock",
  target: "branch",
  enforcement: "active",
  conditions: { ref_name: { include: ["refs/heads/main"], exclude: [] } },
  bypass_actors: [{ actor_id: 5, actor_type: "RepositoryRole", bypass_mode: "pull_request" }],
  rules: [
    { type: "pull_request", parameters: { required_approving_review_count: 0, dismiss_stale_reviews_on_push: false, require_code_owner_review: false, require_last_push_approval: false, required_review_thread_resolution: false } },
    { type: "required_status_checks", parameters: { strict_required_status_checks_policy: true, required_status_checks: checks.map((context) => ({ context })) } },
  ],
})

describe("the lock on the base branch", () => {
  test("is set once the newest run has passed, next to other rulesets", () => {
    const gh = gitHub([check("success")])

    assert.deepEqual(lock(gh, ["on"]), { status: 0, out: "lock: on" })
    assert.deepEqual(changes(gh).map(({ args, input }) => [args.join(" "), JSON.parse(input)]), [[SET, rulesetFor("product-pipeline-tests")]])
  })

  test("asks for the one check that follows the buckets, also when they are there", () => {
    const gh = gitHub([check("success"), check("success", "unit tests"), check("failure", "performance tests")])
    assert.equal(lock(gh, ["on"]).out, "lock: on")
    assert.deepEqual(changes(gh).map(({ input }) => JSON.parse(input)), [rulesetFor("product-pipeline-tests")])
  })

  test("asks for the repo's own checks", () => {
    const gh = gitHub([check("success", "test (24)"), check("success", "lint")])
    lock(gh, ["on"], 'test-runs:\n  shop: own ["test (24)", "lint"]\nlocks:\n  shop: taken\n')

    assert.deepEqual(changes(gh).map(({ input }) => JSON.parse(input)), [rulesetFor("test (24)", "lint")])
  })

  test("goes by the run of the merge request that is named", () => {
    assert.equal(lock(gitHub([]), ["on", "7"]).out, "lock: on")
  })

  test("that is already there is not set again", () => {
    const gh = gitHub([check("success")], { [RULESETS]: [MINE, OURS] })

    assert.equal(lock(gh, ["on"]).out, "lock: on")
    assert.deepEqual(changes(gh), [])
  })

  for (const [name, checks] of [["failed", [check("failure")]], ["running", [check(null)]], ["missing", []]] as const) {
    test(`waits for a run that is ${name}`, () => {
      const gh = gitHub([...checks])

      assert.deepEqual(lock(gh, ["on"]), { status: 0, out: "lock: waits — the newest run has not passed" })
      assert.deepEqual(changes(gh), [])
    })
  }

  test("is set only when the PM wants it", () => {
    const gh = gitHub([check("success")])

    assert.equal(lock(gh, ["on"], "test-runs:\n  shop: taken\nlocks:\n  shop: declined\n").status, 2)
    assert.equal(lock(gh, ["on"], "").status, 2)
    assert.deepEqual(gh.calls(), [])
  })

  test("says why it can't be set", () => {
    const isPrivate = gitHub([check("success")], { [`api ${REPO}`]: { visibility: "private", default_branch: "main" } })
    const refused = gitHub([check("success")], { [SET]: { fails: 1, stderr: "gh: Resource not accessible (HTTP 403)" } })

    assert.deepEqual(lock(isPrivate, ["on"]), { status: 0, out: "lock: not set — a private repo has no lock" })
    assert.deepEqual(changes(isPrivate), [])
    assert.deepEqual(lock(refused, ["on"]), { status: 0, out: "lock: not set — no right to do this in GitHub" })
  })

  test("off removes only our own", () => {
    const gh = gitHub([], { [RULESETS]: [MINE, OURS] })

    assert.equal(lock(gh, ["off"]).out, "lock: off")
    assert.deepEqual(changes(gh).map(({ args }) => args.join(" ")), [DELETE])
  })

  test("off without a lock is fine", () => {
    const gh = gitHub([])

    assert.equal(lock(gh, ["off"]).out, "lock: off")
    assert.deepEqual(changes(gh), [])
  })

  test("off is done at once in a private repo, whose locks GitHub does not show", () => {
    const gh = gitHub([], { [`api ${REPO}`]: { visibility: "private", default_branch: "main" }, [RULESETS]: { fails: 1, stderr: "gh: Upgrade to GitHub Pro (HTTP 403)" } })

    assert.equal(lock(gh, ["off"]).out, "lock: off")
    assert.deepEqual(changes(gh), [])
  })

  test("off that GitHub refuses says so", () => {
    const gh = gitHub([], { [RULESETS]: [OURS], [DELETE]: { fails: 1, stderr: "gh: Forbidden (HTTP 403)" } })

    assert.deepEqual(lock(gh, ["off"]), { status: 0, out: "lock: not removed — no right to do this in GitHub" })
  })
})
