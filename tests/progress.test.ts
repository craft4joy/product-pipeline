import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
import { roundIsOpen, stateOf } from "./lib/progress.ts"

const ROOT = join(import.meta.dirname, "..")
const FIXTURES = join(import.meta.dirname, "fixtures", "progress")
const HELPER = readFileSync(join(ROOT, "skills", "ask-product-pipeline", "SKILL.md"), "utf8")
const HAND_OFF = readFileSync(join(ROOT, "references", "hand-off.md"), "utf8")

describe("ask-product-pipeline reads the state from progress.md", () => {
  test("each sample progress file gives the state in its file name", () => {
    for (const name of readdirSync(FIXTURES))
      assert.equal(stateOf(readFileSync(join(FIXTURES, name), "utf8")), Number(name.split("-")[0]), name)
  })

  test("there is a sample for each of the 12 states", () => {
    const states = new Set(readdirSync(FIXTURES).map((name) => Number(name.split("-")[0])))

    assert.deepEqual([...states].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })

  test("the helper's table has the 12 states, numbered", () => {
    const numbers = HELPER.split("\n").flatMap((line) => line.match(/^\| (\d+) \|/)?.[1] ?? [])

    assert.deepEqual(numbers, ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"])
  })

  test("every progress line of the hand-off rules is named in the helper's table", () => {
    const lines = ["intent saved", "broad step done", "capability map written", 'module "…" done', "all modules done", "spec generated, version <n>", "spec reviewed", "answers saved, spec not generated again", "plan written", "build done", "merge request created", "build discarded", "released"]
    for (const line of lines) {
      assert.ok(HAND_OFF.includes(line.replace("…", "<name>")) || HAND_OFF.includes(line.replace(", version <n>", "")), `hand-off.md lacks: ${line}`)
      assert.ok(HELPER.includes(line), `ask-product-pipeline lacks: ${line}`)
    }
  })

  test("states 4 and 6 show the choices of the hand-off rules", () => {
    assert.match(HELPER, /^\| 4 \|.*the first choices/m)
    assert.match(HELPER, /^\| 6 \|.*the second choices/m)
    assert.ok(HELPER.includes('"Choices" in [the hand-off rules](../../references/hand-off.md)'))
    assert.match(HELPER, /A number the PM gives then starts these steps/)
  })

  test("a spec generated after a review is up for approval, a first one for the AI review", () => {
    assert.match(HELPER, /^\| 5 \|.*no `spec reviewed` line before it \| `\/spec-ai-review`/m)
    assert.match(HELPER, /^\| 7 \|.*`spec generated, version <n>` with a `spec reviewed` line before it \| the PM's approval/m)
  })

  test("an idea for later, or not knowing what to do next, leads to `/ideas`", () => {
    assert.match(HELPER, /^- [^\n]*idea for later[^\n]*not know what to do next[^\n]*`\/ideas`/m)
  })

  test("without an open feature the idea backlog is named next to the broad step, only when it holds ideas", () => {
    assert.match(HELPER, /[Nn]o open feature[^\n]*scripts\/ideas\.ts list [^\n]*shows ideas[^\n]*`\/ideas` next to the broad step/)
  })

  test("states 8 to 11 belong to the phase Build", () => {
    for (const n of [8, 9, 10, 11]) assert.match(HELPER, new RegExp(`^\\| ${n} \\| Build \\|`, "m"))
  })

  test("nothing merges a branch locally", () => {
    assert.doesNotMatch(HAND_OFF, /merged locally/)
    assert.doesNotMatch(HELPER, /merged locally/)
  })

  test("a round is open until it is built or not built", () => {
    assert.equal(roundIsOpen("Round 1: open\n"), true)
    assert.equal(roundIsOpen("Round 1: tasks 9–10\n"), true)
    assert.equal(roundIsOpen("Round 1: built\n"), false)
    assert.equal(roundIsOpen("Round 1: built\nRound 2: not built\n"), false)
    assert.equal(roundIsOpen(""), false)
  })

  test("a change that waits for the next round does not open it yet", () => {
    assert.equal(roundIsOpen("## Round 1\nRound 1: built\n\n## Round 2\n- a wish\n"), false)
  })

  test("with an open round the next step is to start the build again, whatever the state", () => {
    assert.match(HELPER, /`wanted-changes\.md`[^\n]*neither `built` nor `not built`[^\n]*start the build again, whatever the state/)
    assert.match(HELPER, /never the approval of the plan/)
  })

  test("the helper reads no other file of the feature than the progress file and the `Round` lines", () => {
    assert.match(HELPER, /^description: .*`Round` lines/m)
    assert.match(HELPER, /Read [^\n]*`progress\.md`[^\n]*`Round` lines[^\n]*`wanted-changes\.md`[^\n]*no other file/)
  })

  test("build done names both ways on", () => {
    assert.match(HELPER, /^\| 9 \|.*start the build again to push or to change something[^|]*`\/close-feature`[^|]*adds the docs tree to the branch before the PM merges/m)
  })

  test("after the devs delivered, or with a release cut off, the release is next", () => {
    assert.match(HELPER, /^\| 7 \|.*after the devs delivered: `\/close-feature`/m)
    assert.match(HELPER, /^\| 12 \|.*`\/close-feature` finishes the cleanup and the move/m)
  })

  test("which skill fits names the way for a change, a discard and merged branches", () => {
    assert.match(HELPER, /^- A change wanted after a build[^\n]*feedback on [^\n]*merge request[^\n]*throw[^\n]*`\/finishing-a-development-branch`/m)
    assert.match(HELPER, /^- [^\n]*branches are merged[^\n]*`\/close-feature`/m)
  })

  test("only the build and the release commit", () => {
    assert.match(HAND_OFF, /Only the build and the release commit/)
    assert.match(HAND_OFF, /release[^\n]*only what the docs tree and rules check wrote/)
  })

  test("the plan's approval starts the build", () => {
    assert.ok(HAND_OFF.includes("From the plan to the build, the PM's approval of the plan is that start."))
  })

  test("the PM's one yes starts all steps of a round", () => {
    assert.match(HAND_OFF, /round of changes[^\n]*PM's one yes[^\n]*start for all[^\n]*steps/)
  })

  test("the release writes `merge request created` too", () => {
    assert.match(HAND_OFF, /^\|[^|]*`close-feature`[^|]*\| `<date> merge request created` \|$/m)
  })

  test("a spec generated again keeps the feature's next step", () => {
    assert.match(HAND_OFF, /spec generated again in the plan step, at the end of the build, in a round of changes, at the release or after a discard[^\n]*keeps the feature's next step/)
  })
})
