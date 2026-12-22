import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { parseEntries } from "./glossary.ts"

/**
 * Which skills must link which shared reference (AD5).
 * A skill is added here when it is written; the check then holds it to the link.
 */
export const REQUIRED_LINKS: Record<string, string[]> = {
  "glossary.md": ["interview-me", "idea-refine", "spec-driven-development", "spec-generate", "close-feature", "spec-ai-review", "brainstorming", "onboard-docs"],
  "refer-by-name.md": ["interview-me", "idea-refine", "spec-driven-development", "spec-generate", "close-feature", "spec-ai-review", "brainstorming", "ask-product-pipeline", "onboard-docs"],
  "hand-off.md": ["interview-me", "idea-refine", "spec-driven-development", "spec-generate", "close-feature", "spec-ai-review", "brainstorming", "ask-product-pipeline"],
  "knowledge.md": ["interview-me", "idea-refine", "spec-driven-development", "spec-generate", "spec-ai-review", "brainstorming"],
  "spec-rules.md": ["spec-driven-development", "spec-generate", "spec-ai-review"],
  "self-review.md": ["spec-driven-development", "spec-ai-review"],
}

export const OWN_TEXT_DIRS = ["skills", "agents", "references"]
const REFERENCE_LINK = /(?:\.\.\/)*references\/([A-Za-z0-9._-]+\.md)/g

function markdownFilesUnder(dir: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return markdownFilesUnder(path)
    return name.endsWith(".md") ? [path] : []
  })
}

function ownTextFiles(root: string): string[] {
  return OWN_TEXT_DIRS.flatMap((dir) => markdownFilesUnder(join(root, dir)))
}

export function brokenReferenceLinks(root: string): string[] {
  return ownTextFiles(root).flatMap((file) =>
    [...readFileSync(file, "utf8").matchAll(REFERENCE_LINK)]
      .map((match) => match[1])
      .filter((name) => !existsSync(join(root, "references", name)))
      .map((name) => `${relative(root, file)}: references/${name} does not exist`),
  )
}

export function missingReferenceLinks(root: string, required: Record<string, string[]>): string[] {
  return Object.entries(required).flatMap(([reference, skills]) =>
    skills
      .filter((skill) => {
        const text = readFileSync(join(root, "skills", skill, "SKILL.md"), "utf8")
        return ![...text.matchAll(REFERENCE_LINK)].some((match) => match[1] === reference)
      })
      .map((skill) => `skills/${skill}/SKILL.md: must link references/${reference}`),
  )
}

/** Names in the first column of the tables in UPSTREAM.md: skills and agents copied from an upstream. */
function forkedNames(root: string): Set<string> {
  const path = join(root, "UPSTREAM.md")
  if (!existsSync(path)) return new Set()
  const names = readFileSync(path, "utf8")
    .split("\n")
    .filter((line) => line.startsWith("|") && !line.startsWith("|---"))
    .map((line) => line.split("|")[1].trim().replace(/`/g, ""))
  return new Set(names)
}

function isForked(root: string, file: string, forked: Set<string>): boolean {
  const [dir, name] = relative(root, file).split("/")
  if (dir === "skills") return forked.has(name)
  if (dir === "agents" || dir === "references") return forked.has(name.replace(/\.md$/, ""))
  return false
}

function escape(word: string): string {
  return word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

/** Matches a word on its own, in the singular, the plural or the possessive ("round", "rounds", "round's"). */
function anyForm(word: string): RegExp {
  const forms = word.endsWith("y") ? `(?:${escape(word)}|${escape(word.slice(0, -1))}ies)` : `${escape(word)}(?:e?s)?`
  return new RegExp(`(?<![A-Za-z])${forms}(?:['’]s?)?(?![A-Za-z])`, "i")
}

export function avoidWordsUsed(root: string, glossary: string): string[] {
  const termsByWord = new Map<string, string[]>()
  for (const entry of parseEntries(glossary).entries)
    for (const word of entry.avoid) termsByWord.set(word.toLowerCase(), [...(termsByWord.get(word.toLowerCase()) ?? []), entry.term])

  const forked = forkedNames(root)
  const glossaryFile = join(root, "docs", "GLOSSARY.md")
  return [...ownTextFiles(root).filter((file) => !isForked(root, file, forked)), ...(existsSync(glossaryFile) ? [glossaryFile] : [])]
    .flatMap((file) => {
      const text = readFileSync(file, "utf8")
        .split("\n")
        .filter((line) => !line.startsWith("_Avoid_:")) // the glossary lists the words there
        .join("\n")
        .replace(/`[^`\n]*`/g, "") // inline code holds names, not prose
      return [...termsByWord.entries()]
        .filter(([word]) => anyForm(word).test(text))
        .map(([word, terms]) => `${relative(root, file)}: "${word}", use ${terms.join(" or ")}`)
    })
}

/** The README's Requirements section is the source; `engines` in package.json must name the same Node version. */
export function requirementProblems(readme: string, pkg: { engines?: { node?: string } }): string[] {
  const section = readme.split(/^## /m).find((part) => part.startsWith("Requirements\n")) ?? ""
  const inReadme = section.match(/Node (\d+(?:\.\d+)*) or later/)?.[1] ?? "nothing"
  const inPackage = pkg.engines?.node?.replace(/^>=\s*/, "") ?? "nothing"
  return inReadme === inPackage ? [] : [`Node: README says ${inReadme}, package.json says ${inPackage}`]
}
