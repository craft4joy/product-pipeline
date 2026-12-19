import { readFile, readdir } from "node:fs/promises"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { Plugin, Skill } from "@opencode/plugin"

const SKILLS_DIR = fileURLToPath(new URL("../skills", import.meta.url))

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
    try {
      await registerSkills(ctx)
    } catch (error) {
      console.warn("product-pipeline: could not register the shared skills", error)
    }

    await ctx.tool.hook("execute.before", (event: any) => {
      const name = toolName(event)
      const command = commandText(event)
      const path = filePath(event)

      // Shell/bash tool: guard secret access in command.
      if (name === "bash" || name === "shell") {
        checkSecrets(`${command} ${path}`)
      } else if (["read", "edit", "write", "multiedit", "patch", "notebookedit"].includes(name)) {
        // File tools: guard secret file access by path.
        checkSecrets(path)
      }
    })
  },
})
