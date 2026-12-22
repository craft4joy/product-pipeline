// Folder boundary: the file tools stay inside the workspace, the temp folder and the folders the PM added.
// Checks exact paths only. It never reads the text of a shell command; those are the sandbox's job.
// Also runs when a folder is added with /add-dir, to remember it for that session.
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs"
import { homedir, tmpdir } from "node:os"
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path"
import { hook } from "./hook-tools.mjs"

const READING = new Set(["Read", "Grep", "Glob", "LSP"])
const WRITING = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"])

hook("Folder boundary", (call) => {
  if (call.hook_event_name === "DirectoryAdded") return remember(call)
  if (!READING.has(call.tool_name) && !WRITING.has(call.tool_name)) return

  const workspace = process.env.CLAUDE_PROJECT_DIR || call.cwd
  const path = resolve(call.cwd, target(call.tool_name, call.tool_input))
  const allowed = [...changeable(workspace), ...(READING.has(call.tool_name) ? readable(workspace) : [])]
  if (allowed.some((root) => isInside(path, root))) return
  if (addedFolders(workspace, call.session_id).some((root) => isInside(path, root))) return
  return (
    `${path} lies outside the workspace. The PM can add its folder for this session with /add-dir, ` +
    "or permanently under permissions.additionalDirectories in .claude/settings.local.json."
  )
})

function target(tool, input) {
  const path = input.file_path ?? input.notebook_path ?? input.filePath ?? input.path ?? "."
  if (tool !== "Glob") return path
  const fixed = input.pattern.split(/[*?[{]/)[0] // a pattern may lead out of its folder: "../x/*.md"
  return isAbsolute(fixed) ? fixed : join(path, fixed)
}

function claudeFolder() {
  return process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude")
}

/** Claude Code keeps what belongs to a workspace in a folder named after its path. */
function ownProject(workspace) {
  return join(claudeFolder(), "projects", workspace.replace(/[^A-Za-z0-9]/g, "-"))
}

function changeable(workspace) {
  const claude = claudeFolder()
  return [workspace, tmpdir(), "/tmp", join(claude, "settings.json"), join(claude, "settings.local.json"), join(claude, "plans"), join(ownProject(workspace), "memory")]
}

/** What Claude Code itself needs. */
function readable(workspace) {
  return [...["plugins", "skills", "agents", "commands", "rules", "output-styles", "CLAUDE.md"].map((name) => join(claudeFolder(), name)), ownProject(workspace)]
}

/** Not from the shared .claude/settings.json: a repo must not widen the PM's boundary. Claude Code does the same. */
function addedFolders(workspace, session) {
  const settings = [join(claudeFolder(), "settings.json"), join(workspace, ".claude", "settings.local.json")]
  const saved = settings.flatMap((file) => json(file)?.permissions?.additionalDirectories ?? [])
  return [...saved.map((dir) => resolve(workspace, dir.replace(/^~(?=$|\/)/, homedir()))), ...(json(sessionFile(session)) ?? [])]
}

function sessionFile(session) {
  return join(tmpdir(), `product-pipeline-folders-${String(session).replace(/[^\w-]/g, "")}.json`)
}

function remember({ session_id, directory }) {
  writeFileSync(sessionFile(session_id), JSON.stringify([...(json(sessionFile(session_id)) ?? []), directory]))
}

function json(file) {
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : undefined
}

function isInside(path, root) {
  const way = relative(realPath(root), realPath(path))
  return way === "" || (way.split(/[/\\]/)[0] !== ".." && !isAbsolute(way))
}

/** Follows links, also when the last parts of the path do not exist yet. */
function realPath(path) {
  if (existsSync(path)) return realpathSync(path)
  const parent = dirname(path)
  return parent === path ? path : join(realPath(parent), basename(path))
}
