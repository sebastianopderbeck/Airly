import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const MIN_RATIO = 4.5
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

const parseColor = (value) => {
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
  throw new Error(`Unsupported color: ${value}`)
}

const composite = (top, base) => ({
  r: top.r * top.a + base.r * (1 - top.a),
  g: top.g * top.a + base.g * (1 - top.a),
  b: top.b * top.a + base.b * (1 - top.a),
  a: 1,
})

const channel = (value) => {
  const s = value / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

const luminance = ({ r, g, b }) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)

const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const pairs = [
  ['text', 'bg'],
  ['text', 'surface'],
  ['text-muted', 'bg'],
  ['text-muted', 'surface'],
  ['price-low', 'price-low-bg'],
  ['price-mid', 'price-mid-bg'],
  ['price-high', 'price-high-bg'],
  ['on-primary', 'primary'],
]

const rows = []
for (const theme of ['light', 'dark']) {
  const tokens = themeTokens(theme)
  const surface = parseColor(tokens['color-surface'])
  const resolve = (name) => {
    const color = parseColor(tokens[`color-${name}`])
    return color.a < 1 ? composite(color, surface) : color
  }
  for (const [fg, bg] of pairs) {
    const value = ratio(resolve(fg), resolve(bg))
    rows.push({ theme, foreground: fg, background: bg, ratio: value.toFixed(2), ok: value >= MIN_RATIO ? 'OK' : 'FAIL' })
  }
}

console.table(rows)

if (rows.some((row) => row.ok === 'FAIL')) {
  console.error(`Some pairs are below ${MIN_RATIO}:1`)
  process.exit(1)
}
console.log(`All pairs meet ${MIN_RATIO}:1`)
