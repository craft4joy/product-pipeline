import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { basename, dirname, join, relative } from "node:path"
import { parseEntries } from "./glossary.ts"

/**
 * Which skills must link which shared reference (AD5).
 * A skill is added here when it is written; the check then holds it to the link.
 */
export const REQUIRED_LINKS: Record<string, string[]> = {
  "domain.md": ["spec-test", "interview-me", "idea-refine", "spec-driven-development", "spec-generate", "close-feature", "spec-ai-review", "brainstorming", "onboard-docs", "writing-plans", "subagent-driven-development", "executing-plans", "backlog"],
  "refer-by-name.md": ["spec-test", "interview-me", "idea-refine", "spec-driven-development", "spec-generate", "close-feature", "spec-ai-review", "brainstorming", "ask-product-pipeline", "onboard-docs", "setup", "writing-plans", "subagent-driven-development", "executing-plans", "finishing-a-development-branch", "backlog"],
  "hand-off.md": ["spec-test", "interview-me", "idea-refine", "spec-driven-development", "spec-generate", "close-feature", "spec-ai-review", "brainstorming", "ask-product-pipeline", "writing-plans", "subagent-driven-development", "executing-plans", "finishing-a-development-branch"],
  "session-context.md": ["spec-test", "interview-me", "idea-refine", "spec-driven-development", "spec-generate", "close-feature", "spec-ai-review", "brainstorming", "writing-plans", "subagent-driven-development", "executing-plans"],
  "which-feature.md": ["spec-test", "interview-me", "idea-refine", "spec-driven-development", "spec-generate", "close-feature", "spec-ai-review", "brainstorming", "ask-product-pipeline", "writing-plans", "subagent-driven-development", "executing-plans"],
  "spec-rules.md": ["spec-driven-development", "spec-generate", "spec-ai-review", "finishing-a-development-branch"],
  "self-review.md": ["spec-driven-development", "spec-ai-review"],
  "docs-tree-check.md": ["close-feature", "finishing-a-development-branch"],
  "changes-after-the-build.md": ["spec-driven-development", "writing-plans", "finishing-a-development-branch"],
  "idea-backlog.md": ["backlog"],
  "four-kinds.md": ["spec-test", "spec-generate", "interview-me", "idea-refine", "brainstorming", "spec-driven-development", "spec-ai-review", "writing-plans"],
  "entries-on-the-spot.md": ["spec-test", "interview-me", "idea-refine", "brainstorming", "spec-driven-development", "spec-generate", "spec-ai-review", "writing-plans", "finishing-a-development-branch", "close-feature"],
  "feature-constitution.md": ["domain-modeling"],
  "out-of-scope.md": ["interview-me", "idea-refine", "brainstorming", "spec-driven-development", "spec-generate", "spec-ai-review", "writing-plans", "close-feature"],
  "spec-check.md": ["spec-test"],
  "check-costs.md": ["spec-generate", "spec-ai-review", "spec-test"],
  "test-run.md": ["setup", "finishing-a-development-branch", "close-feature", "ask-product-pipeline"],
  "solo-build.md": ["close-feature", "using-git-worktrees", "writing-plans", "subagent-driven-development", "executing-plans", "finishing-a-development-branch"],
}

/** Own or adapted skills that need no shared reference; say why next to the name. */
export const NO_REQUIRED_LINKS = new Set<string>([
  // loaded by the build, as upstream
  "systematic-debugging",
  "requesting-code-review",
])

export const OWN_TEXT_DIRS = ["skills", "agents", "references"]
const REFERENCE_LINK = /(?:\.\.\/)*references\/([A-Za-z0-9._-]+\.md)/g
const SKILL_REFERENCE = /(product-pipeline|superpowers):([a-z0-9-]+)/g
/** Between two words of a pointer: blanks or one line break, never a blank line. */
const GAP = String.raw`(?:[ \t]+|[ \t]*\r?\n[ \t]*)`
/**
 * `"Name" in [text](file.md)`, also `of`, `, in` and a bare file name in inline code, also wrapped over lines.
 * The opening quote stands where a word can start, so that a closing quote never pairs with the next opening one.
 */
const SECTION_POINTER = new RegExp(
  String.raw`(?<![^\s(\[*>])"(?!\s)((?:(?!\r?\n[ \t]*\r?\n)[^"])+)(?<!\s)"(?:${GAP}of|,?${GAP}in)${GAP}` +
    String.raw`(?:\[(?:(?!\r?\n[ \t]*\r?\n)[^\]])+\]\(([^)\n]+\.md)\)|` + "`([\\w-]+\\.md)`)",
  "g",
)
/** A heading, or the bold start of a line or list item: a step that a pointer can name. */
const SECTION = /^(?:#{1,6}[ \t]+(.+)|[ \t]*(?:(?:[-*]|\d+\.)[ \t]+)?\*\*(.+?)\*\*)/gm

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

/** The shared references, and for a file of a skill also that skill's own. */
function referenceDirs(root: string, file: string): string[] {
  const [top, name] = relative(root, file).split("/")
  const shared = join(root, "references")
  return top === "skills" ? [shared, join(root, "skills", name, "references")] : [shared]
}

export function brokenReferenceLinks(root: string): string[] {
  return ownTextFiles(root).flatMap((file) =>
    [...readFileSync(file, "utf8").matchAll(REFERENCE_LINK)]
      .map((match) => match[1])
      .filter((name) => !referenceDirs(root, file).some((dir) => existsSync(join(dir, name))))
      .map((name) => `${relative(root, file)}: references/${name} does not exist`),
  )
}

function sectionName(text: string): string {
  return text.replace(/\s+/g, " ").trim().replace(/:$/, "")
}

function sectionsOf(file: string): Set<string> {
  if (!existsSync(file)) return new Set()
  return new Set([...readFileSync(file, "utf8").matchAll(SECTION)].map(([, heading, bold]) => sectionName(heading ?? bold)))
}

/** A renamed section leaves a pointer that leads nowhere, and the step would guess. */
export function brokenSectionPointers(root: string): string[] {
  return ownTextFiles(root).flatMap((file) =>
    [...readFileSync(file, "utf8").matchAll(SECTION_POINTER)].flatMap(([, section, link, bare]) => {
      const target = link ? join(dirname(file), link) : join(root, "references", bare)
      // a bare name that is no reference means a file of a feature folder
      if (bare && !existsSync(target)) return []
      if (sectionsOf(target).has(sectionName(section))) return []
      return [`${relative(root, file)}: "${sectionName(section)}" is no section of ${relative(root, target)}`]
    }),
  )
}

/** A verbatim skill keeps upstream's names. */
export function brokenSkillReferences(root: string): string[] {
  const verbatim = upstreamNames(root, "verbatim")
  return ownTextFiles(root)
    .filter((file) => !verbatim.has(nameOf(root, file)))
    .flatMap((file) =>
      [...readFileSync(file, "utf8").matchAll(SKILL_REFERENCE)].flatMap(([, prefix, skill]) => {
        if (prefix === "superpowers") return [`${relative(root, file)}: superpowers:${skill} must be product-pipeline:${skill}`]
        if (existsSync(join(root, "skills", skill))) return []
        return [`${relative(root, file)}: skill '${skill}' does not exist`]
      }),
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

/** A skill on no list would never be checked for its links. */
export function unlistedSkills(root: string, required: Record<string, string[]>, exempt = NO_REQUIRED_LINKS): string[] {
  const known = new Set([...Object.values(required).flat(), ...exempt, ...upstreamNames(root, "verbatim")])
  return readdirSync(join(root, "skills"))
    .filter((skill) => !known.has(skill))
    .map((skill) => `skills/${skill}: on no list of required links; add it to REQUIRED_LINKS or to NO_REQUIRED_LINKS`)
}

/** The cells of each table row of UPSTREAM.md, counted from 1: name, upstream, upstream path, kind, changes. */
function upstreamRows(root: string): string[][] {
  const path = join(root, "UPSTREAM.md")
  if (!existsSync(path)) return []
  return readFileSync(path, "utf8")
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .map((line) => line.split("|").map((cell) => cell.trim()))
}

function rowName(cells: string[]): string {
  return cells[1].replace(/`/g, "")
}

/** Skills, agents and references of UPSTREAM.md by kind: `verbatim` or `adapted`. */
export function upstreamNames(root: string, kind: "verbatim" | "adapted"): Set<string> {
  return new Set(upstreamRows(root).filter((cells) => cells[4] === kind).map(rowName))
}

export function nameOf(root: string, file: string): string {
  return relative(root, file).split("/")[1].replace(/\.md$/, "")
}

/**
 * Upstream's text of an adapted file at the synced commit; its lines are not the plugin's own wording.
 * The plugin prefix replaces upstream's, so a line that differs only in it counts as upstream's.
 */
export function upstreamLines(root: string, file: string): Set<string> {
  const path = join(root, "tests", "fixtures", "upstream", relative(root, file))
  return new Set(existsSync(path) ? readFileSync(path, "utf8").replaceAll("superpowers:", "product-pipeline:").split("\n").map((line) => line.trim()) : [])
}

function escape(word: string): string {
  return word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

/**
 * _Avoid_ words that also name something else, for which the glossary has no term on purpose (PM, F-14).
 * A test cannot tell the two meanings apart, so these are left to the reader.
 */
const OTHER_MEANING = new Set([
  "workspace", // the PM's folder around the feature folders and the repos, not a feature folder
  "tech documentation", // a later layer next to the docs tree, not the docs tree
  "number", // the number of a choice, or a count, not a behaviour ID
  "request", // a merge request, or what someone asks for, not an idea
  "problem", // what a feature solves, or what a check found, not an initiative
  "goal", // what somebody or a plan wants to reach, not an objective of the backlog
  "theme", // light or dark in a design system, not an objective
])

/** Phrases that hold an avoided word but name something else, so they are taken out before the words are looked for. */
const OTHER_PHRASES = [
  /product parts?/gi, // where an idea belongs in the product, not a module (PM, F-17)
  /constitution parts?/gi, // one of the seven, not a module
  /"part":/g, // the same, as a key in what a script reads
  /coding\s+standards?/gi, // a constitution part
  /patterns(?:,|\s+and)\s+standards/gi, // what others do, seen in outside recon
  /\bISO(?:\s+[\w-]+){0,3}\s+standards?/g,
]

/** `setup` moves a workspace from the old structure to the new one: neither an onboarding nor an alignment. */
const MIGRATION_FOLDER = /^skills\/setup\//

/** A file on a round of changes (PM, F-16) may say "round"; in any other file it stands for a module. */
const ROUND_OF_CHANGES = /round of changes/i

/** A design system is imported; in a file that does not speak of one, "import" stands for an onboarding. */
const DESIGN_SYSTEM = /design system/i

/** Matches a word on its own, in the singular, the plural or the possessive ("round", "rounds", "round's"). */
function anyForm(word: string): RegExp {
  const forms = word.endsWith("y") ? `(?:${escape(word)}|${escape(word.slice(0, -1))}ies)` : `${escape(word)}(?:e?s)?`
  return new RegExp(`(?<![A-Za-z])${forms}(?:['’]s?)?(?![A-Za-z])`, "i")
}

export function avoidWordsUsed(root: string, glossary: string): string[] {
  const termsByWord = new Map<string, string[]>()
  const { entries } = parseEntries(glossary)
  // "Do not call a feature an idea": both are terms, and only a reader sees which one is meant
  const terms = new Set(entries.map((entry) => entry.term.toLowerCase()))
  for (const entry of entries)
    for (const word of entry.avoid.filter((word) => !OTHER_MEANING.has(word.toLowerCase()) && !terms.has(word.toLowerCase()))) termsByWord.set(word.toLowerCase(), [...(termsByWord.get(word.toLowerCase()) ?? []), entry.term])

  const verbatim = upstreamNames(root, "verbatim")
  const glossaryFiles = [join(root, "docs", "GLOSSARY.md"), join(root, "docs", "constitution", "GLOSSARY.md")].filter((file) => existsSync(file))
  return [...ownTextFiles(root).filter((file) => !verbatim.has(nameOf(root, file))), ...glossaryFiles]
    .flatMap((file) => {
      const upstream = upstreamLines(root, file)
      const own = readFileSync(file, "utf8")
        .split("\n")
        .filter((line) => !upstream.has(line.trim()))
        .filter((line) => !line.startsWith("_Avoid_:")) // the glossary lists the words there
        .join("\n")
        .replace(/`[^`\n]*`/g, "") // inline code holds names, not prose
      const text = OTHER_PHRASES.reduce((text, phrase) => text.replace(phrase, ""), own)
      return [...termsByWord.entries()]
        .filter(([word]) => !(word === "round" && ROUND_OF_CHANGES.test(text)))
        .filter(([word]) => !(word === "import" && DESIGN_SYSTEM.test(text)))
        .filter(([word]) => !(word === "migration" && MIGRATION_FOLDER.test(relative(root, file))))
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

/** A source note: `Adapted from superpowers `, then a name in inline code, up to the end of its sentence. */
const SOURCE_NOTE = /(?:Adapted|Translated) from ([\w-]+) (`[^`\n]+`(?:`[^`\n]+`|[^`.\n])*)/g

const codeSpans = (text: string): string[] => [...text.matchAll(/`([^`\n]+)`/g)].map((match) => match[1])

/** An adapted text names in its own words what it was adapted from, so that a later upstream change can be ported. */
export function missingSourceNotes(root: string): string[] {
  return upstreamRows(root)
    .filter((cells) => cells[4] === "adapted")
    .flatMap((cells) => {
      const name = rowName(cells)
      const file = [`skills/${name}/SKILL.md`, `agents/${name}.md`, `references/${name}.md`].find((path) => existsSync(join(root, path)))
      if (!file) return [`UPSTREAM.md: \`${name}\` has no file in skills/, agents/ or references/`]
      const notes = [...readFileSync(join(root, file), "utf8").matchAll(SOURCE_NOTE)]
      if (!notes.length) return [`${file}: no source note`]
      const upstream = cells[2].split("/")[0]
      const fromUpstream = notes.filter((note) => note[1] === upstream)
      if (!fromUpstream.length) return [`${file}: the source note does not name ${upstream}`]
      const named = new Set(fromUpstream.flatMap((note) => codeSpans(note[2])).map((span) => span.replace(/\.md$/, "")))
      return codeSpans(cells[3])
        .map((path) => basename(path.replace(/\/SKILL\.md$/, ""), ".md"))
        .filter((part) => !named.has(part))
        .map((part) => `${file}: the source note does not name \`${part}\``)
    })
}
