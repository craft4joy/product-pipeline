import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const read = (path: string): string => (existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), "utf8") : "")
const section = (text: string, title: string): string => text.split(`\n## ${title}\n`)[1]?.split("\n## ")[0] ?? ""
const reference = read("references/feature-constitution.md")
const domain = read("references/domain.md")
const modeling = read("skills/domain-modeling/SKILL.md")

describe("the domain rules", () => {
  const before = section(domain, "Before exploring, read these")
  const counts = section(domain, "What counts")

  test("one command reads every level, in a feature and in a build", () => {
    assert.match(before, /scripts\/constitution\.ts read <workspace> --feature <feature folder>/)
    assert.match(before, /build[^\n]*`--product <worktree>`/)
  })

  test("each step reads the constitution parts it needs", () => {
    const row = (start: string) => before.split("\n").find((line) => line.startsWith(`| ${start}`)) ?? ""
    const ALWAYS = "core-principles,interaction-principles,glossary"
    assert.ok(row("Capability map").includes(`\`${ALWAYS},spec-template\``))
    assert.match(row("Capability map"), /`,design-system` when the feature changes something the user sees/)
    assert.match(row("Spec generation"), /AI review[^|]*proposes, adds or changes an entry \| `all`/)
    assert.ok(row("Plan, build").includes(`\`${ALWAYS},design-system,coding-standards,workflow\``))
    assert.ok(row("Release").includes(`\`${ALWAYS},workflow\``))
    assert.match(row("Every other step"), /leave `--parts` out/)
  })

  test("the more specific level counts, and what is missing is passed over in silence", () => {
    assert.match(counts, /feature over product, product over global/)
    assert.match(counts, /`removed:`[^\n]*no longer holds/)
    assert.match(domain, /missing constitution part or level[^\n]*silence/)
  })

  test("an entry of another open feature is named once, only when it matters, and copied when the PM follows it", () => {
    assert.match(counts, /Other open features[^\n]*does not count/)
    assert.match(counts, /matters for what is planned[^\n]*one line[^\n]*not merged yet/)
    assert.match(counts, /feature-constitution\.ts told <feature folder> <other feature ID> '<name>'/)
    assert.match(counts, /follows it: copy the entry into this feature's constitution/)
  })

  test("what changed below the feature is shown first, with both texts", () => {
    assert.match(counts, /Changed below you[^\n]*first[^\n]*both texts/)
  })

  test("an assumption names the entry and its level", () => {
    assert.match(section(domain, "Use what is known"), /"from the global core principle …"/)
  })

  test("the two files the command does not print are named", () => {
    assert.match(before, /`REJECTED\.md`[^\n]*before you propose an entry/)
    assert.match(before, /`EXCEPTIONS\.md`[^\n]*before you judge code/)
  })
})

describe("terms", () => {
  test("a confirmed term goes into the feature folder at once, also without a docs home", () => {
    assert.match(section(domain, "Use the glossary's vocabulary"), /only after the PM confirms it, and then right away: into the feature constitution/)
    assert.match(modeling, /When the PM confirms a term, write it into the feature folder right there/)
    assert.match(modeling, /`constitution\/product\/GLOSSARY\.md`[^\n]*`constitution\/global\/GLOSSARY\.md`/)
    assert.match(reference, /`<script>` is `node <plugin>\/scripts\/feature-constitution\.ts`/)
    assert.match(section(reference, "Save"), /never collected for later/)
    assert.match(section(reference, "Save"), /`<script> note <feature folder> <normal folder>[^\n]*\n[^\n]*without a docs home[^\n]*leave/i)
  })

  test("no step writes a term or an entry into the normal folder; only onboarding does, and the PM commits", () => {
    assert.match(domain, /never into the normal folder of the repo/)
    assert.match(modeling, /onboarding[^\n]*`docs\/constitution\/GLOSSARY\.md`/i)
    assert.match(read("skills/onboard-docs/SKILL.md"), /confirmed term goes straight into `docs\/constitution\/GLOSSARY\.md`[^\n]*the PM commits both/)
  })

  test("outside a feature a term or an entry is not saved but offered as an idea", () => {
    assert.match(domain, /new, changed or removed term or entry needs a feature\. Outside one, say so and offer to note it as an idea/)
  })

  test("no text names the old places", () => {
    for (const text of [domain, modeling, reference, read("skills/domain-modeling/GLOSSARY-FORMAT.md"), read("skills/onboard-docs/SKILL.md")])
      assert.doesNotMatch(text, /terms\.md|docs\/GLOSSARY|docs\/rules|knowledge-record/)
  })
})

test("both reviewers and the test engineer know what counts in the constitution they get", () => {
  for (const agent of ["builder-check", "spec-reviewer", "test-engineer"])
    assert.match(read(`agents/${agent}.md`), /constitution[^\n]*`\(overruled by …\)`[^\n]*`\(removed by the feature\)`[^\n]*`# Changed below you`[^\n]*`# Other open features`[^\n]*does not count/, agent)
})

describe("the feature constitution", () => {
  test("two folders, by the level an entry is meant for", () => {
    assert.match(section(reference, "The files"), /`constitution\/product\/`/)
    assert.match(section(reference, "The files"), /`constitution\/global\/`/)
    assert.match(reference.split("\n### Exceptions\n")[1] ?? "", /place in the code[^\n]*`constitution\/product\/EXCEPTIONS\.md`/)
  })

  test("taking back a change is no removal, so that following the global entry never deletes it", () => {
    assert.match(section(domain, "What counts"), /Changed below you[^\n]*"Taking back a change" in `references\/feature-constitution\.md`/)
    const back = reference.split("\n### Taking back a change\n")[1]?.split("\n## ")[0] ?? ""
    assert.match(back, /No branch holds it[^\n]*take it out of the file, without a `removed:` line/)
    assert.match(back, /base branch[^\n]*its text[^\n]*none, a `removed:` line/)
    assert.match(back, /`constitution\/global\/`[^\n]*`write-global` again[^\n]*then take it out of the file/)
    assert.match(back, /edited the entry on the branch[^\n]*"Conflict"/)
    assert.match(back, /pushed before[^\n]*the withdrawal is the yes[^\n]*not pushed[^\n]*push nothing/i)
    assert.match(back, /nothing is left on the branch[^\n]*close its merge request/i)
    assert.match(back, /follow the global entry[^\n]*`removed:`[^\n]*never the product's text/)
    assert.match(back, /brought forward[^\n]*name that branch and its merge request/)
    assert.match(back, /merged[^\n]*stays in force for all products[^\n]*yes/)
    assert.match(section(reference, "Save"), /`removed:`[^\n]*`constitution\/global\/`[^\n]*for all products/)
  })

  test("on a conflict the AI joins both changes and asks only when they contradict each other", () => {
    const conflict = section(reference, "Conflict")
    assert.match(conflict, /Join both changes in the feature folder/)
    assert.match(conflict, /--joined '<name>'/)
    assert.match(conflict, /contradict each other: ask the PM first[^\n]*nothing is written before the answer/)
    assert.match(conflict, /`ask again:`[^\n]*keep both/)
  })

  test("only the build, a round of changes and the check write onto the branch, and a kept pair is asked about there", () => {
    assert.match(section(reference, "Write onto the branch"), /Only the start of a build, a round of changes and the docs tree check/)
    assert.match(section(reference, "Write onto the branch"), /write <feature folder> <worktree> --product <normal folder>/)
  })

  test("bringing forward: a branch of its own, pushed with a merge request", () => {
    const forward = section(reference, "Bring forward")
    assert.match(forward, /forward <feature folder> <repo folder> '<name>' --level product\|global/)
    assert.match(forward, /without a docs home[^\n]*can't be brought forward yet/i)
    assert.match(forward, /second time/)
  })

  test("entries for all products go with the push, by one yes", () => {
    const global = section(reference, "Entries for all products")
    assert.match(global, /write-global <feature folder> <folder of the global constitution>/)
    assert.match(global, /one yes[^\n]*both/)
  })

  test("nothing to write is not always merged", () => {
    assert.match(section(reference, "Push such a branch"), /`Nothing to write\.` without a `branch:` line[^\n]*brought forward[^\n]*still waits/)
  })

  test("a branch of its own: no remote and a failed push leave it, and nothing is forced", () => {
    const push = section(reference, "Push such a branch")
    assert.match(push, /merge request/)
    assert.match(push, /`remote: none`[^\n]*merge by hand/)
    assert.match(push, /push fails[^\n]*branch and why[^\n]*[Ff]orce nothing[^\n]*stays in the feature folder/)
  })
})

test("only the build and the release commit, with five exceptions", () => {
  const commits = section(read("references/hand-off.md"), "Who commits")
  const exceptions = commits.split("- Five exceptions:\n")[1]?.split("\n- ")[0].split("\n") ?? []
  assert.equal(exceptions.length, 5)
  assert.match(exceptions[0], /[Bb]ringing an entry forward[^\n]*branch of its own/)
  assert.match(exceptions[1], /missing tests[^\n]*branch of its own/)
  assert.match(exceptions[2], /`setup`[^\n]*migrates[^\n]*moves entries up[^\n]*brings or removes the test run[^\n]*branch of its own/)
  assert.match(exceptions[3], /fix of a failed run/)
  assert.match(exceptions[4], /merge request up to date/)
  assert.match(commits, /release only what the docs tree check wrote[^\n]*product constitution/)
  assert.match(commits, /branch of the global constitution/)
})

test("entries for all products are put on their branch with the push and at every release", () => {
  assert.match(section(reference, "Entries for all products"), /with the feature's push, and again at every release/)
})
