import { readFile, readdir } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { Plugin, Skill } from "@opencode/plugin"
import { buildAllowedRoots, candidatePaths, isInsideRoots, shellPathTokens, validateWriteCodeRepo } from "./boundary.ts"

const SKILLS_DIR = fileURLToPath(new URL("../skills", import.meta.url))

const DANGEROUS_GIT_PATTERNS: RegExp[] = [
  /push( .*)?( --force| --mirror| -f( |$)| \+)/,
  /push .*\b(main|master|trunk)\b/,
  /\bgit reset --hard\b/,
  /\breset --hard\b/,
  /\bgit clean -f\b/,
  /\bgit branch -D\b/,
  /\bgit checkout \.( |$)/,
  /\bgit restore \.( |$)/,
]

const ENV_NAME = /\.env(\.[A-Za-z0-9_-]+)*/g
const SAFE_ENV_SUFFIX = /\.(example|sample|template)$/

function asString(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function toolName(event: any): string {
  return asString(event?.tool ?? event?.name ?? event?.toolName).toLowerCase()
}

function commandText(event: any): string {
  const input = event?.input ?? {}
  return asString(input.command ?? input.cmd ?? input.script)
}

function filePath(event: any): string {
  const input = event?.input ?? {}
  return asString(input.filePath ?? input.file_path ?? input.path)
}

function checkDangerousGit(command: string) {
  if (!command) return
  for (const pattern of DANGEROUS_GIT_PATTERNS) {
    if (pattern.test(command)) {
      throw new Error(
        `BLOCKED: this command matches the guarded pattern '${pattern}'. The user has prevented you from running it; say so and let them run it themselves if it is wanted.`,
      )
    }
  }
}

function checkWorkspaceScope(target: string, allowedRoots: readonly string[]) {
  if (!target || allowedRoots.length === 0) return
  if (!isInsideRoots(target, allowedRoots)) {
    throw new Error(
      `BLOCKED: '${target}' is outside the opened folder (${allowedRoots.join(", ")}). File access outside the opened folder is not allowed.`,
    )
  }
}

// Judge every path candidate of a tool call: by channel, not by the host's
// native permission surface. Free-text values are never scanned (boundary.ts).
function checkChannelScope(
  name: string,
  input: unknown,
  allowedRoots: readonly string[],
) {
  for (const candidate of candidatePaths(name, input)) {
    checkWorkspaceScope(candidate, allowedRoots)
  }
}

function checkSecrets(target: string) {
  if (!target) return
  const hits = target.match(ENV_NAME) ?? []
  for (const hit of hits) {
    if (SAFE_ENV_SUFFIX.test(hit)) continue
    throw new Error(
      `BLOCKED: direct access to '${hit}' is not allowed (read, write, change, delete). Read secrets from the environment instead.`,
    )
  }
}

function unquote(value: string): string {
  const text = value.trim()
  if (text.startsWith('"') && text.endsWith('"')) {
    try {
      return JSON.parse(text) as string
    } catch {
      return text.slice(1, -1)
    }
  }
  if (text.startsWith("'") && text.endsWith("'")) {
    return text.slice(1, -1).replaceAll("''", "'")
  }
  return text
}

function frontmatterField(header: string, key: string): string | undefined {
  const match = header.match(new RegExp(`^${key}:[ \\t]*(.*)$`, "m"))
  return match ? unquote(match[1] ?? "") : undefined
}

function parseSkill(id: string, raw: string) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  const header = match?.[1] ?? ""
  const content = match ? raw.slice(match[0].length) : raw
  const name = frontmatterField(header, "name") || id
  const description = frontmatterField(header, "description") || ""
  const disabled = frontmatterField(header, "disable-model-invocation")
  return {
    id,
    name,
    description,
    content,
    autoinvoke: disabled !== "true",
  }
}

async function registerSkills(ctx: any) {
  const entries = await readdir(SKILLS_DIR, { withFileTypes: true })
  const skills: Array<ReturnType<typeof parseSkill> & { path: string }> = []

  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const skillPath = join(SKILLS_DIR, entry.name, "SKILL.md")
    let raw: string
    try {
      raw = await readFile(skillPath, "utf8")
    } catch {
      continue
    }
    skills.push({ ...parseSkill(entry.name, raw), path: skillPath })
  }

  await ctx.skill.transform((editor: any) => {
    for (const skill of skills) {
      editor.add({
        id: Skill.ID.make(skill.id),
        name: Skill.Name.make(skill.name),
        description: skill.description,
        autoinvoke: skill.autoinvoke,
        path: Skill.Info.fields.path.make(skill.path),
        content: skill.content,
      })
    }
  })
}

export default Plugin.define({
  id: "product-pipeline",
  async setup(ctx) {
    // The opened folder is the only allowed root, captured once for the run.
    // Never process.cwd(): the server's working directory can differ from it.
    // Explicitly added folders and the OS temp root join it: tooling needs both.
    const root = asString(ctx.location?.directory ?? ctx.location?.project?.directory)
    const additions = Array.isArray(ctx.options?.additionalDirectories)
      ? (ctx.options.additionalDirectories as unknown[]).filter(
          (value): value is string => typeof value === "string",
        )
      : []
    const tempRoots = process.platform === "win32" ? [tmpdir()] : [tmpdir(), "/tmp"]
    const allowedRoots = buildAllowedRoots({ root, additions, temp: tempRoots })

    // write-code.repo may not point outside the workspace: the configuration is
    // refused, and file access never carves it out (it follows allowedRoots).
    if (root) {
      try {
        const profile = await readFile(join(root, "pipeline.yaml"), "utf8")
        const configured = validateWriteCodeRepo(root, profile)
        if (configured && !configured.allowed) {
          console.warn(
            `product-pipeline: write-code.repo '${configured.repo}' is outside the workspace (${root}); it is not allowed and its files stay out of reach.`,
          )
        }
      } catch {
        // No profile: nothing configured, nothing to refuse.
      }
    }

    try {
      await registerSkills(ctx)
    } catch (error) {
      console.warn("product-pipeline: could not register the shared skills", error)
    }

    await ctx.tool.hook("execute.before", (event: any) => {
      const name = toolName(event)
      const command = commandText(event)
      const path = filePath(event)
      const input = event?.input ?? {}

      // Shell/bash tool: guard dangerous git + secret access in command.
      if (name === "bash" || name === "shell") {
        checkDangerousGit(command)
        checkSecrets(`${command} ${path}`)
      } else if (["read", "edit", "write", "multiedit", "patch", "notebookedit"].includes(name)) {
        // File tools: guard secret file access by path.
        checkSecrets(path)
      }

      // Every path-bearing channel is judged for workspace scope: file tools,
      // shell commands and cwd, glob/grep roots, subagent launches, MCP and
      // custom tools. Subagent inner calls arrive as their own events.
      checkChannelScope(name, input, allowedRoots)
    })

    // Shell working directory: a `cd` or a shell started outside the opened
    // folder is the same reach as a file path outside it.
    if (typeof ctx.shell?.hook === "function") {
      await ctx.shell.hook("create.before", (event: any) => {
        const cwd = asString(event?.cwd)
        checkWorkspaceScope(cwd, allowedRoots)
        const command = asString(event?.command)
        for (const token of shellPathTokens(command, { base: cwd || root })) {
          checkWorkspaceScope(token, allowedRoots)
        }
      })
    }
  },
})
