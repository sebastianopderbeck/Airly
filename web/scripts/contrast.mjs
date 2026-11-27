import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const MIN_RATIO = 4.5
const GRAPHIC_MIN_RATIO = 3
const TRANSPARENT = { r: 0, g: 0, b: 0, a: 0 }
const tokensPath = join(dirname(fileURLToPath(import.meta.url)), '../src/design-system/tokens.css')
const css = readFileSync(tokensPath, 'utf8')

const themeTokens = (theme) => {
  const blocks = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
  const tokens = {}
  for (const [, selector, body] of blocks) {
    const matches = selector.includes(`[data-theme='${theme}']`)
    if (!matches) continue
    for (const [, name, value] of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
      tokens[name] = value.trim()
    }
  }
  return tokens
}

const parseLiteral = (value) => {
  if (value === 'transparent') return TRANSPARENT
  const hex = value.match(/^#([0-9a-f]{6})$/i)
  if (hex) {
    const n = parseInt(hex[1], 16)
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 }
  }
  const rgba = value.match(/^rgba?\(([^)]+)\)$/i)
  if (rgba) {
    const [r, g, b, a = 1] = rgba[1].split(',').map((part) => Number(part.trim()))
    return { r, g, b, a }
  }
  return null
}

const mix = (first, second, share) => {
  const alpha = first.a * share + second.a * (1 - share)
  if (alpha === 0) return TRANSPARENT
  const channel = (key) => (first[key] * first.a * share + second[key] * second.a * (1 - share)) / alpha
  return { r: channel('r'), g: channel('g'), b: channel('b'), a: alpha }
}

const composite = (top, base) => ({
  r: top.r * top.a + base.r * (1 - top.a),
  g: top.g * top.a + base.g * (1 - top.a),
  b: top.b * top.a + base.b * (1 - top.a),
  a: 1,
})

const parseColor = (value, tokens) => {
  const trimmed = value.trim()
  const reference = trimmed.match(/^var\(--([\w-]+)\)$/)
  if (reference) {
    const token = tokens[reference[1]]
    if (token === undefined) throw new Error(`Unknown token: --${reference[1]}`)
    return parseColor(token, tokens)
  }
  const colorMix = trimmed.match(/^color-mix\(in srgb,\s*(.+?)\s+(\d+(?:\.\d+)?)%,\s*(.+)\)$/)
  if (colorMix) {
    const [, first, percent, second] = colorMix
    return mix(parseColor(first, tokens), parseColor(second, tokens), Number(percent) / 100)
  }
  const literal = parseLiteral(trimmed)
  if (literal === null) throw new Error(`Unsupported color: ${value}`)
  return literal
}

const channel = (value) => {
  const s = value / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

const luminance = ({ r, g, b }) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)

const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const token = (name) => `var(--color-${name})`

const tokenPairs = [
  ['text', 'bg'],
  ['text', 'surface'],
  ['text-muted', 'bg'],
  ['text-muted', 'surface'],
  ['price-low', 'price-low-bg'],
  ['price-mid', 'price-mid-bg'],
  ['price-high', 'price-high-bg'],
  ['highlight-fast', 'highlight-fast-bg'],
  ['on-primary', 'primary'],
].map(([foreground, background]) => ({
  where: 'tokens',
  foreground: token(foreground),
  background: token(background),
}))

const compositedPairs = [
  {
    where: 'active ToggleChip and Combobox option',
    foreground: token('text'),
    background: `color-mix(in srgb, ${token('primary')} 14%, ${token('surface')})`,
  },
  {
    where: 'Más justo chip',
    foreground: token('primary'),
    background: `color-mix(in srgb, ${token('primary')} 14%, ${token('surface')})`,
  },
  {
    where: 'ghost and icon Button hover',
    foreground: token('text'),
    background: `color-mix(in srgb, ${token('primary')} 12%, transparent)`,
  },
  { where: 'neutral Badge, day number on plain cells', foreground: token('text-muted'), background: token('border') },
  { where: 'day figure on plain cells', foreground: token('text'), background: token('border') },
  { where: 'error day figure', foreground: token('price-high'), background: token('border') },
  { where: 'day number on low cells', foreground: token('text-muted'), background: token('price-low-bg') },
  { where: 'day number on mid cells', foreground: token('text-muted'), background: token('price-mid-bg') },
  { where: 'day number on high cells', foreground: token('text-muted'), background: token('price-high-bg') },
  { where: 'Tooltip text', foreground: token('surface'), background: token('text') },
]

const graphicPairs = [
  ['price-low', 'included bag icon'],
  ['price-mid', 'bag fee and generic bag icons'],
  ['price-high', 'bag not included icon'],
  ['text-muted', 'unknown bag icon'],
  ['price-low', 'low chart bar border'],
  ['price-mid', 'mid chart bar border'],
  ['price-high', 'high chart bar border'],
].map(([foreground, where]) => ({
  where,
  foreground: token(foreground),
  background: token('surface'),
  min: GRAPHIC_MIN_RATIO,
}))

const rows = []
for (const theme of ['light', 'dark']) {
  const tokens = themeTokens(theme)
  const surface = parseColor(token('surface'), tokens)
  const resolve = (value) => {
    const color = parseColor(value, tokens)
    return color.a < 1 ? composite(color, surface) : color
  }
  for (const { where, foreground, background, min = MIN_RATIO } of [...tokenPairs, ...compositedPairs, ...graphicPairs]) {
    const value = ratio(resolve(foreground), resolve(background))
    rows.push({ theme, where, foreground, background, min, ratio: value.toFixed(2), ok: value >= min ? 'OK' : 'FAIL' })
  }
}

console.table(rows)

if (rows.some((row) => row.ok === 'FAIL')) {
  console.error(`Some pairs are below their minimum (${MIN_RATIO}:1 text, ${GRAPHIC_MIN_RATIO}:1 graphics)`)
  process.exit(1)
}
console.log(`All pairs meet their minimum (${MIN_RATIO}:1 text, ${GRAPHIC_MIN_RATIO}:1 graphics)`)
