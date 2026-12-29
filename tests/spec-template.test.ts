import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const read = (path: string): string => (existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), "utf8") : "")
/** The text under a heading, up to the next one of its level or above. Headings in a code block are no headings. */
function section(text: string, heading: string): string {
  const level = heading.indexOf(" ")
  let inCode = false
  let isIn = false
  return text.split("\n").filter((line) => {
    if (line.startsWith("```")) inCode = !inCode
    const marks = !inCode && line.match(/^(#+) /)
    if (marks && marks[1].length <= level) {
      isIn = line.startsWith(heading)
      return false
    }
    return isIn
  }).join("\n")
}

describe("the capability map and the module sessions", () => {
  const text = read("skills/spec-driven-development/SKILL.md")
  const line = text.split("\n").find((line) => line.startsWith("- **Spec template:**")) ?? ""

  test("what the template asks for is settled in the session of its module, for the whole feature in the last one", () => {
    assert.match(line, /session of the module it applies to[^\n]*whole feature[^\n]*last module/)
    assert.match(line, /never invent/)
  })

  test("a condition that does not apply brings no question", () => {
    assert.match(line, /condition does not apply[^\n]*ask nothing/)
  })

  test("an exception names the entry", () => {
    assert.ok(text.includes("ends with ` · Exception: <entry name>: <why>`"))
  })

  test("a module that changes no behaviour says so", () => {
    assert.match(section(text, "### Phase 1"), /`Changes: no behaviour`/)
    assert.match(section(text, "### Phase 0"), /changes no behaviour/)
  })
})

describe("the spec generation", () => {
  const text = read("skills/spec-generate/SKILL.md")
  const inputs = section(text, "### Step 1")
  const change = section(text, "### Step 2")
  const spec = section(text, "### Step 3")
  const template = section(text, "#### With a spec template")
  const check = section(text, "### Step 4")

  test("reads all parts of the constitution", () => {
    assert.match(inputs, /constitution[^\n]*`--parts all`/)
  })

  test("a template shapes only spec.md", () => {
    assert.match(change, /spec template changes nothing in `change\.md`/)
    assert.match(template, /sections[^\n]*order[^\n]*language/)
  })

  test("single wishes of every level stay, and a complete template takes the place of the usual sections", () => {
    assert.match(template, /[Ee]very entry without a mark counts[^\n]*global/)
    assert.match(template, /`Template`[^\n]*in place of the sections above/)
    assert.match(template, /Without[^\n]*`Template`[^\n]*sections above stay/)
  })

  test("a missing one of the four sections goes to the end, and a renamed one keeps its marker", () => {
    assert.match(template, /[Cc]hanged behaviours, acceptance criteria, out of scope and open questions[^\n]*at the end/)
    assert.match(template, /marker[^\n]*constitution-format\.md/)
  })

  test("a condition that does not apply brings no section, and what no input answers is an open question", () => {
    assert.match(template, /condition does not apply[^\n]*no section/)
    assert.match(inputs, /spec template asks for[^\n]*open question/)
  })

  test("the check knows whether a template counts", () => {
    assert.match(check, /check-change\.ts <feature folder> <docs tree folder>`/)
    assert.match(check, /`--template`[^\n]*only when a spec template counts/)
  })

  test("the entries that matter stand in the spec with level and text, only when there are any", () => {
    assert.match(spec, /^## Constitution entries\n- \*\*\[[^\n]*level[^\n]*text/m)
    assert.match(spec, /"Constitution entries"[^\n]*global[^\n]*None[^\n]*leave the section out/)
  })

  test("without a change of behaviour both files say so, and the acceptance criteria stay", () => {
    assert.match(change, /`No behaviour changes\.`/)
    assert.match(spec, /`No behaviour changes\.`[^\n]*acceptance criteria/)
  })

  test("a constitution alignment has its problem and direction from the check, and no rejected alternatives", () => {
    assert.match(inputs, /`constitution-check\.md`/)
    assert.match(spec, /constitution alignment[^\n]*`constitution-check\.md`[^\n]*[Pp]roblem[^\n]*[Dd]irection[^\n]*"Rejected alternatives"[^\n]*`None`/)
  })

  test("the snapshot comes after the check, and not inside the solo build", () => {
    assert.match(section(text, "### Step 6"), /^\s*First[^\n]*`node <plugin>\/scripts\/constitution-check\.ts snapshot <workspace> <feature folder>`/)
    assert.doesNotMatch(check, /snapshot/)
    assert.match(section(text, "## Inside the solo build"), /no snapshot/)
  })
})

describe("the AI review", () => {
  const text = read("skills/spec-ai-review/SKILL.md")
  const AGENTS = ["builder-check", "spec-reviewer"]

  test("the whole constitution is saved in the temp folder and read before the self-review", () => {
    const first = section(text, "### Step 1")
    assert.match(first, /`node <plugin>\/scripts\/constitution\.ts read <workspace> --feature <feature folder> --parts all > <temp folder>\/constitution\.md`/)
    assert.match(first, /[Rr]ead the whole file/)
  })

  test("both reviewers get that file in place of the rules and the glossary", () => {
    const second = section(text, "### Step 2")
    for (const agent of AGENTS)
      assert.match(second.split("\n").find((line) => line.startsWith(`| \`${agent}\``)) ?? "", /`constitution\.md`/, agent)
    assert.doesNotMatch(second, /\brules\b|product glossary|terms\.md/)
  })

  test("the self-review holds the spec against its template, also the conditions", () => {
    const line = read("references/self-review.md").split("\n").find((line) => /^\d+\. \*\*Template:\*\*/.test(line)) ?? ""
    assert.match(line, /sections[^\n]*order[^\n]*language[^\n]*condition/)
    assert.match(line, /single module file/)
  })

  test("the spec-reviewer holds the spec against its template, also the conditions", () => {
    const line = read("agents/spec-reviewer.md").split("\n").find((line) => /^\d+\. \*\*Template:\*\*/.test(line)) ?? ""
    assert.match(line, /sections[^\n]*order[^\n]*language[^\n]*condition/)
  })
})

describe("a spec that does not fit its template", () => {
  const review = read("skills/spec-ai-review/SKILL.md")

  test("a direction the template leaves out is no gap", () => {
    assert.match(read("references/self-review.md"), /\*\*Coverage:\*\*[^\n]*direction of the broad-step result, unless its spec template leaves it out,/)
  })

  test("a spec that does not follow its template is generated again before the reviewers read it", () => {
    assert.match(section(review, "### Step 1"), /or the spec does not follow its template, run Steps 1 to 5 of `spec-generate`/)
    assert.match(section(review, "### Step 5"), /^\s*Run Steps 1 to 5 of `spec-generate` again/)
  })

  test("a finding that goes by a later template is dismissed", () => {
    assert.match(section(review, "### Step 3"), /\*\*Dismissed:\*\*[^\n]*spec template[^\n]*only after the spec was generated/)
  })

  test("the change format names the option of the check for a spec template", () => {
    assert.match(read("references/change-format.md"), /check-change\.ts <feature folder> <docs tree folder>`[^\n]*`--template`[^\n]*spec template counts/)
  })

  test("the line for no change is written only when every module file says so", () => {
    assert.match(section(read("skills/spec-generate/SKILL.md"), "### Step 2"), /When every module file says `Changes: no behaviour`/)
  })
})

test("no text of these steps calls an entry a rule", () => {
  for (const path of ["skills/spec-driven-development/SKILL.md", "skills/spec-generate/SKILL.md", "skills/spec-ai-review/SKILL.md", "agents/builder-check.md", "agents/spec-reviewer.md", "agents/test-engineer.md", "references/self-review.md"]) {
    const text = read(path).replaceAll(/\b(?:domain|spec|hand-off|out-of-scope) rules\b|spec-rules|rules out/g, "").replaceAll("## Rules", "")
    assert.doesNotMatch(text, /\brules?\b|terms\.md|docs\/GLOSSARY/i, path)
  }
})
