import { night } from '../theme'

/**
 * A day colour, worked out for night automatically; or [day, night] to choose
 * the night colour by hand. Use `lit` for light sources, which keep their
 * colour after dark.
 */
export type Swatch = string | readonly [day: string, night: string]

export const lit = (colour: string): Swatch => [colour, colour]

/**
 * For things picked out by a light after dark: the night colour taken
 * `amount` of the way back towards the day colour.
 */
export function litBy(amount: number, colour: string): Swatch {
  const day = parse(colour)
  const dark = parse(nightColour(colour))
  const from = toOklab(dark.r, dark.g, dark.b)
  const to = toOklab(day.r, day.g, day.b)
  const mix = (k: 'l' | 'a' | 'b') => from[k] + (to[k] - from[k]) * amount
  return [colour, format(fromOklab(mix('l'), mix('a'), mix('b')), day.a)]
}

/**
 * Colours that follow day and night mode. Read them inside JSX (or another
 * tracked scope) so they update when the mode changes; a value copied into a
 * module-level constant stays fixed at its day colour.
 */
export function palette<K extends string>(spec: Record<K, Swatch>): Readonly<Record<K, string>> {
  const out = {} as Record<K, string>
  for (const key in spec) {
    const swatch = spec[key]
    const day = typeof swatch === 'string' ? swatch : swatch[0]
    const dark = typeof swatch === 'string' ? nightColour(swatch) : swatch[1]
    Object.defineProperty(out, key, { get: () => (night() ? dark : day), enumerable: true })
  }
  return out
}

/** The blue that greys and pastels take on after dark, as an OKLab a/b tint */
const NIGHT_TINT = { a: -0.008, b: -0.058 }

/**
 * Night version of a colour, worked out in OKLab so hue and chroma survive.
 * Lightness drops along a curve, so pale walls and skies darken the most while
 * outlines stay darkest. Strong colours keep their hue and most of their
 * chroma; near-neutrals are blended towards the night blue (blended rather than
 * hue-rotated, so creams don't pass through green on the way).
 */
export function nightColour(colour: string): string {
  const { r, g, b, a } = parse(colour)
  const lab = toOklab(r, g, b)
  const vivid = Math.min(Math.hypot(lab.a, lab.b) / 0.12, 1)
  const pull = 0.08 + 0.5 * (1 - vivid)
  const lightness = 0.1 + 0.58 * Math.pow(lab.l, 1.35)
  const tintA = lab.a * 0.92 * (1 - pull) + NIGHT_TINT.a * pull
  const tintB = lab.b * 0.92 * (1 - pull) + NIGHT_TINT.b * pull
  return format(fromOklab(lightness, tintA, tintB), a)
}

function parse(colour: string) {
  const rgba = colour.match(/^rgba?\(([^)]+)\)$/)
  if (rgba) {
    const [r, g, b, a = 1] = rgba[1]!.split(',').map(Number)
    return { r: r! / 255, g: g! / 255, b: b! / 255, a: a! }
  }
  let hex = colour.replace('#', '')
  if (hex.length === 3) hex = [...hex].map((d) => d + d).join('')
  const n = parseInt(hex, 16)
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255, a: 1 }
}

function format([r, g, b]: [number, number, number], a: number) {
  const byte = (v: number) => Math.round(Math.min(Math.max(v, 0), 1) * 255)
  if (a < 1) return `rgba(${byte(r)}, ${byte(g)}, ${byte(b)}, ${a})`
  return `#${[r, g, b].map((v) => byte(v).toString(16).padStart(2, '0')).join('')}`.toUpperCase()
}

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))
const fromLinear = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)

function toOklab(r: number, g: number, b: number) {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)]
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  }
}

/** sRGB for an OKLab colour, giving up chroma until it fits the gamut */
function fromOklab(L: number, a0: number, b0: number): [number, number, number] {
  for (let k = 1; ; k *= 0.95) {
    const A = a0 * k
    const B = b0 * k
    const l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3)
    const m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3)
    const s = Math.pow(L - 0.0894841775 * A - 1.291485548 * B, 3)
    const rgb = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ].map(fromLinear) as [number, number, number]
    if (k < 0.01 || rgb.every((v) => v >= -0.001 && v <= 1.001)) return rgb
  }
}

/** Colours shared across scenes */
export const C = palette({
  yellow: '#FFDD55',
  yellowSoft: '#FFEFB0',
  yellowDeep: '#F0B429',
  cream: '#FFF8EA',
  creamDeep: '#F3E6CB',
  red: '#DE1313',
  redSoft: '#E85A4F',
  redDeep: '#A8231C',
  slate: '#34505E',
  slateSoft: '#6C8693',
  leaf: '#5FA052',
  leafDark: '#3C7A45',
  leafLight: '#9CCB6B',
  sage: '#C3DCA2',
  wood: '#C58A55',
  woodDark: '#8F5B36',
  terracotta: '#D97B4F',
  terracottaDark: '#B85E3A',
  sky: '#CFEAF0',
  skin: '#F1C29B',
  hair: '#2D2626',
  blush: '#F29C8F',
  white: '#FFFFFF',
  black: '#000000',
  cloud: '#FFFDF6',
  sun: '#FFD447',
  sunHalo: '#FFE68A',
  lamplight: lit('#FFF3C4'),
  carrot: '#F08A3E',
  dustyBlue: '#7FA8C9',
  steel: '#AEB7BB',
  coffee: '#6B3E24',
  doorway: '#5A3A2A',
})
