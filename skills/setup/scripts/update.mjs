// Brings a workspace up to date with the plugin: what setup wrote and the PM did not change. The hook of the plugin runs it at every session start.
//
// The mark in a file, or the settings of an earlier version, say whether the PM left a part unchanged; where that can't be told, the part stays.
// Plain JavaScript on purpose, like parts.mjs.
import { execFileSync } from "node:child_process"
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { baseOf } from "./newest-state.mjs"
import {
  checksum, domainRules, holds, hookText, isOldFormat, parts, PROTECTIONS, ranBefore, savedParts, savedProtections, savedTestRuns, settingsChecksum, settingsKey,
  withoutProtection, withProtection,
} from "./parts.mjs"
import { docsHomeOf, folderOf, folderProblem, offeredRepos } from "./repos.mjs"
import { BLOCK, blockFile, DOMAIN_RULES, hookPath, installed, isSandboxOfSetup, jsonOf, marked, put, readIfThere, SETTINGS, stateOf, TOOLS, unmarked, upToDate } from "./workspace-files.mjs"

const BOUNDARY_ASK = "Ask first: every push; every merge request; opening a link. One yes of the PM after a build covers its push and its merge request"
const BOUNDARY_NEVER = "Never: change a repo whose role is read-only or external-source"

/**
 * The wordings that the block had in earlier versions, each with what stands there now.
 * What is new in the template goes to the wording it belongs to: [earlier wording, that wording and the new text].
 */
export const EARLIER_WORDINGS = [
  ["Product glossary, docs tree and rules:", "Product constitution with its glossary, and docs tree:"],
  ["How to read them: `docs/agents/domain.md`.", "Before you read or use them, read `docs/agents/domain.md`: it says how."],
  ["Ask first: every push; every merge request; reading an external source. One yes of the PM after a build covers its push and its merge request", BOUNDARY_ASK],
  ["Ask first: every merge request; reading an external source", BOUNDARY_ASK],
  ["Never: commit or push on your own; change a repo in `repos/` whose role is read-only or external-source", BOUNDARY_NEVER],
  ["Never: change a repo in `repos/` whose role is read-only or external-source", BOUNDARY_NEVER],
]

/**
 * Updates the workspace, or with `write: false` only says what it would do. The parts are named in words for the PM:
 * `updated`, `waiting` for a decision, `failed` with the cause. `merge`: the branch of the move to the constitution that waits. `again`: without checksums nothing can be told apart, so setup has to run.
 */
export function update(root, { write = true } = {}) {
  const result = { updated: [], waiting: [], failed: [], again: false }
  const file = readFileSync(join(root, "pipeline.yaml"), "utf8")
  const mark = file.startsWith("\uFEFF") ? "\uFEFF" : ""
  const yaml = file.slice(mark.length)
  if (!ranBefore(yaml)) {
    // Another tool's file names neither
    result.again = /^(repos|plugin-version):(\s|$)/m.test(yaml)
    return result
  }

  const isBefore = savedProtections(yaml) === undefined
  const save = (path, text) => write && put(join(root, path), text)
  /** Runs one part; `change` returns whether it changed something. A failure leaves the other parts alone. */
  const part = (words, change) => {
    try {
      if (change()) result.updated.push(words)
      return true
    } catch (error) {
      result.failed.push(`${words} (${error.message.replace(/\. Nothing was written\.$/, "")})`)
      return false
    }
  }
  /** Replaces a file that is an unchanged earlier version. */
  const refresh = (path, text) => {
    if (stateOf(readIfThere(join(root, path)), text) !== "update") return false
    save(path, marked(path, text))
    return true
  }

  let settings
  const settingsRead = part("the settings", () => {
    settings = jsonOf(root, SETTINGS)
  })
  const choices = isBefore
    ? Object.fromEntries(Object.keys(PROTECTIONS).map((name) => [name, settingsRead && !installed(root, settings, name) ? "declined" : "taken"]))
    : savedProtections(yaml)
  const taken = Object.entries(PROTECTIONS).filter(([name]) => choices[name] === "taken")

  updateHooks(root, taken, { part, refresh })

  let saved = settingsRead
  if (settingsRead) {
    const before = settings
    const words = []
    const checksums = savedParts(yaml)
    for (const [name, { words: what, settings: rules, earlier }] of taken) {
      const all = [...earlier, rules]
      // The version before the protections had the first settings of each
      const then = isBefore ? all[0] : all.find((one) => settingsChecksum(one) === checksums[settingsKey(name)])
      if (!then || then === rules || !holds(settings, then)) continue
      settings = withProtection(withoutProtection(settings, then), rules)
      words.push(`the settings for ${what}`)
    }
    if (isBefore && isSandboxOfSetup(settings)) {
      const { sandbox, ...others } = settings
      settings = others
      words.push("the sandbox (now off)")
    }
    if (settings !== before) saved = part(joined(words), () => save(SETTINGS, `${JSON.stringify(settings, null, 2)}\n`) ?? true)
  }

  part("the domain rules", () => refresh(DOMAIN_RULES, domainRules()))
  part("the instructions for the AI", () => updateBlock(root, save))

  if (saved) {
    const next = upToDate(yaml, choices)
    if (next !== yaml) {
      const words = "the format of `pipeline.yaml`"
      part(words, () => {
        if (write) writeFileSync(join(root, "pipeline.yaml"), mark + next)
        return isOldFormat(yaml)
      })
    }
  }

  const undecided = Object.keys(PROTECTIONS).filter((name) => !choices[name])
  if (undecided.length) result.waiting.push(`a new protection waits for your decision (${joined(undecided.map((name) => PROTECTIONS[name].words))})`)
  const testRuns = savedTestRuns(yaml)
  const names = offeredRepos(yaml).map((repo) => repo.name)
  const withoutRun = names.filter((name) => !testRuns[name]?.run)
  const withoutLock = names.filter((name) => ["taken", "own"].includes(testRuns[name]?.run) && !testRuns[name].lock)
  if (withoutRun.length) result.waiting.push(`the test run in GitHub waits for your decision (${joined(withoutRun)})`)
  if (withoutLock.length) result.waiting.push(`the lock in GitHub waits for your decision (${joined(withoutLock)})`)
  const move = moveToConstitution(root, yaml)
  if (move === "setup") result.waiting.push("your rules and glossary move into the constitution")
  else if (move) result.merge = move
  const autoMode = savedParts(yaml)["auto-mode"]
  // Without its checksum, the PM does not want the entries or has not saved them yet
  if (autoMode && autoMode !== parts()["auto-mode"].checksum) result.waiting.push("the auto mode entries have changed")
  return result
}

/** The files from before the constitution, below a feature folder and below the docs home. */
const OLD_IN_FEATURE = /^(?:terms\.md|knowledge-record\.json|rules\/[^./][^/]*\.md)$/
const OLD_IN_DOCS = /^docs\/(?:GLOSSARY\.md|rules\/[^./][^/]*\.md)$/

/** Which files of a folder and of these folders below it are there. */
const filesIn = (folder, ...below) => ["", ...below].flatMap((path) => (existsSync(join(folder, path)) ? readdirSync(join(folder, path)).map((name) => (path ? `${path}/${name}` : name)) : []))

/**
 * What the move to the constitution waits for: "setup", or a `{ branch, repo }` that the PM has to merge. Undefined when
 * there is nothing to move, or when it can't be told.
 */
function moveToConstitution(root, yaml) {
  try {
    const open = join(root, "features", "open")
    const features = existsSync(open) ? readdirSync(open).filter((name) => /^F-\d+$/.test(name)) : []
    if (features.some((id) => filesIn(join(open, id), "rules").some((file) => OLD_IN_FEATURE.test(file)))) return "setup"
    // the journal: a run was cut off, or what it left to do is not done
    if (existsSync(join(root, "docs", "agents", "constitution-migration.json"))) return "setup"
    const repo = docsHomeOf(yaml)
    return repo && !folderProblem(root, repo) ? moveOfDocsHome(repo.name, folderOf(root, repo)) : undefined
  } catch {
    return undefined
  }
}

function moveOfDocsHome(repo, folder) {
  const git = (...args) => execFileSync("git", ["-C", folder, ...args], { encoding: "utf8", stdio: "pipe" }).split("\n").filter(Boolean)
  let base
  try {
    base = baseOf(folder).ref
  } catch {
    // without git, or without a commit: what lies in the folder
    return filesIn(folder, "docs", "docs/rules").some((file) => OLD_IN_DOCS.test(file)) ? "setup" : undefined
  }
  if (!git("ls-tree", "-r", "--name-only", base, "docs/GLOSSARY.md", "docs/rules/").some((file) => OLD_IN_DOCS.test(file))) return undefined
  const names = git("for-each-ref", `--no-merged=${base}`, "--format=%(refname)", "refs/heads", "refs/remotes/origin")
  const branch = names.map((name) => name.replace(/^refs\/(?:heads|remotes\/origin)\//, "")).find((name) => /^constitution-migration(?:-\d+)?$/.test(name))
  return branch ? { branch, repo } : "setup"
}

/** The hooks need the file they share: when the PM changed or removed that one, they all stay. */
function updateHooks(root, taken, { part, refresh }) {
  if (taken.length === 0) return
  const state = stateOf(readIfThere(join(root, hookPath(TOOLS))), hookText(TOOLS))
  if (state !== "unchanged" && state !== "update") return
  let shared = false
  const ready = part("", () => {
    shared = refresh(hookPath(TOOLS), hookText(TOOLS))
  })
  if (!ready) return
  for (const [, { hook, hookWords }] of taken) {
    const path = hookPath(hook)
    const isUnchanged = () => stateOf(readIfThere(join(root, path)), hookText(hook)) === "unchanged"
    part(hookWords, () => refresh(path, hookText(hook)) || (shared && isUnchanged()))
  }
}

/** Exchanges the plugin's earlier wordings; everything else in the block is the PM's. */
function updateBlock(root, save) {
  const name = blockFile(root)
  const text = readIfThere(join(root, name))
  const block = text?.match(BLOCK)?.[0]
  if (!block) return false
  const next = EARLIER_WORDINGS.reduce((all, [before, now]) => all.replaceAll(before, now), block)
  if (next === block) return false
  save(name, text.replace(block, () => (hasOwnMark(block) ? withNewMark(next) : next)))
  return true
}

const MARK = /^(<!-- product-pipeline setup: )([0-9a-f]+)( -->\n)/m
/** What the mark covers: the block without its heading and without the empty lines around it. */
const covered = (block) => `${unmarked(block).replace(/^## Agent skills\n/, "").trim()}\n`
const hasOwnMark = (block) => block.match(MARK)?.[2] === checksum(covered(block))
const withNewMark = (block) => block.replace(MARK, (_, start, old, end) => `${start}${checksum(covered(block))}${end}`)

const joined = (words) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`)

/** The one line for the PM, empty when there is nothing to say. */
export function lineFor({ updated, waiting, failed, again, merge }) {
  if (again) return "Product Pipeline: run /setup once; this workspace was set up with an earlier version."
  const sentences = [
    updated.length && `workspace updated: ${joined(updated)}.`,
    waiting.length && `run /setup: ${joined(waiting)}.`,
    merge && `merge ${merge.branch} in ${merge.repo}, then your rules and glossary are in the constitution.`,
    failed.length && `not updated: ${joined(failed)}.`,
  ].filter(Boolean)
  if (sentences.length === 0) return ""
  const [first, ...others] = sentences
  return `Product Pipeline: ${[first, ...others.map((text) => text[0].toUpperCase() + text.slice(1))].join(" ")}`
}
