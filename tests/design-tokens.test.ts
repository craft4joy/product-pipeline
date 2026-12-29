import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
import { tokensCss, tokensIn, toW3c, usageCount, withToken } from "../scripts/design-tokens.ts"

const EXPORT = join(import.meta.dirname, "fixtures", "design-export")
const source = JSON.parse(readFileSync(join(EXPORT, "tokens.json"), "utf8"))
const css = readFileSync(join(EXPORT, "tokens.css"), "utf8")
const OWN = "product-pipeline"
/** Any object of the converted tokens; the shape is what the tests check. */
type Loose = any
const converted = (): Loose => toW3c(source)

describe("toW3c", () => {
  test("a colour with themes: the first is $value, each keeps its source, the usage note is the description", () => {
    assert.deepEqual(converted().color.action, {
      $type: "color",
      $value: { colorSpace: "srgb", components: [0.1216, 0.3725, 0.6588], alpha: 1, hex: "#1f5fa8" },
      $description: "The one main action of a view.",
      $extensions: {
        [OWN]: { themes: { day: { source: "#1f5fa8" }, night: { value: { colorSpace: "srgb", components: [0.6118, 0.7686, 0.9412], alpha: 1, hex: "#9cc4f0" }, source: "#9cc4f0" } } },
      },
    })
    const { alpha, hex } = converted().color.line.$value
    assert.deepEqual([alpha, hex], [0.1, "#0a1e32"])
  })

  test("a length, a time, and a length the format does not know", () => {
    const { spacing, tempo, size } = converted()
    assert.deepEqual([spacing["space-1"].$type, spacing["space-1"].$value], ["dimension", { value: 4, unit: "px" }])
    assert.deepEqual([tempo["tempo-fast"].$type, tempo["tempo-fast"].$value], ["duration", { value: 120, unit: "ms" }])
    assert.deepEqual([size.measure.$type, size.measure.$value, size.measure.$extensions[OWN].source], ["number", 64, "64ch"])
  })

  test("a shadow is a list of layers in each theme", () => {
    const shadow = converted().shadow["shadow-overlay"]
    const px = (value: number) => ({ value, unit: "px" })
    assert.equal(shadow.$type, "shadow")
    assert.deepEqual(shadow.$value.map(({ color, ...lengths }: Loose) => [color.alpha, lengths]), [
      [0.08, { offsetX: px(0), offsetY: px(2), blur: px(6), spread: px(0) }],
      [0.18, { offsetX: px(0), offsetY: px(18), blur: px(48), spread: px(0) }],
    ])
    assert.equal(shadow.$extensions[OWN].themes.night.value.length, 1)
  })

  test("a type style is typography: the line height a factor, the letter spacing in px, the family a reference", () => {
    const style = converted().type.style["type-body"]
    assert.equal(style.$type, "typography")
    assert.deepEqual(style.$value, { fontFamily: "{type.family.sans}", fontSize: { value: 16, unit: "px" }, fontWeight: 400, letterSpacing: { value: -0.16, unit: "px" }, lineHeight: 1.5 })
    assert.equal(style.$extensions[OWN].sample, "The boat leaves at noon.")
    assert.deepEqual(converted().type.family.sans.$value, ["Harbor Sans", "system-ui", "sans-serif"])
  })

  test("every usage note, group note, theme and font file is kept", () => {
    const tokens = converted()
    assert.equal(usageCount(tokens), 8)
    assert.equal(tokens.shadow.$description, "Only for what floats above the page.")
    assert.deepEqual(tokens.color.$extensions[OWN].themes, source.color.themes)
    assert.equal(tokens.type.file["Harbor-Latin-woff2"].$extensions[OWN].unicodeRange, "U+20-7E")
  })

  test("fields and groups it does not know are kept, and a name the format forbids", () => {
    const tokens: Loose = toW3c({ color: { tokens: [] }, motion: { feel: "calm", tokens: [{ name: "half.step", value: "ease", since: 2 }] }, brand: ["a", "b"] })
    assert.deepEqual(tokens.motion.$extensions[OWN], { feel: "calm" })
    assert.deepEqual(tokens.motion["half-step"].$extensions[OWN], { source: "ease", since: 2, name: "half.step" })
    assert.deepEqual(tokens.brand.$extensions[OWN], { value: ["a", "b"] })
    assert.match(tokensCss(tokens), /--half\.step: ease;/)
  })

  test("a token can have a name that every object knows", () => {
    assert.deepEqual(Object.keys((toW3c({ spacing: { tokens: [{ name: "constructor", value: "4px" }] } }) as Loose).spacing), ["constructor"])
  })

  test("a token that stands twice comes once; with two values it stops", () => {
    const twice = (value: string) => ({ color: { tokens: [] }, spacing: { tokens: [{ name: "pad", value: "4px" }, { name: "pad", value }] } })
    assert.deepEqual(Object.keys((toW3c(twice("4px")) as Loose).spacing), ["pad"])
    assert.throws(() => toW3c(twice("8px")), /spacing\.pad stands twice/)
  })
})

describe("tokensCss", () => {
  const withoutTitle = (text: string) => text.slice(text.indexOf("\n") + 1)

  test("the same names and values as the export's own file", () => {
    assert.equal(tokensCss(converted()), withoutTitle(css))
  })

  test("a value changed by hand counts, not the source it came from", () => {
    const tokens = converted()
    tokens.color.action.$value = { colorSpace: "srgb", components: [1, 0, 0] }
    tokens.color.action.$extensions[OWN].themes.night.value = { colorSpace: "srgb", components: [0, 0, 1], alpha: 0.5 }
    tokens.size.measure.$value = 50
    tokens.type.style["type-body"].$value.fontSize.value = 20
    tokens.shadow["shadow-overlay"].$value.length = 1

    const text = tokensCss(tokens)
    for (const line of ["--action: #ff0000;", "--action: rgba(0,0,255,0.5);", "--measure: 50ch;", "--text-type-body: 400 20px/1.5 var(--font-sans);", "--shadow-overlay: 0px 2px 6px 0px rgba(10,30,50,0.08);"]) assert.ok(text.includes(line), `${line}\n${text}`)
  })

  test("tokens written by hand: plain text, a reference, a deeper group, an end of a comment in a note", () => {
    const text = tokensCss({ color: { brand: { deep: { $value: "green", $description: "a */ b" } }, link: { $value: "{color.brand.deep}" } } })
    assert.equal(text, ":root {\n  --brand-deep: green; /* a * / b */\n  --link: var(--brand-deep);\n}\n")
  })
})

describe("one token in the text of the file", () => {
  const TEXT = '{\n    "color": {\n        "a": { "$value": "x}\\"" },\n        "b" : {"$value":1}\n    }\n}\n'

  test("a changed one leaves every other byte", () => {
    const next = withToken(TEXT, ["color", "a"], { $value: 2 })
    assert.equal(next, TEXT.replace('{ "$value": "x}\\"" }', '{\n            "$value": 2\n        }'))
  })

  test("a new one goes to the end of its group, a new group to the end of the file", () => {
    const next = withToken(withToken(TEXT, ["color", "c"], { $value: 3 }), ["size", "s"], { $value: 4 })
    assert.ok(next.startsWith(TEXT.slice(0, TEXT.indexOf("\n    }\n}"))))
    assert.deepEqual(tokensIn(next).map(({ path }) => path), ["color.a", "color.b", "color.c", "size.s"])
  })

  test("a removed one takes its comma, and its group with the last one", () => {
    assert.equal(withToken(TEXT, ["color", "a"], null), '{\n    "color": {\n        "b" : {"$value":1}\n    }\n}\n')
    assert.equal(withToken(TEXT, ["color", "b"], null), '{\n    "color": {\n        "a": { "$value": "x}\\"" }\n    }\n}\n')
    assert.deepEqual(JSON.parse(withToken('{"color":{"a":{"$value":1}},"size":{"s":{"$value":2}}}', ["size", "s"], null)), { color: { a: { $value: 1 } } })
  })

  test("what a group says of itself changes without its tokens", () => {
    const next = withToken(TEXT, ["color"], { $description: "Calm." })
    assert.deepEqual(tokensIn(next).map(({ path }) => path), ["color", "color.a", "color.b"])
    assert.deepEqual(JSON.parse(withToken(next, ["color"], null)), JSON.parse(TEXT))
  })
})
