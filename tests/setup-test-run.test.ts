import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const read = (path: string): string => (existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), "utf8") : "")
const section = (text: string, title: string): string => text.split(`\n## ${title}\n`)[1]?.split("\n## ")[0] ?? ""
const setup = read("skills/setup/SKILL.md")
const testRun = read("skills/setup/test-run.md")
const part = (from: string, to: string) => {
  assert.ok(setup.includes(`${from}\n`) && setup.indexOf(to) > setup.indexOf(from), from)
  return setup.slice(setup.indexOf(from), setup.indexOf(to))
}

describe("the template of the test run", () => {
  const template = read("skills/setup/templates/product-pipeline-tests.yml")

  test("runs for every merge request and on the base branch, as the check the script looks for", () => {
    assert.match(template, /^on:\n  pull_request:\n  push:\n    branches: \[<base>\]$/m)
    assert.match(template, /^  product-pipeline-tests:\n/m)
  })

  test("has a job for each bucket side by side, and one check that goes by those that count", () => {
    const names = [...template.matchAll(/^    name: (.+)$/gm)].map((match) => match[1])
    assert.deepEqual(names, ["unit tests", "functional tests", "performance tests"])
    assert.equal(template.match(/^    needs: /gm)?.length, 1)
    assert.match(template, /^  product-pipeline-tests:\n    needs: \[unit, functional\]\n    if: always\(\)\n/m)
    assert.match(template, /^  performance:[\s\S]*?^      PERFORMANCE_FACTOR: 2$/m)
  })

  test("the check passes only when each bucket it goes by has passed", () => {
    const command = template.match(/^      - run: (for .+)$/m)?.[1] ?? "exit 9"
    const ends = (results: string) => spawnSync("bash", ["-ec", command], { env: { PATH: process.env.PATH, RESULTS: results } }).status
    assert.match(template, /^      RESULTS: \$\{\{ join\(needs\.\*\.result, ' '\) \}\}$/m)
    assert.equal(ends("success success"), 0)
    for (const results of ["success failure", "failure success", "cancelled", "skipped success"]) assert.equal(ends(results), 1, results)
  })

  test("setup leaves out the job of an empty bucket", () => {
    assert.match(section(testRun, "Bring it"), /bucket without tests[^\n]*no job[^\n]*`needs:`/)
    assert.match(testRun, /\.\.\/\.\.\/references\/test-buckets\.md/)
  })

  test("may only read the repo, holds no access data, and ends by itself", () => {
    assert.match(template, /^permissions:\n  contents: read$/m)
    assert.doesNotMatch(template, /secrets\./)
    assert.equal(template.match(/^    timeout-minutes: \d+$/gm)?.length, 4)
  })

  test("holds the line that names a test left out, in the form the script reads", () => {
    assert.match(template, /^# left out: <.+> — <.+>$/m)
    assert.doesNotMatch(template, /\t/)
  })
})

describe("setup brings the test run", () => {
  test("the offer looks at each repo, explains both choices and saves an own test run without a change", () => {
    const offer = section(testRun, "The offer")
    assert.match(offer, /test-run\.ts look /)
    assert.match(offer, /private[^\n]*no lock/)
    assert.match(offer, /all tests[^\n]*every merge request[^\n]*base branch/)
    assert.match(offer, /run=own checks=/)
    assert.match(offer, /nothing to run yet/)
    assert.match(offer, /no command[^\n]*one line/i)
  })

  test("the overview names what the one yes covers", () => {
    const covers = section(testRun, "The offer").split("**The yes covers**")[1] ?? ""
    for (const words of ["merge request", "pushes until its first run has passed", "real reason", "the lock", "no other merge request can be merged"]) assert.ok(covers.includes(words), words)
  })

  test("bringing it saves the choice, works in a worktree, waits for the run and then sets the lock", () => {
    const bring = section(testRun, "Bring it")
    const steps = ["test-run.ts choose", "`product-pipeline/test-run`", "git push", "gh pr create", "--wait", "test-run.ts lock on", "git worktree remove"]
    for (const [i, words] of steps.entries()) assert.ok(bring.indexOf(words) > (i ? bring.indexOf(steps[i - 1]) : -1), words)
    assert.match(bring, /yes of its own/)
    assert.match(bring, /What worked stays/)
  })

  test("only what the PM's computer has leaves a test out, and the PM hears which", () => {
    const left = section(testRun, "Left out")
    assert.match(left, /# left out: /)
    assert.match(left, /GITHUB_ACTIONS/)
    assert.match(left, /database with test data[^\n]*no reason/)
    assert.match(left, /[Nn]ame each[^\n]*before the PM merges/)
    assert.match(left, /correct[^\n]*yes to its push/)
    assert.match(left, /every other failure is a real one/)
  })

  test("turning it off takes the lock away first and leaves the repo's own test run alone", () => {
    const off = section(testRun, "Turn on or off")
    const steps = ["test-run.ts lock off", "gh pr create", "run=declined"]
    for (const [i, words] of steps.entries()) assert.ok(off.indexOf(words) > (i ? off.indexOf(steps[i - 1]) : -1), words)
    assert.match(off, /did not bring[^\n]*never removed/)
  })
})

describe("setup's steps know the test run", () => {
  test("it is offered in the overview, not as a question", () => {
    assert.match(part("### 1. Explore", "### 2. Ask"), /"The offer" in \[the test run\]\(\.\/test-run\.md\)/)
    assert.doesNotMatch(part("### 2. Ask", "### 3. Show the overview"), /test run/i)
    const overview = part("### 3. Show the overview", "### 4. Write")
    assert.match(overview, /test run in GitHub/)
    assert.match(overview, /nothing is written, pushed or set in GitHub/)
  })

  test("it is brought after the files are written", () => {
    const write = part("### 4. Write", "### 5. Offer the entries")
    assert.ok(write.indexOf('"Bring it"') > write.indexOf("workspace-files.mjs checksums"))
  })

  test("a later run asks only where nothing was decided, and sets a lock that was missed", () => {
    const later = part("## A later run", "### One change")
    assert.match(later, /Ask nothing about[^\n]*test run[^\n]*lock/)
    assert.match(later, /test run in GitHub or the lock waits for your decision/)
    assert.match(later, /test-run\.ts lock on/)
    assert.match(part("### One change", "## Red Flags"), /"turn off the test run"[^\n]*"Turn on or off"/)
  })

  test("setup commits only on branches of its own", () => {
    assert.match(part("### 7. Done", "## A repo in a folder outside"), /commits only[^\n]*test run/)
  })
})
