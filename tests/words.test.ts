import assert from "node:assert/strict"
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, relative } from "node:path"
import { describe, test } from "node:test"
import { nameOf, upstreamLines, upstreamNames } from "./lib/checks.ts"

const ROOT = join(import.meta.dirname, "..")
const TEXTS = ["README.md", "docs/guides", "skills", "references", "agents", "scripts", "hooks"]

/** They speak of the structure from before the constitution, where a rule was a thing of its own. */
const OLD_STRUCTURE = ["skills/setup/migration.md", "skills/setup/scripts/old-structure.ts", "skills/setup/scripts/migrate.ts"]
/** Their rules are those of Claude Code's settings, and what a guard blocks. */
const PERMISSION_RULES = ["skills/setup/scripts/parts.mjs", "skills/setup/scripts/workspace-files.mjs", "skills/setup/hooks/git-guardrails.mjs"]

/** The PM's own word for an entry, which the steps understand, and how a process goes. */
const OTHER_RULES = [
  /"make this a rule"/g,
  /\b(?:domain|spec|hand-off|out-of-scope|process|executor)[\s-]+rules\b/gi,
  /\brules\]\(\S*(?:domain|hand-off|spec-rules|out-of-scope)\.md\)/g, // a link whose text goes over two lines
  /^## Rules$/gm, // what holds in the whole step
  /(?<=\b(?:PM|that) )rules (?:something )?out\b/g,
]
/** Phrases that are right in one file, or in one folder, only. */
const RULES_IN: [string, RegExp][] = [
  ["docs/guides/practices.md", /\[Knowledge and rules\]\(\S+\)/g], // the name of a capability of this repo
  ["docs/guides/practices.md", /\bagent-rules-books\b/g], // the name of a collection
  ["docs/guides/getting-started.md", /\byour rules and glossary move into the constitution\b/g], // quoted from the line of a session start
  ["skills/subagent-driven-development/scripts/task-brief", /^# rules, under a label/gm], // the lines `---` of a plan
  ["references/entries-on-the-spot.md", /The PM may say "rule"/g],
  ["references/design-import.md", /\binteraction rules?\b/gi], // texts of the export, before they become entries
  ["references/solo-build.md", /\bthe rules in "A task's start"/g],
  ["skills/", /\bthe rules for a merged repo\b/g],
  ["skills/setup/SKILL.md", /\ba hook and rules in the settings\b/g],
  // the line at the start of a session, and what speaks of it
  ["skills/setup/", /\brules and glossary\b/g],
  ["skills/setup/scripts/update.mjs", /"Product glossary, docs tree and rules:"|settings: rules, earlier|\.\.\.earlier, rules\]|then === rules|then\), rules\)|"rules"|rules\\?\/|docs\/rules/g],
  ["skills/setup/scripts/auto-mode.mjs", /\bClaude Code's own rules\b/g],
  ["scripts/test-run.ts", /^  rules: \[$/gm], // a field of GitHub's rulesets
  ["skills/setup/hooks/folder-boundary.mjs", /"rules"/g], // a folder of Claude Code
]

function filesUnder(path: string): string[] {
  if (!existsSync(path)) return []
  return statSync(path).isDirectory() ? readdirSync(path).flatMap((name) => filesUnder(join(path, name))) : [path]
}

/** Each line that calls something a rule which is neither the process nor a setting. */
function rulesNamed(root: string): string[] {
  const verbatim = upstreamNames(root, "verbatim")
  return TEXTS.flatMap((path) => filesUnder(join(root, path))).flatMap((file) => {
    const path = relative(root, file)
    if ([...OLD_STRUCTURE, ...PERMISSION_RULES].includes(path) || (path.startsWith("skills/") && verbatim.has(nameOf(root, file)))) return []
    const upstream = upstreamLines(root, file)
    const own = readFileSync(file, "utf8").split("\n").filter((line) => !upstream.has(line.trim())).join("\n")
    const phrases = [...OTHER_RULES, ...RULES_IN.filter(([where]) => path.startsWith(where)).map(([, phrase]) => phrase)]
    const left = phrases.reduce((text, phrase) => text.replace(phrase, ""), own)
    return left.split("\n").filter((line) => /\brules?\b/i.test(line)).map((line) => `${path}: ${line.trim()}`)
  })
}

const HEAD = "| Skill | Upstream | Path | Kind | Changes |\n|---|---|---|---|---|\n"

function pluginWith(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "pp-words-"))
  for (const [path, content] of Object.entries({ "UPSTREAM.md": HEAD, ...files })) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), content)
  }
  return root
}

describe("a constitution entry is no rule", () => {
  test("no text of the pipeline calls one a rule", () => {
    assert.deepEqual(rulesNamed(ROOT), [])
  })

  test("a rule in the README, a guide, a skill, a script or a hook is reported with its line", () => {
    const root = pluginWith({ "README.md": "It becomes a rule.\n", "docs/guides/a.md": "As a rule?\n", "skills/x/SKILL.md": "One.\nRead the rules.\nIt can become a rule on the spot.\nThe build has carried the rule out.\n", "scripts/a.ts": "// a rule\n", "hooks/a.mjs": "// Rules\n" })

    assert.deepEqual(rulesNamed(root), ["README.md: It becomes a rule.", "docs/guides/a.md: As a rule?", "skills/x/SKILL.md: Read the rules.", "skills/x/SKILL.md: It can become a rule on the spot.", "skills/x/SKILL.md: The build has carried the rule out.", "scripts/a.ts: // a rule", "hooks/a.mjs: // Rules"])
  })

  test("process words, the PM's own words, upstream's lines and verbatim skills pass, a second rule in the line does not", () => {
    const root = pluginWith({
      "UPSTREAM.md": `${HEAD}| \`copied\` | superpowers | \`x\` | verbatim | — |\n`,
      "tests/fixtures/upstream/skills/x/SKILL.md": "Rule one: test first.\n",
      "skills/copied/SKILL.md": "Follow the rule.\n",
      "skills/x/SKILL.md": 'Rule one: test first.\nThe domain rules, the hand-off\nrules, "make this a rule".\n## Rules\nWhat the PM rules out.\n',
      "references/a.md": "The spec rules and the rules.\n",
    })

    assert.deepEqual(rulesNamed(root), ["references/a.md: The  and the rules."])
  })

  test("the check at the end of a feature is the docs tree check", () => {
    const found = [...TEXTS, "UPSTREAM.md"].flatMap((path) => filesUnder(join(ROOT, path))).filter((file) => /docs tree and rules check/i.test(readFileSync(file, "utf8")))

    assert.deepEqual(found.map((file) => relative(ROOT, file)), [])
  })
})
