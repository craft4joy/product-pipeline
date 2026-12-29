import assert from "node:assert/strict"
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { describe, test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const read = (path: string) => readFileSync(join(ROOT, path), "utf8")

/** Each guide for people, with the one question it answers. */
const GUIDES: Record<string, string> = {
  "getting-started.md": "How do I start?",
  "why-it-is-built-this-way.md": "Why is it built this way?",
  "the-steps-in-detail.md": "What happens in detail?",
  "practices.md": "What is it based on?",
}
const guide = (name: string) => read(join("docs", "guides", name))

const withoutCode = (text: string) => text.replace(/^```[\s\S]*?^```/gm, "").replace(/`[^`\n]*`/g, "")

/** The anchor GitHub gives a heading. */
function anchor(heading: string): string {
  return heading.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-")
}

function anchorsOf(file: string): string[] {
  const text = readFileSync(file, "utf8").replace(/^```[\s\S]*?^```/gm, "")
  return [...text.matchAll(/^#{1,6} (.+)$/gm)].map(([, heading]) => anchor(heading))
}

/** Links to files and headings of the repo that lead nowhere; links to the web are not opened. */
function brokenLinks(file: string): string[] {
  return [...withoutCode(readFileSync(file, "utf8")).matchAll(/\]\(([^)\s]+)\)/g)]
    .map(([, link]) => link)
    .filter((link) => !/^[a-z]+:/.test(link))
    .filter((link) => {
      const [path, heading] = link.split("#")
      const target = path ? join(dirname(file), path) : file
      return !existsSync(target) || (heading !== undefined && !anchorsOf(target).includes(heading))
    })
}

function answersItsQuestion(name: string) {
  const firstLines = guide(name).split("\n").slice(0, 5).join("\n")
  assert.ok(firstLines.includes(GUIDES[name]), `${name}: ${GUIDES[name]}`)
}

describe("links in the documentation", () => {
  test("a missing file and a missing heading are reported, the rest passes", () => {
    const dir = mkdtempSync(join(tmpdir(), "pp-docs-"))
    writeFileSync(join(dir, "b.md"), "# B\n\n## What `x` is, and why\n")
    const file = join(dir, "a.md")
    writeFileSync(file, "# A\n\n[1](b.md) [2](b.md#what-x-is-and-why) [3](#a) [4](https://example.org/x) `[5](no.md)` [6](gone.md) [7](b.md#gone)\n")

    assert.deepEqual(brokenLinks(file), ["gone.md", "b.md#gone"])
  })
})

describe("the guide on the steps in detail", () => {
  const NAME = "the-steps-in-detail.md"

  test("it answers its question first, and its links lead somewhere", () => {
    answersItsQuestion(NAME)
    assert.deepEqual(brokenLinks(join(ROOT, "docs", "guides", NAME)), [])
  })

  test("it names every skill the PM starts", () => {
    const started = ["setup", "onboard-docs", "backlog", "interview-me", "idea-refine", "brainstorming", "spec-driven-development", "spec-generate", "spec-ai-review", "writing-plans", "subagent-driven-development", "executing-plans", "close-feature", "ask-product-pipeline", "wait-what", "writing-for-agents"]
    for (const skill of started) assert.match(guide(NAME), new RegExp(`^\\| \`/${skill}\``, "m"), skill)
  })

  test("it holds what the README said about ideas, choices, the constitution and the build", () => {
    const words = ["out-of-scope.md", "Generate the spec + AI review", "Generate again + AI review", '"make this a rule"', "**Assumptions**", "**AI's call**", "**Calls that matter most**", "**Questions**", "stay in its feature folder until", "Round of changes", "auto mode has to be on", "Nothing is pushed before you choose, and only you merge"]
    for (const phrase of words) assert.ok(guide(NAME).includes(phrase), phrase)
  })

  const constitution = () => guide(NAME).split(/^## /m).find((text) => text.startsWith("The constitution\n")) ?? ""

  test("it names the seven parts, the moments of the workflow and the three levels", () => {
    for (const part of ["Core principles", "Interaction principles", "Design system", "Coding standards", "Workflow", "Spec template", "Glossary"]) assert.match(constitution(), new RegExp(`^\\| \\*\\*${part}\\*\\* \\|`, "m"), part)
    for (const moment of ["before the first task", "before every commit", "at the end of the build", "before the push", "after the merge"]) assert.ok(constitution().includes(moment), moment)
    inOrder(constitution(), [/\*\*Feature:\*\*/, /\*\*Product:\*\*/, /\*\*Global:\*\*/])
  })

  test("it says how an entry is brought forward and a design system imported, and names the limits", () => {
    assert.match(constitution(), /"take this into the product now"/)
    assert.match(constitution(), /complete design system[^\n]*only with the feature's push/)
    assert.match(constitution(), /no code repo that the AI may change/)
    assert.match(constitution(), /made with Claude/)
    assert.match(constitution(), /not the export/)
  })

  test("it says what the check does, that nothing changes by itself, and what the PM chooses in the alignment", () => {
    const text = constitution()
    for (const words of ["in the background", "constitution alignment", "`/spec-driven-development`", "Nothing in your product changes before you choose", "Fix it here", "A feature of its own", "Keep it as an exception", "Change the entry", "Overrule it in this product"]) assert.ok(text.includes(words), words)
  })
})

/** The headings must stand in the text in this order. */
function inOrder(text: string, headings: RegExp[]) {
  const places = headings.map((heading) => text.search(heading))
  assert.ok(places.every((place) => place >= 0), `missing: ${headings.filter((_, i) => places[i] < 0)}`)
  assert.deepEqual(places, [...places].sort((a, b) => a - b))
}

describe("the guide on starting", () => {
  const NAME = "getting-started.md"

  test("it answers its question first, and its links lead somewhere", () => {
    answersItsQuestion(NAME)
    assert.deepEqual(brokenLinks(join(ROOT, "docs", "guides", NAME)), [])
  })

  test("it goes from what is needed to the first feature, in this order", () => {
    inOrder(guide(NAME), [/^## What you need/m, /^## 1\. Install/m, /^## 2\. .*workspace/m, /^## 3\. .*`\/setup`/m, /^## 4\. .*first feature/m])
  })

  test("each step says how the PM sees that it worked", () => {
    const steps = guide(NAME).split(/^## /m).filter((section) => /^\d\. /.test(section))
    assert.ok(steps.length >= 4)
    for (const step of steps) assert.equal(step.match(/^\*\*It worked when\*\*/gm)?.length, 1, step.split("\n")[0])
  })

  test("it explains the words, the protections, the overview, the offer, both ways in and what works without a code repo", () => {
    const text = guide(NAME)
    for (const word of ["Plugin", "Workspace", "Code repo", "Skill"]) assert.match(text, new RegExp(`^\\| \\*\\*${word}\\*\\* \\|`, "m"), word)
    for (const phrase of ["The recommended set", "one by one", "short overview", "show me the files", "Files outside the workspace", "Git history", "Secrets", "auto mode", "Only the pipeline's entries", "/onboard-docs", "/brainstorming", "/close-feature"]) assert.ok(text.includes(phrase), phrase)
    assert.match(text, /^### .*no code repo/im)
  })

  test("it asks about the global constitution, a folder outside the workspace, and says how an older workspace moves", () => {
    const setup = guide(NAME).split(/^## /m).find((text) => text.startsWith("3. ")) ?? ""
    inOrder(setup, [/code repos belong/, /external sources/, /global constitution/, /Which protections/, /short overview/, /offer about auto mode/])
    assert.match(setup, /outside the workspace/)
    const move = setup.split(/^### /m).find((text) => /^My workspace is from an earlier version\n/.test(text)) ?? ""
    for (const words of ["your rules and glossary move into the constitution", "everything that goes into the constitution", "one yes", "merge request", "open features", "build is running"]) assert.ok(move.includes(words), words)
  })

  test("the install commands stand only in the README", () => {
    assert.doesNotMatch(guide(NAME), /plugin (marketplace add|install)/)
  })
})

describe("the guide on why it is built this way", () => {
  const NAME = "why-it-is-built-this-way.md"
  const section = (heading: RegExp) => guide(NAME).split(/^#{2,3} /m).find((text) => heading.test(text.split("\n")[0])) ?? ""

  test("it answers its question first, and its links lead somewhere", () => {
    answersItsQuestion(NAME)
    assert.deepEqual(brokenLinks(join(ROOT, "docs", "guides", NAME)), [])
  })

  test("it says what lies in the workspace, in the code repo, in the global constitution and in the plugin", () => {
    const where = section(/^Where everything lives/)
    for (const place of ["Workspace", "Code repo", "Global constitution", "Plugin"]) assert.match(where, new RegExp(`^\\| \\*\\*${place}\\*\\*`, "m"), place)
  })

  test("its example goes from two decisions to a constitution entry to a question that is not asked", () => {
    const grows = section(/^How the knowledge grows/)
    assert.match(grows, /```mermaid/)
    inOrder(grows, [/first feature/i, /second feature/i, /as a constitution entry\?/i, /later feature/i])
  })

  test("it explains each of the seven things that look odd", () => {
    for (const heading of [/`domain\.md`/, /edit the spec/, /description.*in the code repo/, /each step stop/, /new terms and constitution entries wait/, /separate copy/, /guards/]) {
      assert.notEqual(section(heading), "", String(heading))
    }
  })

  test("about domain.md it names what it holds, why it is a copy, and that it updates itself", () => {
    const domain = section(/`domain\.md`/)
    for (const word of [/glossary/, /copy/, /every (new )?version/, /updates it by itself/, /stays yours/, /still need `\/setup`/]) assert.match(domain, word)
    inOrder(domain, [/constitution with its glossary/, /docs tree/])
  })

  test("the entries of an open feature wait in its folder, so that the code repo can always be pulled", () => {
    const wait = section(/constitution entries wait/)
    for (const words of [/holds in this feature at once/, /two open features/, /pull the newest version/, /bring it forward/i]) assert.match(wait, words)
  })
})

describe("the guide on the practices", () => {
  const NAME = "practices.md"
  /** The docs tree check adds each of these documents after the build that brings its capability. */
  const TO_COME = { Constitution: "../behaviour/constitution.md", "Design system": "../behaviour/design-system.md", "Test run in GitHub": "../behaviour/test-run-in-github.md" }
  const waiting = Object.entries(TO_COME).filter(([, link]) => !existsSync(join(ROOT, "docs", "guides", link)))

  test("it answers its question first, and its links lead somewhere", () => {
    answersItsQuestion(NAME)
    assert.deepEqual(brokenLinks(join(ROOT, "docs", "guides", NAME)).filter((link) => !waiting.some(([, path]) => path === link)), [])
  })

  test("each practice has our name, the established name, a linked source, its use for the PM, and a capability that exists", () => {
    const tree = join(ROOT, "docs", "behaviour")
    const capabilities = readdirSync(tree).filter((file) => file.endsWith(".md")).map((file) => readFileSync(join(tree, file), "utf8").match(/^# (.+)$/m)?.[1]).concat(waiting.map(([name]) => name))
    const rows = guide(NAME).split("\n").filter((line) => line.startsWith("| ")).slice(1).map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim()))
    assert.ok(rows.length >= 10)
    for (const row of rows) {
      assert.equal(row.length, 5, row[0])
      assert.ok(row.every((cell) => cell !== ""), row[0])
      assert.match(row[2], /\]\(https:\/\/[^)]+\)/, row[0])
      assert.ok(capabilities.includes(row[4].replace(/^\[|\]\(.*$/g, "")), `${row[0]}: ${row[4]}`)
    }
  })

  test("the test run in GitHub has its source and its capability", () => {
    const row = guide(NAME).split("\n").find((line) => line.startsWith("| ") && line.includes("| Continuous integration |")) ?? ""
    assert.match(row, /ci-cd-and-automation/)
    assert.ok(row.includes(`[Test run in GitHub](${TO_COME["Test run in GitHub"]})`))
  })

  test("what the constitution is based on has its source and its capability", () => {
    const rows = guide(NAME).split("\n").filter((line) => line.startsWith("| "))
    for (const [source, capability] of [
      ["https://github.com/google-labs-code/design.md/", "Design system"],
      ["https://www.w3.org/community/design-tokens/", "Design system"],
      ["https://www.usability.de/", "Constitution"],
      ["https://mattstromawn.com/writing/principles/", "Constitution"],
    ] as const) {
      const row = rows.find((line) => line.includes(source)) ?? ""
      assert.ok(row.includes(`[${capability}](${TO_COME[capability]})`), source)
    }
  })

  test("each practice says how far its source was read, what was taken over and what was changed", () => {
    const text = guide(NAME)
    const names = text.split("\n").filter((line) => line.startsWith("| ")).slice(1).map((line) => line.split("|")[2].trim())
    const entries = new Map(text.split(/^### /m).slice(1).map((entry) => [entry.split("\n")[0], entry.split(/^## /m)[0]]))
    assert.deepEqual([...entries.keys()], names)
    for (const [name, entry] of entries) {
      assert.match(entry, /^- Looked at: \d{4}-\d{2}-\d{2}, \S/m, name)
      assert.match(entry, /^- Taken over: \S/m, name)
      assert.match(entry, /^- Changed: \S/m, name)
    }
    for (const name of ["Objectives and initiatives", "Now-Next-Later", "Weighted Shortest Job First (WSJF)"]) assert.match(entries.get(name) ?? "", /Looked at: .*(in part|summary)/, name)
    assert.match(entries.get("DRY: every fact in one place only") ?? "", /agent-rules-books/)
  })

  test("the methods behind the idea backlog are practices, not upstreams", () => {
    const rows = guide(NAME).split("\n").filter((line) => line.startsWith("| "))
    for (const source of ["prodpad.com/blog/backlog-hierarchy-problem", "prodpad.com/blog/invented-now-next-later-roadmap", "producttalk.org", "agility-at-scale.com", "hamberg.no/gtd"]) {
      assert.ok(rows.some((line) => line.includes(source) && line.includes("[Idea backlog](../behaviour/idea-backlog.md)")), source)
    }
    assert.doesNotMatch(read("UPSTREAM.md"), /ProdPad|Now-Next-Later|Torres|WSJF|Getting Things Done/)
  })

  test("it says what is our own, and names the three upstreams", () => {
    const text = guide(NAME)
    for (const upstream of ["https://github.com/addyosmani/agent-skills", "https://github.com/obra/superpowers", "https://github.com/mattpocock/skills"]) assert.ok(text.includes(upstream), upstream)
    assert.match(text, /for product managers/)
  })
})

describe("the README", () => {
  const section = (heading: string) => read("README.md").split(/^## /m).find((text) => text.startsWith(`${heading}\n`)) ?? ""

  test("its first paragraph says for whom it is, what it does and who builds", () => {
    const first = read("README.md").split("\n\n")[1]
    for (const words of [/product managers/, /think a feature through/, /devs/, /AI/]) assert.match(first, words)
  })

  test("purpose, growing knowledge and the reasons to take it come before the first command", () => {
    const text = read("README.md")
    inOrder(text, [/^# Product Pipeline/m, /```mermaid/, /^## Why this and not another tool/m, /^## What you can do with it/m, /^## Install/m, /^## Guides/m, /^## Requirements/m, /^## Tests/m, /^## Upstreams/m])
    assert.doesNotMatch(text.slice(0, text.search(/^## Install/m)), /`\//)
  })

  test("the reasons to take it are five", () => {
    assert.equal(section("Why this and not another tool").match(/^- \*\*/gm)?.length, 5)
  })

  test("what you can do with it is a table of at most eight rows", () => {
    const rows = section("What you can do with it").split("\n").filter((line) => line.startsWith("| ")).length - 1
    assert.ok(rows >= 5 && rows <= 8, String(rows))
  })

  test("the install commands are complete and stand once", () => {
    const install = section("Install")
    for (const command of ["/plugin marketplace add craft4joy/product-pipeline", "/plugin install product-pipeline@product-pipeline"]) assert.ok(install.includes(command), command)
    for (const next of ["`/setup`", "`/interview-me`"]) assert.ok(install.includes(next), next)
  })

  test("each guide is linked with its question, and every link leads somewhere", () => {
    for (const [name, question] of Object.entries(GUIDES)) {
      const line = section("Guides").split("\n").find((text) => text.includes(`docs/guides/${name}`)) ?? ""
      assert.ok(line.includes(question), name)
    }
    assert.deepEqual(brokenLinks(join(ROOT, "README.md")), [])
  })

  test("it is shorter than the 1379 words it had", () => {
    assert.ok(read("README.md").split(/\s+/).filter(Boolean).length < 1379)
  })

  test("it names the error line Claude Code may show without Node", () => {
    assert.match(section("Requirements"), /Node 24\.2 or later:[^\n]*error line at the start of a session/)
  })
})

describe("what a new reader would stumble over", () => {
  const start = () => guide("getting-started.md")
  const subsection = (heading: string) => start().split(/^#{2,3} /m).find((text) => text.startsWith(heading)) ?? ""

  test("the promise about branches leaves out onboarding, which writes into the PM's own copy", () => {
    assert.doesNotMatch(start(), /The AI changes the repo only on branches of its own/)
    assert.match(subsection("I have no code repo"), /`\/onboard-docs` [^\n]*your own copy/)
  })

  test("onboarding ends with the merge request for the new description", () => {
    assert.match(subsection("My product already exists"), /commit[^\n]*merge request/)
  })

  test("it says how to start Claude Code in the folder, in a terminal and in an editor", () => {
    const step = subsection("2. ")
    assert.match(step, /terminal[^\n]*`cd [^`]*`[^\n]*`claude`/i)
    assert.match(step, /VS Code[^\n]*Open Folder/)
  })

  test("setup without a repo has an answer, and the auto mode offer says where its entries go", () => {
    const step = subsection("3. ")
    assert.match(step, /No repo yet\?/)
    assert.match(step, /every project on your computer/)
  })

  test("the practices say which ones are newer, and who only describes one", () => {
    const text = guide("practices.md")
    assert.match(text.split("\n\n")[1], /newer/)
    for (const name of ["Spec-driven development", "Human in the loop", "Context engineering"]) assert.match(text, new RegExp(`\\| ${name} \\| Described by `), name)
  })

  test("the README does not deny what the practices call our own", () => {
    assert.doesNotMatch(read("README.md"), /home-made/)
  })

  test("the guide on the steps leads to the explained words", () => {
    assert.match(guide("the-steps-in-detail.md").split("## ")[0], /getting-started\.md#a-few-words-first/)
  })
})

describe("the README and the guides know how setup works now", () => {
  test("none names the sandbox or the reminder to run setup again", () => {
    const texts = [join(ROOT, "README.md"), ...readdirSync(join(ROOT, "docs", "guides")).map((file) => join(ROOT, "docs", "guides", file))]
    for (const path of texts) assert.doesNotMatch(readFileSync(path, "utf8"), /sandbox|bubblewrap|reminder|reminds you/i, path)
  })
})
