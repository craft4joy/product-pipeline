// The tokens of a design system in the W3C format 2025.10 (https://www.designtokens.org/tr/2025.10/format/): from the
// tokens of an export, to CSS, and one of them in the text of tokens.json without touching the others.
// `$extensions["product-pipeline"]` holds what the format has no place for: the `source` a value was converted from, which
// counts only while the value still says the same, and in `themes` each theme's value. The first theme's is `$value`.
import { isDeepStrictEqual } from "node:util"

const OWN = "product-pipeline"

type Json = Record<string, any>
type Token = { $type?: string; $value: unknown; $description?: string; $extensions?: Json }
type Themed = { [theme: string]: { value?: unknown; source?: unknown } }

const ownOf = (held: Json): Json => held.$extensions?.[OWN] ?? {}
const extension = (own: Json): { $extensions?: Json } => (Object.keys(own).length > 0 ? { $extensions: { [OWN]: own } } : {})
const description = (note: unknown): { $description?: string } => (note === undefined ? {} : { $description: String(note) })
const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null && !Array.isArray(value)

// From an export

/** The tokens of an export's `tokens.json`. Its name and version are left out: they belong to the import. */
export function toW3c({ name, version, ...groups }: Json): object {
  const themes: string[] = (groups.color?.themes ?? []).map((theme: Json) => theme.id)
  return Object.fromEntries(Object.entries(groups).map(([key, group]) => [key, key === "type" ? typeGroup(group) : tokenGroup(key, group, themes)]))
}

function tokenGroup(key: string, group: unknown, themes: string[]): object {
  if (!isObject(group)) return extension({ value: group })
  const { note, tokens = [], ...rest } = group
  return { ...description(note), ...extension(rest), ...named(key, tokens, (token) => valueToken(token, themes)) }
}

/** The tokens under names the format allows. One that stands twice in the export comes once. */
function named(group: string, tokens: Json[], convert: (token: Json) => Token): Json {
  const found: Json = {}
  for (const token of tokens) {
    const name = String(token.name).replace(/[.{}]|^\$/g, "-")
    const converted = convert(token)
    if (name !== token.name) converted.$extensions = extension({ ...ownOf(converted), name: token.name }).$extensions
    if (Object.hasOwn(found, name) && !isDeepStrictEqual(found[name], converted)) throw new Error(`tokens.json: ${group}.${name} stands twice, with different values`)
    found[name] = converted
  }
  return found
}

function valueToken({ name, value, usage, ...rest }: Json, themes: string[]): Token {
  if (!isObject(value)) return { ...convertedValue(value), ...description(usage), ...extension({ source: value, ...rest }) }
  const [first, ...others] = [...themes.filter((id) => id in value), ...Object.keys(value).filter((id) => !themes.includes(id))]
  const held: Themed = { [first]: { source: value[first] } }
  for (const id of others) held[id] = { value: convertedValue(value[id]).$value, source: value[id] }
  return { ...convertedValue(value[first]), ...description(usage), ...extension({ themes: held, ...rest }) }
}

function typeGroup({ note, fonts = [], families = {}, groups = [], ...rest }: Json): object {
  const files = fonts.map((font: Json) => ({ ...font, name: String(font.file).split("/").at(-1)!.replaceAll(".", "-") }))
  const names = Object.entries(families).map(([name, value]) => ({ name, value }))
  const styles = groups.flatMap(({ styles = [], ...group }: Json) => styles.map((style: Json) => ({ ...style, group })))
  const filled = (key: string, tokens: Json) => (Object.keys(tokens).length > 0 ? { [key]: tokens } : {})
  return {
    ...description(note),
    ...extension(rest),
    ...filled("family", named("type.family", names, ({ value }) => ({ $type: "fontFamily", $value: familyOf(String(value)), ...extension({ source: value }) }))),
    ...filled("file", named("type.file", files, ({ name, family, ...rest }) => ({ $type: "fontFamily", $value: family, ...extension(rest) }))),
    ...filled("style", named("type.style", styles, (style) => styleToken(style, families))),
  }
}

const STYLE_FIELDS = ["fontSize", "lineHeight", "fontWeight", "letterSpacing"]

function styleToken({ name, usage, ...rest }: Json, families: Json): Token {
  const source = Object.fromEntries(STYLE_FIELDS.filter((field) => field in rest).map((field) => [field, rest[field]]))
  const others = Object.fromEntries(Object.entries(rest).filter(([field]) => !STYLE_FIELDS.includes(field)))
  const family = String(rest.group.family)
  const fontFamily = family in families ? `{type.family.${family}}` : family
  return { $type: "typography", $value: typographyOf(source, fontFamily), ...description(usage), ...extension({ source, ...others }) }
}

/** The format wants the line height as a factor of the font size, and the letter spacing in px or rem. */
function typographyOf(source: Json, fontFamily: unknown): Json {
  const size = lengthOf(source.fontSize) ?? { value: parseFloat(source.fontSize) || 0, unit: "px" }
  const rounded = (value: number) => Number(value.toFixed(4))
  /** In the unit of the font size; `share` says how much of it one without a unit of its own is. */
  const inSize = (text: unknown, share: number): number => {
    const length = lengthOf(text)
    if (!length) return (parseFloat(String(text)) || 0) * (String(text).endsWith("%") ? size.value / 100 : String(text).endsWith("em") ? size.value : share)
    return length.unit === size.unit ? length.value : length.unit === "rem" ? length.value * 16 : length.value / 16
  }
  const line = source.lineHeight ?? "normal"
  return {
    fontFamily,
    fontSize: size,
    fontWeight: Number(source.fontWeight ?? 400) || source.fontWeight,
    letterSpacing: { value: rounded(inSize(source.letterSpacing ?? 0, 1)), unit: size.unit },
    // what `normal` means in most browsers
    lineHeight: line === "normal" ? 1.2 : rounded(inSize(line, size.value) / (size.value || 1)),
  }
}

const NUMBER = String.raw`-?(?:\d+\.?\d*|\.\d+)`

/** What the format can't say, such as `64ch`, becomes the number in front; its source stands next to it. */
function convertedValue(source: unknown): { $type: string; $value: unknown } {
  const text = String(source).trim()
  const color = colorOf(text)
  if (color) return { $type: "color", $value: color }
  const length = lengthOf(text)
  if (length && text !== "0") return { $type: "dimension", $value: length }
  const [, time, unit] = text.match(new RegExp(`^(${NUMBER})(ms|s)$`)) ?? []
  if (unit) return { $type: "duration", $value: { value: Number(time), unit } }
  const curve = text.match(/^cubic-bezier\(([^)]*)\)$/)?.[1].split(",").map(Number)
  if (curve?.length === 4 && !curve.some(Number.isNaN)) return { $type: "cubicBezier", $value: curve }
  const layers = text.split(/,(?![^(]*\))/).map(layerOf)
  if (layers.every((layer) => layer !== undefined)) return { $type: "shadow", $value: layers }
  return { $type: "number", $value: parseFloat(text) || 0 }
}

function lengthOf(source: unknown): { value: number; unit: string } | undefined {
  const [, value, unit] = String(source).trim().match(new RegExp(`^(${NUMBER})(px|rem)$`)) ?? []
  if (unit) return { value: Number(value), unit }
  return Number(source) === 0 ? { value: 0, unit: "px" } : undefined
}

const HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i

function colorOf(text: string): Json | undefined {
  let numbers: number[]
  if (HEX.test(text)) {
    const digits = text.length > 5 ? text.slice(1) : [...text.slice(1)].map((digit) => digit + digit).join("")
    numbers = digits.match(/../g)!.map((pair) => parseInt(pair, 16))
    if (numbers[3] !== undefined) numbers[3] = Number((numbers[3] / 255).toFixed(4))
  } else {
    const parts = text.match(/^rgba?\(([^()]*)\)$/i)?.[1].trim().split(/[\s,/]+/) ?? []
    numbers = parts.map((part, index) => (part.endsWith("%") ? (parseFloat(part) / 100) * (index < 3 ? 255 : 1) : Number(part)))
    if (numbers.length < 3 || numbers.length > 4 || numbers.some(Number.isNaN)) return undefined
  }
  const [red, green, blue, alpha = 1] = numbers
  const channels = [red, green, blue]
  return { colorSpace: "srgb", components: channels.map((channel) => Number((channel / 255).toFixed(4))), alpha, hex: hexOf(channels) }
}

const hexOf = (channels: number[]): string => `#${channels.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`

function layerOf(text: string): Json | undefined {
  const color = text.match(/rgba?\([^()]*\)|#[0-9a-f]+/i)?.[0]
  if (!color || !colorOf(color)) return undefined
  const words = text.replace(color, " ").trim().split(/\s+/)
  const lengths = words.filter((word) => word !== "inset").map(lengthOf)
  if (lengths.length < 2 || lengths.length > 4 || lengths.includes(undefined)) return undefined
  const none = { value: 0, unit: "px" }
  const [offsetX, offsetY, blur = none, spread = none] = lengths
  return { color: colorOf(color), offsetX, offsetY, blur, spread, ...(words.includes("inset") && { inset: true }) }
}

const familyOf = (text: string): string[] => (text.match(/"[^"]*"|'[^']*'|[^,]+/g) ?? []).map((name) => name.trim().replace(/^(["'])(.*)\1$/, "$2")).filter(Boolean)

/** How many usage notes the tokens hold, those of whole groups included. */
export function usageCount(tokens: object): number {
  return pointsIn(tokens).filter(({ token }) => "$description" in token).length
}

// To CSS

type Placed = { path: string[]; token: Token }

/** As an export's own `tokens.css`, without its first line. */
export function tokensCss(tokens: object): string {
  const placed = pointsIn(tokens).filter(({ token }) => "$value" in token).map(({ path, token }) => ({ path: path.split("."), token: token as Token }))
  const [files, values] = split(placed, ({ path }) => path[0] === "type" && path[1] === "file")
  const [styles, others] = split(values, isStyle)
  const [families, plain] = split(others, ({ path }) => path[0] === "type" && path[1] === "family")
  const [themed, single] = split(plain, ({ token }) => themesOf(token) !== undefined)

  const listed: string[] = (ownOf((tokens as Json).color ?? {}).themes ?? []).map((theme: Json) => theme.id)
  const themes = [...new Set([...listed, ...themed.flatMap(({ token }) => Object.keys(themesOf(token)!))])]
  const line = (item: Placed, value: string, isNoted: boolean) => `  --${cssName(item)}: ${value};${isNoted && item.token.$description ? ` /* ${item.token.$description.replaceAll("*/", "* /")} */` : ""}`
  return [
    ...themes.map((theme, index) => {
      const own = themed.filter(({ token }) => theme in themesOf(token)!)
      return block(`${index === 0 ? ":root, " : ""}[data-theme="${theme}"]`, own.map((item) => line(item, valueIn(item.token, theme), index === 0)))
    }),
    block(":root", [...single, ...families, ...styles].map((item) => line(item, valueIn(item.token), true))),
    ...styles.map((item) => styleClass(item)),
    ...files.map(({ token }) => fontFace(token)),
  ].join("")
}

function split<T>(items: T[], fits: (item: T) => boolean): [T[], T[]] {
  return [items.filter(fits), items.filter((item) => !fits(item))]
}

const block = (selector: string, lines: string[]): string => (lines.length > 0 ? `${selector} {\n${lines.join("\n")}\n}\n` : "")
const isStyle = ({ path, token }: Placed): boolean => token.$type === "typography" || (path[0] === "type" && path[1] === "style")

/** Without the group, as an export names it; a name the format forbids is the one it had. */
function cssName({ path, token }: Placed): string {
  const name = [...path.slice(1, -1), ownOf(token).name ?? path.at(-1)].join("-")
  if (path[0] !== "type") return path.length > 1 ? name : path[0]
  return name.replace(/^family-/, "font-").replace(/^style-/, "text-")
}

const themesOf = (token: Json): Themed | undefined => ownOf(token).themes

/** The value of a token as CSS, in a theme or in the first one. */
export function valueIn(token: Json, theme?: string): string {
  const { source, themes } = ownOf(token) as { source?: unknown; themes?: Themed }
  const first = themes && Object.keys(themes)[0]
  const held = themes?.[theme ?? first!]
  if (held) return cssOf(held.value ?? token.$value, held.source)
  if (isObject(token.$value) && "fontSize" in token.$value) {
    const { size, line, weight, family } = styleOf(token)
    return `${weight} ${size}/${line} ${family}`
  }
  return cssOf(token.$value, source)
}

/** The value as CSS: as its source wrote it while that still says the same, else from the value itself. */
function cssOf(value: unknown, source?: unknown): string {
  if (source !== undefined) {
    const text = String(source)
    if (isDeepStrictEqual(convertedValue(source).$value, value) || (Array.isArray(value) && isDeepStrictEqual(familyOf(text), value))) return text
    // the unit the format does not know stays
    const unit = typeof value === "number" && text.trim().match(new RegExp(`^${NUMBER}([a-z%]+)$`, "i"))?.[1]
    if (unit) return `${value}${unit}`
  }
  if (typeof value === "string") return value.replace(/\{([^{}]+)\}/g, (_, path) => `var(--${cssName({ path: path.split("."), token: { $value: "" } })})`)
  if (Array.isArray(value)) {
    if (value.length > 0 && value.every((part) => typeof part === "number")) return `cubic-bezier(${value.join(",")})`
    return value.map((part) => (typeof part === "string" && /[^\w-]/.test(part) && !part.startsWith("{") ? JSON.stringify(part) : cssOf(part))).join(", ")
  }
  if (!isObject(value)) return String(value)
  if ("components" in value) return colorCss(value)
  if ("unit" in value) return `${value.value}${value.unit}`
  if ("offsetX" in value) return [...(value.inset ? ["inset"] : []), ...["offsetX", "offsetY", "blur", "spread", "color"].map((field) => cssOf(value[field]))].join(" ")
  // a border and a transition, in the order of their fields
  return Object.values(value).map((part) => cssOf(part)).join(" ")
}

function colorCss({ colorSpace, components, alpha = 1, hex }: Json): string {
  if (colorSpace !== "srgb") return hex ?? `color(${colorSpace} ${components.join(" ")} / ${alpha})`
  const channels = components.map((part: unknown) => Math.round((Number(part) || 0) * 255))
  return alpha === 1 ? hexOf(channels) : `rgba(${channels.join(",")},${alpha})`
}

type Style = { family: string; size: string; line: string; weight: string; spacing?: string }

function styleOf({ $value, $extensions }: Json): Style {
  const { source } = ownOf({ $extensions })
  const isSource = source && isDeepStrictEqual(typographyOf(source, $value.fontFamily), $value)
  const { fontSize, lineHeight = "normal", fontWeight = 400, letterSpacing } = isSource ? source : $value
  return { family: cssOf($value.fontFamily), size: cssOf(fontSize), line: cssOf(lineHeight), weight: cssOf(fontWeight), ...(letterSpacing !== undefined && { spacing: cssOf(letterSpacing) }) }
}

function styleClass(item: Placed): string {
  const { family, size, line, weight, spacing } = styleOf(item.token)
  const lines = [`font-family: ${family}`, `font-size: ${size}`, `line-height: ${line}`, `font-weight: ${weight}`, ...(spacing === undefined ? [] : [`letter-spacing: ${spacing}`])]
  return block(`.${ownOf(item.token).name ?? item.path.at(-1)}`, lines.map((text) => `  ${text};`))
}

const FORMATS: Json = { ttf: "truetype", otf: "opentype" }

function fontFace({ $value, $extensions }: Token): string {
  const { file, weight, style, unicodeRange } = ownOf({ $extensions })
  const ending = String(file).split(".").at(-1)!
  return block("@font-face", [
    `  font-family: ${JSON.stringify($value)};`,
    `  src: url("${file}") format("${FORMATS[ending] ?? ending}");`,
    ...(weight === undefined ? [] : [`  font-weight: ${weight};`]),
    ...(style === undefined ? [] : [`  font-style: ${style};`]),
    "  font-display: swap;",
    ...(unicodeRange === undefined ? [] : [`  unicode-range: ${unicodeRange};`]),
  ])
}

// One token in the text of tokens.json

/** The tokens of the file, and under a group's own path what the group says of itself, such as its themes. */
export const tokensIn = (text: string): { path: string; token: Json }[] => pointsIn(JSON.parse(withoutMark(text)))

const withoutMark = (text: string): string => text.replace(/^\uFEFF/, "")

function pointsIn(tokens: object, path: string[] = []): { path: string; token: Json }[] {
  if ("$value" in tokens) return [{ path: path.join("."), token: tokens }]
  const [own, below] = split(Object.entries(tokens), ([name]) => name.startsWith("$"))
  return [
    ...(own.length > 0 && path.length > 0 ? [{ path: path.join("."), token: Object.fromEntries(own) }] : []),
    ...below.flatMap(([name, held]) => (isObject(held) ? pointsIn(held, [...path, name]) : [])),
  ]
}

/** `value` is where the value starts, `end` is behind it. */
type Member = { name: string; start: number; value: number; end: number }

/** The members of the object that starts at `at`, in a text that is valid JSON. */
function membersOf(text: string, at: number): Member[] {
  const next = (from: number) => from + text.slice(from).search(/[^\s,:]/)
  const members: Member[] = []
  for (let start = next(at + 1); text[start] !== "}"; start = next(members.at(-1)!.end)) {
    const nameEnd = endOfValue(text, start)
    const value = next(nameEnd)
    members.push({ name: JSON.parse(text.slice(start, nameEnd)), start, value, end: endOfValue(text, value) })
  }
  return members
}

function endOfValue(text: string, start: number): number {
  let depth = 0
  // a string, a bracket, or a plain word such as a number
  const parts = /"(?:[^"\\]|\\.)*"|[{}[\]]|[^\s,:{}[\]"]+/g
  parts.lastIndex = start
  for (let part = parts.exec(text); part; part = parts.exec(text)) {
    if (/^[{[]$/.test(part[0])) depth += 1
    if (/^[}\]]$/.test(part[0])) depth -= 1
    if (depth === 0) return parts.lastIndex
  }
  throw new Error("tokens.json ends too early")
}

/** The text with the token as given, or with what a group says of itself; null takes it out. Every other byte stays. */
export function withToken(text: string, path: string[], token: object | null): string {
  const mark = text.startsWith("\uFEFF") ? "\uFEFF" : ""
  const old = withoutMark(text)
  const held = tokensIn(old).find((held) => held.path === path.join("."))?.token
  if ((token && "$value" in token) || (held && "$value" in held)) return mark + (token ? withMember(old, path, token) : withoutMember(old, path))
  // a group: only what it says of itself, not the tokens in it
  let next = old
  for (const name of Object.keys(held ?? {})) if (!token || !(name in token)) next = withoutMember(next, [...path, name])
  for (const [name, value] of Object.entries(token ?? {})) if (!isDeepStrictEqual(held?.[name], value)) next = withMember(next, [...path, name], value)
  return mark + next
}

function withMember(text: string, path: string[], value: unknown): string {
  let at = text.indexOf("{")
  for (const [depth, name] of path.entries()) {
    const members = membersOf(text, at)
    const found = members.find((member) => member.name === name)
    const isLast = depth === path.length - 1
    if (found && isLast) return text.slice(0, found.value) + rendered(text, value, depth + 1) + text.slice(found.end)
    if (found) {
      at = found.value
      continue
    }
    const below = path.slice(depth + 1).reduceRight((held: unknown, name) => ({ [name]: held }), value)
    const { lineEnd, indent } = layoutOf(text)
    const member = `${JSON.stringify(name)}:${lineEnd && " "}${rendered(text, below, depth + 1)}`
    const last = members.at(-1)
    if (last) return `${text.slice(0, last.end)},${lineEnd}${indent.repeat(depth + 1)}${member}${text.slice(last.end)}`
    return `${text.slice(0, at + 1)}${lineEnd}${indent.repeat(depth + 1)}${member}${lineEnd}${indent.repeat(depth)}${text.slice(text.indexOf("}", at))}`
  }
  return text
}

/** An object that is empty after it goes too. */
function withoutMember(text: string, path: string[]): string {
  let at = text.indexOf("{")
  for (const name of path.slice(0, -1)) {
    const found = membersOf(text, at).find((member) => member.name === name)
    if (!found) return text
    at = found.value
  }
  const members = membersOf(text, at)
  const index = members.findIndex((member) => member.name === path.at(-1))
  if (index < 0) return text
  if (members.length === 1) return path.length > 1 ? withoutMember(text, path.slice(0, -1)) : `${text.slice(0, at)}{}${text.slice(endOfValue(text, at))}`
  const next = members[index + 1]
  return next ? text.slice(0, members[index].start) + text.slice(next.start) : text.slice(0, members[index - 1].end) + text.slice(members[index].end)
}

/** How the file is written; a file in one line has no line end and no indent. */
function layoutOf(text: string): { lineEnd: string; indent: string } {
  const [, lineEnd = "", indent = ""] = text.match(/\{[ \t]*(\r?\n)([ \t]*)"/) ?? []
  return { lineEnd: lineEnd || (text.trim() === "{}" ? "\n" : ""), indent: indent || (text.trim() === "{}" ? "  " : "") }
}

function rendered(text: string, value: unknown, depth: number): string {
  const { lineEnd, indent } = layoutOf(text)
  return lineEnd ? JSON.stringify(value, null, indent).replaceAll("\n", lineEnd + indent.repeat(depth)) : JSON.stringify(value)
}
