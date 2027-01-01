import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/*
 * The colour roles of colour.css as hex values from the scales, for tests that check a contrast
 * ratio. jsdom doesn't resolve light-dark(), so the test reads the text of the file.
 */

const colour = readFileSync(join(import.meta.dirname, 'colour.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')

/** Red, green and blue, from 0 to 255. */
export type Channels = readonly number[]

/** A scale colour, such as `red-700`, as `#rrggbb`. */
export const scale = (name: string) => {
  const hex = colour.match(new RegExp(`--hf-colour-${name}: #([0-9a-f]{3,6});`))?.[1] ?? ''

  return `#${hex.length === 3 ? [...hex].map((digit) => digit + digit).join('') : hex}`
}

/**
 * A colour role, such as `text-missing`, as the scale colour it picks in light and in dark. The
 * dark value may be a `color-mix(in srgb, …)` of two scale colours (the soft surface is one);
 * it comes back as the `#rrggbb` it makes, with the channels rounded as a browser does.
 */
export const role = (name: string): { dark: string; light: string } => {
  // A role that is another role, such as the fill of the blue strip, has that role's colours.
  const alias = colour.match(new RegExp(`^ {4}--hf-colour-${name}: var\\(--hf-colour-([a-z0-9-]+)\\);`, 'm'))?.[1]

  if (alias !== undefined) {
    // Or one step of a scale, such as red-900, which is the same in light and dark.
    return /-\d+$/.test(alias) ? { dark: scale(alias), light: scale(alias) } : role(alias)
  }

  const body = colour.match(new RegExp(`--hf-colour-${name}: light-dark\\(([^;]*)\\);`))?.[1] ?? ''
  const [, light = ''] = body.match(/^\s*var\(--hf-colour-([a-z0-9-]+)\),/) ?? []
  const [, first = '', share = '', second = ''] =
    body.match(/color-mix\(in srgb, var\(--hf-colour-([a-z0-9-]+)\) (\d+)%, var\(--hf-colour-([a-z0-9-]+)\)\)\s*$/) ??
    []
  const [, plain = ''] = body.match(/,\s*var\(--hf-colour-([a-z0-9-]+)\)\s*$/) ?? []

  if (first) {
    const mixed = mixOn(scale(first), scale(second), Number(share) / 100).map(Math.round)

    return { dark: `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`, light: scale(light) }
  }

  return { dark: scale(plain), light: scale(light) }
}

/** The colour a role has in a browser without light-dark(), as a scale colour. */
export const fallback = (name: string): string => {
  const target = colour.match(new RegExp(`      --hf-colour-${name}: var\\(--hf-colour-([a-z0-9-]+)\\);`))?.[1] ?? ''

  // The target is a step of a scale, or another role with a fallback of its own.
  return scale(target) === '#' ? fallback(target) : scale(target)
}

const channel = (value: number) =>
  value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4
const channelsOf = (hex: string): Channels => {
  const n = Number.parseInt(hex.slice(1), 16)

  return [n >> 16, (n >> 8) & 255, n & 255]
}

const luminance = (colour: Channels | string) => {
  const [red = 0, green = 0, blue = 0] = typeof colour === 'string' ? channelsOf(colour) : colour

  return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue)
}

/**
 * A `#rrggbb` colour at a strength (0 to 1) on a background, as `color-mix(in srgb, …,
 * transparent)` makes it there. The channels aren't rounded to whole numbers, which would move
 * the second decimal of a ratio.
 */
export const mixOn = (colour: string, background: string, strength: number): Channels => {
  const under = channelsOf(background)

  return channelsOf(colour).map((value, at) => value * strength + (under[at] ?? 0) * (1 - strength))
}

/** The WCAG 2.2 contrast ratio between two colours: `#rrggbb`, or the channels of `mixOn`. */
export const contrast = (a: Channels | string, b: Channels | string) => {
  const [high = 0, low = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x)

  return (high + 0.05) / (low + 0.05)
}
