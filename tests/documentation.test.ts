import assert from "node:assert/strict"
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, relative } from "node:path"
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
    const started = ["setup", "onboard-docs", "ideas", "interview-me", "idea-refine", "brainstorming", "spec-driven-development", "spec-generate", "spec-ai-review", "writing-plans", "subagent-driven-development", "executing-plans", "close-feature", "ask-product-pipeline", "wait-what", "writing-for-agents"]
    for (const skill of started) assert.match(guide(NAME), new RegExp(`^\\| \`/${skill}\``, "m"), skill)
  })

  test("it holds what the README said about ideas, choices, rules and the build", () => {
    const words = ["out-of-scope.md", "Generate the spec + AI review", "Generate again + AI review", '"make this a rule"', "**Assumptions**", "**AI's call**", "**Calls that matter most**", "**Questions**", "stay in its feature folder until", "Round of changes", "auto mode has to be on", "Nothing is pushed before you choose, and only you merge"]
    for (const phrase of words) assert.ok(guide(NAME).includes(phrase), phrase)
  })
})
