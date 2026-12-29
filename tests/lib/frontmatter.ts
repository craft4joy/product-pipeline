import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

/** The `key: value` lines between the first two `---` lines of a markdown file. */
export function frontmatter(text: string): Record<string, string> {
  const lines = text.split("\n")
  if (lines[0] !== "---") return {}
  const end = lines.indexOf("---", 1)
  const result: Record<string, string> = {}
  for (const line of lines.slice(1, end === -1 ? undefined : end)) {
    const match = line.match(/^([A-Za-z-]+):\s*(.*)$/)
    if (match) result[match[1]] = match[2].trim()
  }
  return result
}

const READ_ONLY_TOOLS = new Set(["Read", "Grep", "Glob"])
/** What single agents may do beyond reading: work with the plugin's scripts, or write their own result. */
const MORE_TOOLS: Record<string, string[]> = { "constitution-checker": ["Bash"], "test-engineer": ["Write"], "functional-tester": ["Write", "Edit", "Bash"] }

/** Problems with the frontmatter of every skill and agent of the plugin at `root`. */
export function frontmatterProblems(root: string): string[] {
  const problems: string[] = []
  const skills = existsSync(join(root, "skills")) ? readdirSync(join(root, "skills"), { withFileTypes: true }).filter((e) => e.isDirectory()) : []
  for (const { name } of skills) {
    const file = `skills/${name}/SKILL.md`
    if (!existsSync(join(root, file))) problems.push(`${file}: missing`)
    else check(file, frontmatter(readFileSync(join(root, file), "utf8")), name)
  }
  const agents = existsSync(join(root, "agents")) ? readdirSync(join(root, "agents")).filter((n) => n.endsWith(".md")) : []
  for (const name of agents) {
    const file = `agents/${name}`
    const data = frontmatter(readFileSync(join(root, file), "utf8"))
    check(file, data, name.replace(/\.md$/, ""))
    if (!data.model) problems.push(`${file}: model is missing`)
    const tools = (data.tools ?? "").split(",").map((tool) => tool.trim()).filter(Boolean)
    if (tools.length === 0) problems.push(`${file}: tools is missing`)
    for (const tool of tools) if (!READ_ONLY_TOOLS.has(tool) && !MORE_TOOLS[data.name]?.includes(tool)) problems.push(`${file}: tool ${tool} is not read-only`)
  }
  return problems

  function check(file: string, data: Record<string, string>, expectedName: string): void {
    if (data.name !== expectedName) problems.push(`${file}: name is '${data.name ?? ""}', expected '${expectedName}'`)
    if (!data.description) problems.push(`${file}: description is missing`)
    if (/^[^"'].*: /.test(data.description ?? "")) problems.push(`${file}: description has a colon; put it in quotes`)
  }
}
