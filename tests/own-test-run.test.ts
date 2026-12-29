import assert from "node:assert/strict"
import { existsSync, globSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const read = (path: string): string => (existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), "utf8") : "")
const own = read(".github/workflows/product-pipeline-tests.yml")
const { scripts } = JSON.parse(read("package.json"))
const BUCKETS = ["unit", "functional", "performance"]
const filesOf = (command: string) => globSync(scripts[command]?.match(/^node --test "([^"]+)"$/)?.[1] ?? "", { cwd: ROOT }).sort()
/** The jobs of a workflow file by their key. */
const jobsOf = (text: string) => new Map((text.split("\njobs:\n")[1] ?? "").split(/\n(?=  [\w-]+:\n)/).map((job) => [job.trim().split(":")[0], job]))

const filled = BUCKETS.filter((bucket) => filesOf(`test:${bucket}`).length > 0)

test("our own test run is the template, filled in for the buckets that hold tests, and leaves nothing out", () => {
  const template = read("skills/setup/templates/product-pipeline-tests.yml")
  const [head] = template.replaceAll("<base>", "main").replace(/^# left out: .*\n/m, "").split("\njobs:\n")
  const upToSteps = (job = "") => job.split("    steps:\n")[0]
  const [jobs, wanted] = [jobsOf(own), jobsOf(template)]

  assert.equal(own.split("\njobs:\n")[0], head)
  assert.doesNotMatch(own, /left out/)
  assert.deepEqual([...jobs.keys()], [...filled, "product-pipeline-tests"])
  for (const bucket of filled) assert.equal(upToSteps(jobs.get(bucket)), upToSteps(wanted.get(bucket)))
  const needs = filled.filter((bucket) => bucket !== "performance")
  assert.equal(jobs.get("product-pipeline-tests")?.trim(), wanted.get("product-pipeline-tests")?.trim().replace(/needs: \[.*\]/, `needs: [${needs.join(", ")}]`))
})

test("each job runs its bucket, with the Node the plugin needs", () => {
  for (const bucket of filled) {
    const job = jobsOf(own).get(bucket) ?? ""
    assert.match(job, /uses: actions\/checkout@v\d+\n/)
    assert.match(job, /node-version: "24"/)
    assert.match(job, new RegExp(`^      - run: npm run test:${bucket}$`, "m"))
  }
})

test("each test is in one bucket, and npm test runs them all: it names the files and not their folder, which Node 24 refuses", () => {
  const all = readdirSync(join(ROOT, "tests"), { recursive: true, encoding: "utf8" }).filter((path) => /\.test\.\w+$/.test(path)).map((path) => join("tests", path)).sort()

  assert.deepEqual(filesOf("test"), all)
  assert.deepEqual(BUCKETS.flatMap((bucket) => filesOf(`test:${bucket}`)).sort(), all)
})
