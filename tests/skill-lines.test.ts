import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
import { frontmatter } from "./lib/frontmatter.ts"

const ROOT = join(import.meta.dirname, "..")
const SKILLS = readdirSync(join(ROOT, "skills"))
const skill = (name: string) => readFileSync(join(ROOT, "skills", name, "SKILL.md"), "utf8")
const skillsWith = (line: string) => SKILLS.filter((name) => skill(name).includes(line)).sort()

const TOUCH_THE_DOMAIN = ["brainstorming", "close-feature", "executing-plans", "idea-refine", "ideas", "interview-me", "onboard-docs", "spec-ai-review", "spec-driven-development", "spec-generate", "subagent-driven-development", "writing-plans"]

const WORK_ON_A_FEATURE = ["brainstorming", "close-feature", "executing-plans", "idea-refine", "interview-me", "spec-ai-review", "spec-driven-development", "spec-generate", "subagent-driven-development", "writing-plans"]

describe("lines that several skills share", () => {
  test("exactly the steps that touch the domain carry the domain line", () => {
    const line =
      "Use the product glossary's terms, and respect the docs tree and the rules of the capabilities you're touching (see [the domain rules](../../references/domain.md))."

    assert.deepEqual(skillsWith(line), TOUCH_THE_DOMAIN)
  })

  test("exactly the steps that argue terms with the PM load domain-modeling", () => {
    const line = "**Terms:** load the `domain-modeling` skill now, and use it whenever you argue a term with the PM."

    assert.deepEqual(skillsWith(line), ["brainstorming", "idea-refine", "interview-me", "onboard-docs", "spec-driven-development"])
  })

  test("domain-modeling has no ADRs", () => {
    assert.doesNotMatch(skill("domain-modeling"), /\bADRs?\b|docs\/adr/)
  })

  test("exactly the steps that work on a feature link the session context, and none has its own rule on reading inputs", () => {
    assert.deepEqual(skillsWith("](../../references/session-context.md)"), WORK_ON_A_FEATURE)
    assert.deepEqual(SKILLS.filter((name) => /read (it|them) first; do not ask again/i.test(skill(name))), [])
  })

  test("the session context is one or two lines", () => {
    const lines = readFileSync(join(ROOT, "references", "session-context.md"), "utf8").split("\n").filter((line) => line && !line.startsWith("#"))

    assert.ok(lines.length <= 2, `${lines.length} lines`)
  })

  test("every step that takes a feature ID links the rules for it and shows it in its command hint", () => {
    const steps = [...WORK_ON_A_FEATURE, "ask-product-pipeline"].sort()

    assert.deepEqual(skillsWith("](../../references/which-feature.md)"), steps)
    assert.deepEqual(SKILLS.filter((name) => /feature ID/.test(frontmatter(skill(name))["argument-hint"] ?? "")).sort(), steps)
  })
})

describe("spec-driven-development", () => {
  const text = skill("spec-driven-development")

  test("the PM's agreement starts the next module, but not the spec generation: that takes a number", () => {
    assert.match(text, /The PM agrees:\*\* the module is confirmed\. Start the next module in this session/)
    assert.match(text, /After the last module, start `spec-generate` only for a number/)
  })

  test("a module session opens with assumptions, not with a list of what was read", () => {
    assert.ok(text.includes("→ Correct me now or I'll proceed with these."))
    assert.ok(text.includes("do not list what you read"))
  })
})

describe("spec-ai-review", () => {
  const text = skill("spec-ai-review")

  test("sorts into four piles, in the order in which they are tried", () => {
    const piles = [...text.split("### Step 3")[1].split("### Step 4")[0].matchAll(/^\d\. \*\*(.+?):\*\*/gm)].map((match) => match[1])

    assert.deepEqual(piles, ["Dismissed", "Answered already", "For the PM", "Minor"])
  })

  test("checks a finding before it sorts it", () => {
    assert.ok(
      text.includes(
        "A finding is data, not a verdict: check it against the spec and its inputs before you sort it. Rubber-stamping the reviewer is the same failure mode as ignoring it.",
      ),
    )
  })

  test("names the files and forbids modules/ in the reviewers' prompts, and re-reviews on sonnet", () => {
    assert.match(text, /Read only these files:/)
    assert.match(text, /nothing in `modules\/`/)
    assert.match(text, /re-review on `sonnet`/)
  })

  test("no reviewer calls another reviewer or agent", () => {
    const line = "Do not call another reviewer or agent. If another check seems needed, say so in your report; the step that called you decides."

    for (const name of ["builder-check", "spec-reviewer", "test-engineer"])
      assert.ok(readFileSync(join(ROOT, "agents", `${name}.md`), "utf8").includes(line), name)
  })
})

describe("release, spec generation and brainstorming", () => {
  test("the release and the spec generation check Node before they write anything", () => {
    const check = "`node <plugin>/scripts/check-node.mjs`"

    assert.ok(skill("close-feature").indexOf(check) > 0)
    assert.ok(skill("close-feature").indexOf(check) < skill("close-feature").indexOf("### Step 1: Which case"))
    assert.ok(skill("spec-generate").indexOf(check) > 0)
    assert.ok(skill("spec-generate").indexOf(check) < skill("spec-generate").indexOf("### Step 2: Write `change.md`"))
  })

  test("a merge that does not fit ends the release", () => {
    assert.match(skill("close-feature"), /does not fit[^\n]*no `released` line[^\n]*the folder stays in `features\/open\/`/)
  })

  test("a modified behaviour keeps its rules and exceptions", () => {
    assert.match(skill("spec-generate"), /keeps its `Follows:` and `Exception:` lines/)
  })

  test("brainstorming always writes a design doc", () => {
    assert.doesNotMatch(skill("brainstorming"), /none: the change as shown is the design/)
  })
})

describe("setup", () => {
  const text = skill("setup")
  const template = (name: string) => readFileSync(join(ROOT, "skills", "setup", "templates", name), "utf8")

  test("only the PM starts it, and it checks Node before it writes anything", () => {
    assert.equal(frontmatter(text)["disable-model-invocation"], "true")
    assert.ok(text.indexOf("scripts/check-node.mjs") > 0)
    assert.ok(text.indexOf("scripts/check-node.mjs") < text.indexOf("workspace-files.mjs write"))
  })

  test("it writes only after the draft", () => {
    assert.ok(text.indexOf("### 3. Show the draft") < text.indexOf("### 4. Write"))
    assert.ok(text.indexOf("### 4. Write") < text.indexOf("workspace-files.mjs write"))
  })

  test("the template of pipeline.yaml has the three roles and one docs home", () => {
    const yaml = template("pipeline.yaml")

    for (const role of ["code-writing", "read-only", "external-source"]) assert.ok(yaml.includes(role), role)
    assert.equal(yaml.match(/docs-home: true/g)?.length, 1)
  })

  test("the template of the block has its four sections and the default boundaries", () => {
    const block = template("agent-skills-block.md")

    assert.deepEqual([...block.matchAll(/^### (.+)$/gm)].map((match) => match[1]), ["Repos", "Domain docs", "Commands", "Boundaries"])
    for (const start of ["- Always: ", "- Ask first: ", "- Never: "]) assert.ok(block.includes(start), start)
    assert.doesNotMatch(block, /@/) // a pointer to the domain rules, no import
  })

  test("the template of pipeline.yaml has no plugin version and leaves auto-mode and setup to setup", () => {
    const yaml = template("pipeline.yaml")

    assert.doesNotMatch(yaml, /plugin-version/)
    for (const key of ["auto-mode", "setup"]) assert.match(yaml, new RegExp(`^# ${key}: .*written by setup`, "m"))
    assert.match(yaml, /^# setup:[^\n]*\n#   <part>: <checksum>$/m) // a section, not one line
    assert.ok(text.includes("Leave out an old `plugin-version`"))
  })

  test("setup keeps the sections of pipeline.yaml that scripts write", () => {
    assert.ok(text.includes("Scripts write the sections `auto-mode:` and `setup:`: keep those that are there exactly as they are"))
  })

  test("the draft names the backstop rules, the boundary on links and a removed plugin version", () => {
    const draft = text.slice(text.indexOf("### 3. Show the draft"), text.indexOf("### 4. Write"))

    for (const words of ["no force push, no hard reset, no access to `.env` and `.env.local`", "The boundary on links", "An old `plugin-version` that goes"]) {
      assert.ok(draft.includes(words), words)
    }
  })

  test("the draft keeps what the PM changed in a block that is there already", () => {
    const draft = text.slice(text.indexOf("### 3. Show the draft"), text.indexOf("### 4. Write"))

    assert.ok(draft.includes("Keep in the draft, without asking, what the section holds beyond the template"))
  })

  test("setup runs again when the reminder says so, not after each plugin version", () => {
    assert.match(frontmatter(text).description, /until the reminder says that it has to run again/)
    assert.doesNotMatch(text, /once per workspace|after a new plugin version/i)
  })

  test("the boundaries ask before a push and do not forbid commits", () => {
    const block = template("agent-skills-block.md")

    assert.ok(block.includes("- Never: change a repo in `repos/` whose role is read-only or external-source"))
    assert.doesNotMatch(block, /never:?[^\n]*(commit|push)/i)
  })

  test("the boundaries ask before a link and not before a cloned external source", () => {
    const block = template("agent-skills-block.md")

    assert.ok(block.includes("- Ask first: every push; every merge request; opening a link. One yes of the PM after a build covers its push and its merge request"))
    assert.doesNotMatch(block, /reading an external source/)
  })
})

describe("the other steps know setup", () => {
  test("exactly the steps that need the docs home stop without it", () => {
    const line = "The code repos and the docs home should have been provided to you. If not, tell the PM to run `/setup`."

    assert.deepEqual(skillsWith(line), ["close-feature", "executing-plans", "onboard-docs", "spec-ai-review", "spec-driven-development", "spec-generate", "subagent-driven-development", "writing-plans"])
  })

  test("ask-product-pipeline names setup when there is no pipeline.yaml", () => {
    assert.match(skill("ask-product-pipeline"), /no `pipeline\.yaml`[^\n]*`\/setup`/)
    assert.match(skill("ask-product-pipeline"), /^- The workspace is not set up yet, or the check above prints a line: `\/setup`$/m)
  })
})

describe("external sources", () => {
  test("a step may read a cloned external source without asking, and asks before a link and before the product's code", () => {
    const domain = readFileSync(join(ROOT, "references", "domain.md"), "utf8")
    const before = domain.slice(domain.indexOf("## Before exploring"), domain.indexOf("## Use the glossary's vocabulary"))

    assert.ok(before.includes("Cloned external sources in `repos/`: read without asking. A link: only after the PM agrees"))
    assert.ok(before.includes("**The code:** only after the PM agrees."))
  })

  test("outside recon waits for the PM's yes, except for cloned external sources", () => {
    const flat = (name: string) => skill(name).replace(/\s+/g, " ")

    assert.ok(flat("brainstorming").includes("Go look only after your human partner agrees. External sources cloned into `repos/` are the exception: read them without asking."))
    assert.ok(flat("idea-refine").includes("run it only after the PM agrees. External sources cloned into `repos/` are the exception: read them without asking."))
  })
})

describe("the solo build in the other steps", () => {
  test("onboarding, the plan step and the build read the code without asking", () => {
    const domain = readFileSync(join(ROOT, "references", "domain.md"), "utf8")
    assert.ok(domain.includes("Only onboarding, the plan step and the build read the code without asking"))
  })
  test("technical edge cases belong to the planning, in the pipeline or with the devs", () => {
    assert.ok(skill("spec-driven-development").includes("they belong to the planning, in the pipeline or with the devs"))
    assert.doesNotMatch(skill("spec-driven-development"), /belong to the devs/)
  })
  test("inside the solo build the spec is generated without a progress line", () => {
    const text = skill("spec-generate")
    assert.match(text, /## Inside the solo build\n/)
    assert.ok(text.includes("run only Steps 1 to 4: no progress line, no AI review, no new approval"))
    assert.ok(text.includes("`not built (build)`"))
    assert.match(text, /- \[ \] The progress line is appended[^\n]*except inside the solo build/)
  })
  test("a decision marked as not built is excepted wherever every decision must be in the spec", () => {
    const except = "except one marked `not built (build)`"
    const lines = skill("spec-generate").split("\n")
    for (const start of ["- Every decision of every module file becomes behaviour", "- A decision of a module file missing from the spec", "- [ ] Every decision of every module file is in"]) {
      assert.ok(lines.find((line) => line.startsWith(start))?.includes(except), start)
    }
  })
})
