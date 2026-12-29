/** The header lines of a file of the idea backlog, `Name: value` between the title and the first section. */
export type Header = { title: string | undefined; values: Record<string, string>; other: string[]; body: string }

/** Tolerant, because the PM may edit the file: a line it does not know stays in `other`, and no line is required. */
export function readHeader(text: string, titleId: RegExp, known: readonly string[]): Header {
  const lines = text.replace(/\r\n/g, "\n").split("\n")
  const end = lines.findIndex((line) => line.startsWith("## "))
  const header = (end < 0 ? lines : lines.slice(0, end)).filter((line) => line.trim() !== "")
  const values: Record<string, string> = {}
  const other: string[] = []
  let title: string | undefined
  for (const line of header) {
    if (title === undefined && line.startsWith("# ")) {
      title = line.slice(2).replace(titleId, "").trim()
      continue
    }
    const [, name, value] = line.match(/^([^:]+):(.*)$/) ?? []
    if (known.includes(name) && values[name] === undefined) values[name] = value.trim()
    else other.push(line)
  }
  return { title, values, other, body: end < 0 ? "" : lines.slice(end).join("\n") }
}

/** Only lines with a value are written. */
export function renderHeader(title: string, values: [string, string][], other: string[]): string {
  const lines = values.filter(([, value]) => value !== "").map(([name, value]) => `${name}: ${value}`)
  return `# ${title}\n\n${[...lines, ...other].join("\n")}\n`
}

const split = (text: string, separator: string): string[] => text.split(separator).map((word) => word.trim()).filter(Boolean)
export const words = (text: string): string[] => split(text, ",")
/** What triage suggested or did and must not come again; a name in it may hold a comma. */
export const readNotAgain = (text: string): string[] => split(text, ";")
export const renderNotAgain = (notAgain: string[]): string => notAgain.join("; ")

export const oneLine = (text: string): string => text.replace(/\s+/g, " ").trim()
