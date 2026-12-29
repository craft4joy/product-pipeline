// Points where two texts of the way from the spec to the check have to fit together.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"

const read = (path: string): string => readFileSync(join(import.meta.dirname, "..", path), "utf8")
const section = (text: string, title: string): string => text.split(new RegExp(`\\n##+ ${title}\\n`))[1]?.split(/\n##+ /)[0] ?? ""
const generate = read("skills/spec-generate/SKILL.md")
const build = read("references/build-check.md")
const solo = read("references/solo-build.md")
const checking = read("references/spec-check.md")
const domain = read("references/domain.md")
const buckets = read("references/test-buckets.md")

describe("the list of tests", () => {
  const tests = section(generate, "Step 5: The tests")
  test("a test the PM calls wrong is written again although the spec stays", () => assert.match(tests, /wrong[^\n]*module file[^\n]*--again/))
  test("a vague time or amount is a question", () => assert.match(tests, /"after a while"[^\n]*question/))
  test("what the PM ignored is not asked again after a generation", () => assert.match(section(generate, "Step 6: Hand off"), /Else, with open questions[^\n]*ignored/))
  test("nor in the plan step, also when only the module file says so", () => assert.match(section(read("skills/writing-plans/SKILL.md"), "Gaps in the Spec"), /ignored by the PM`[^\n]*module file/))
})

describe("the check", () => {
  test("a wrong branch is recognised for every kind of change", () => assert.match(read("skills/spec-test/SKILL.md"), /added, changed or removed behaviours/))
  test("the PM is not asked what the constitution answers, and always decides a gap", () => {
    const reads = section(checking, "What the PM reads")
    assert.match(reads, /constitution[^\n]*assumption/)
    assert.match(reads, /clear favourite[^\n]*Calls that matter most/)
    assert.match(reads, /gap is always the PM's/)
  })
  test("the check of a dev team's build looks at a waiting test", () => {
    assert.match(section(read("skills/spec-test/SKILL.md"), "The build of a dev team"), /`Waiting test:`[^\n]*gap/)
    assert.match(section(read("skills/close-feature/SKILL.md"), "Step 6: Message"), /`Waiting test:`/)
  })
  test("a round of changes gives new verdicts to what it changed or affected", () => assert.match(section(build, "The check"), /round of changes[^\n]*--again[^\n]*`to judge again:`/))
  test("a check that was cut off before the proof does the proof", () => {
    assert.match(section(build, "The check"), /`Proof done: <repo>`/)
    assert.match(section(build, "The check"), /Cut off[^\n]*`Proof done:`[^\n]*point 4/)
  })
  test("a builder gets the spec with its tests, and knows the buckets", () => {
    assert.match(section(solo, "The check against the spec"), /implementer gets[^\n]*`spec\.md` and `tests\.md`/)
    const dispatch = read("skills/subagent-driven-development/SKILL.md").split("- **Constitution:** the dispatch also")[0].split("- **Task brief:**").at(-1)!
    for (const name of ["`spec.md`", "`tests.md`", "`references/test-buckets.md`"]) assert.ok(dispatch.includes(name), name)
    assert.match(read("skills/subagent-driven-development/implementer-prompt.md"), /test-buckets\.md/)
  })
  test("after a restart the tests a computer can run are finished first", () => assert.match(section(build, "The check"), /Cut off[^\n]*`Proof done:`[^\n]*point 3[^\n]*point 4/))
  test("an overruled test is not made runnable", () => assert.match(section(build, "The check"), /`overruled`[^\n]*`checks\/decisions\.md`/))
  test("a decision of the build takes its question out of the module file", () => assert.match(section(solo, "The spec follows the build"), /Decisions of the build:[\s\S]*open question[^\n]*take that one out[\s\S]*What was not built/))
})

test("a constitution entry a user can notice is tested where it shows", () => assert.match(section(read("references/test-list.md"), "What gets a test"), /constitution entry[^\n]*user can notice[^\n]*behaviour/))
test("a test that measures time is a performance test, also from before and on no list", () => {
  assert.match(buckets, /`performance`[^\n]*measures/)
  assert.match(section(buckets, "A repo with tests from before"), /measures time[^\n]*`performance`/)
})

describe("what the last review found", () => {
  const steps = section(build, "The check")
  test("each save names the same choice as its todo", () => {
    assert.match(steps, /todo … --touched <file>[^\n]*save … --touched <file>/)
    assert.match(steps, /A gap that a functional test found[^\n]*--only "<its ID>"/)
    assert.match(section(solo, "The last review"), /--touched <file>[^\n]*`save` with the same/)
  })
  test("the PM's decision in an own build writes no progress line", () => assert.match(section(build, "The PM decides an open gap"), /[Nn]o progress line/))
  test("a round of changes has a proof of its own, and judges nothing it did not touch", () => {
    assert.match(steps, /`Proof done: <repo>, round <n>`/)
    assert.match(steps, /In a round of changes[^\n]*--touched <file> --only/)
    assert.match(section(solo, "The last review"), /round of changes[^\n]*--only/)
  })
  test("a feature without a commit gets verdicts on its criteria all the same", () => assert.match(section(solo, "The check against the spec"), /No repo has one[^\n]*criteria[^\n]*verdict/))
  test("the limit in the line of a performance test is the one that holds there", () => assert.match(buckets, /multiplied limit/))
})

describe("what the PM decided about the last gaps", () => {
  test("devs hear of a new list on every way that writes it, said in one place", () => {
    assert.match(section(generate, "Step 5: The tests"), /list changed[^\n]*`open questions ignored`[^\n]*devs who have the old list need the new one[^\n]*every way/)
    for (const path of ["skills/spec-ai-review/SKILL.md", "references/spec-check.md"]) assert.doesNotMatch(read(path), /devs[^\n]*need the new/)
  })
  test("every kind of test can be corrected", () => assert.match(section(generate, "Step 5: The tests"), /--again[^\n]*criterion alone[^\n]*left out/))
  test("a builder leaves the functional tests alone, and the spec decides about its own", () => {
    const prompt = read("skills/subagent-driven-development/implementer-prompt.md").replace(/\s+/g, " ")
    assert.match(prompt, /spec decides[^.]*fits the spec[^.]*code/)
    assert.match(prompt, /functional or performance test[^.]*starts with a test ID[^.]*report/)
  })
  test("a round of changes asks nothing the test engineer finds, also not in its plan step", () => {
    assert.match(section(generate, "Inside the solo build"), /In the plan step[^\n]*except in a round of changes/)
    assert.match(section(read("skills/writing-plans/SKILL.md"), "In a round of changes"), /test engineer[^\n]*not asked/)
  })
  test("a builder changes only the tests its behaviour needs, and reports only a wrong one", () => {
    const prompt = read("skills/subagent-driven-development/implementer-prompt.md").replace(/\s+/g, " ")
    assert.match(prompt, /Before you write the code[^.]*tests[^.]*changed behaviour needs, and no others\. This needs no report/)
  })
  test("the message after a round names the tests left out of GitHub", () => assert.match(read("references/changes-after-the-build.md"), /In place of the closing message[^\n]*`Left out:`/))
})

describe("the buckets", () => {
  const [everywhere, inGitHub] = section(solo, "Tests").split("In a repo whose test run is")
  test("tests are sorted in every repo, with or without a run in GitHub", () => {
    assert.match(everywhere, /outside the buckets/)
    assert.doesNotMatch(inGitHub, /outside the buckets/)
  })
  test("the first test of a bucket brings its job", () => {
    assert.match(buckets, /first test of a bucket[^\n]*job[^\n]*workflow file/)
    assert.match(section(build, "The check"), /first[^\n]*bucket[^\n]*job/)
  })
  test("the closing message names results in GitHub only where the pipeline brought the run", () => assert.match(read("skills/finishing-a-development-branch/SKILL.md"), /Tests sorted:[^\n]*`taken`[^\n]*GitHub/))
  test("tests a build left out count also in a repo with a run of its own", () => assert.match(read("references/test-run.md"), /`left out:` lines[^\n]*`own`[^\n]*`Left out:`/))
})

describe("an ordinary request", () => {
  test("nobody edits the docs tree by hand", () => assert.match(domain, /docs tree[^\n]*by hand[^\n]*feature/))
  test("the question what the checks cost leads to the file", () => {
    assert.match(domain, /cost[^\n]*references\/check-costs\.md/)
    assert.match(read("skills/ask-product-pipeline/SKILL.md"), /cost[^\n]*\(\.\.\/\.\.\/references\/check-costs\.md\)/)
  })
})

describe("what the build had decided", () => {
  test("an approved spec nobody has started on gets its two ways named, not a check", () => assert.match(section(read("skills/spec-test/SKILL.md"), "The build of a dev team"), /`spec reviewed`[^\n]*`open questions ignored`[^\n]*do not say that devs[^\n]*plan step[^\n]*handing[^\n]*delivered[^\n]*Ask[^\n]*stop/))
  test("the spec may change in a build that still has to write its list", () => assert.match(section(solo, "During the build"), /stay unchanged until the last review has ended[^\n]*exception[^\n]*lists of tests/))
  test("something the PM wants gone gets its test at once", () => assert.match(section(checking, "The PM decides"), /beyond the spec that has to go[^\n]*generate[^\n]*spec and its tests/))
  test("where nobody can tell whether another test broke, the PM gets the link", () => assert.match(read("references/test-run.md"), /`perhaps more:`[^\n]*another performance test[^\n]*link/))
  test("a performance test that broke is named as broken, not as slow", () => assert.match(section(read("references/test-run.md"), "What the PM reads"), /`performance: <another end>`[^\n]*broke[^\n]*not[^\n]*slow[^\n]*link/))
})
