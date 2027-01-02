import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { formatRatio } from '../../docs/contrast'
import { contrast, mixOn, role } from '../../tokens/colourRoles'
import { cardSurfaces } from '../card/Card'
import { chartTones } from './tones'

const read = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')
const css = read('chart.css')
const card = read('../card/card.css')
const colour = read('../../tokens/colour.css')

/** How much of its grey a filled shape of a draw takes, by the way the theme is chosen. */
const drawStrengths = {
  dark: [...colour.matchAll(/--hf-chart-draw-strength: 80%/gu)].length,
  light: [...colour.matchAll(/--hf-chart-draw-strength: 100%/gu)].length,
}

/** The declarations of the first rule with this selector. */
function declarationsOf(selector: string) {
  const start = css.indexOf(`${selector} {`)

  return start === -1 ? '' : css.slice(start, css.indexOf('}', start))
}

describe('chart.css', () => {
  it('takes the colours of the tones from the outcome tokens, never the scales', () => {
    expect(declarationsOf('.hf-chart-tone-positive')).toMatch(/--hf-chart-colour: var\(--hf-colour-outcome-win\)/u)
    expect(declarationsOf('.hf-chart-tone-neutral')).toMatch(/--hf-chart-colour: var\(--hf-colour-outcome-draw-fill\)/u)
    expect(declarationsOf('.hf-chart-tone-negative')).toMatch(/--hf-chart-colour: var\(--hf-colour-outcome-loss\)/u)
    expect(css).not.toMatch(/--hf-colour-(?:blue|red|green|grey|steel|sand)-\d/u)
  })

  it('gives a win and a loss 70% of their colour and a draw the strength of the theme', () => {
    expect(declarationsOf('.hf-chart-tone-positive')).toMatch(/--hf-chart-strength: 70%/u)
    expect(declarationsOf('.hf-chart-tone-negative')).toMatch(/--hf-chart-strength: 70%/u)
    expect(declarationsOf('.hf-chart-tone-neutral')).toMatch(
      /--hf-chart-strength: var\(--hf-chart-draw-strength, 100%\)/u,
    )
    expect(declarationsOf('.hf-chart-tone-neutral')).toMatch(/--hf-chart-text-colour: var\(--hf-colour-outcome-draw\)/u)
  })

  it('gives a loss 75% in dark, in both ways to be in dark, and no other tone', () => {
    expect(darkStrengthOf('negative')).toEqual(['75', '75'])

    for (const tone of ['positive', 'neutral', 'plain'] as const) {
      expect(darkStrengthOf(tone)).toEqual([undefined, undefined])
    }
  })
})

describe('the strength of a draw', () => {
  it('is all of it in light and 80% in dark, in every way to be in either', () => {
    // Dark: the browser's choice or data-theme. Light: default, data-theme, no light-dark().
    expect(drawStrengths).toEqual({ dark: 2, light: 3 })
    expect(colour).toMatch(/\[data-theme='light'\] \{\s*--hf-chart-draw-strength: 100%;/u)
    expect(colour).toMatch(/\[data-theme='dark'\] \{\s*--hf-chart-draw-strength: 80%;/u)
    expect(read('../../print.css')).toMatch(/--hf-chart-draw-strength: 100%;/u)
  })
})

// The tones of chart.css: those of a result, and `plain` for a bar that counts something.
const tones = [...chartTones, 'plain'] as const
const themes = ['light', 'dark'] as const

/**
 * The colour role behind a card of a surface, from card.css. A transparent card has none of its
 * own, so what is in it lies on the page.
 */
function backgroundOf(surface: (typeof cardSurfaces)[number]) {
  if (surface === 'transparent') return 'background-page'
  const selector = surface === 'default' ? '.hf-card' : `.hf-card-${surface}`
  const start = card.indexOf(` ${selector} {`)
  const rule = start === -1 ? '' : card.slice(start, card.indexOf('}', start))

  return /background-color: var\(--hf-colour-(background-[a-z-]+)\)/u.exec(rule)?.[1] ?? ''
}

/** The strength a tone takes in dark where it has a rule of its own for it, else its own. */
function darkStrengthOf(tone: (typeof tones)[number]) {
  const strengths = [
    declarationsOf(`:root:not([data-theme='light']) .hf-chart-tone-${tone}`),
    declarationsOf(`[data-theme='dark'] .hf-chart-tone-${tone}`),
  ].map((rule) => /--hf-chart-strength: (\d+)%/u.exec(rule)?.[1])

  return strengths
}

/** A filled part of a tone on a card of a surface, in a theme: its colour and the card. */
function partOn(tone: (typeof tones)[number], surface: (typeof cardSurfaces)[number], theme: 'dark' | 'light') {
  const { colour, strength } = toneOf(tone, theme)
  const background = role(backgroundOf(surface))[theme]

  return { background, fill: mixOn(role(colour)[theme], background, strength) }
}

/** The colour a tone takes, as its token, and the part of it that a filled part takes. */
function toneOf(tone: (typeof tones)[number], theme: 'dark' | 'light') {
  const rule = declarationsOf(`.hf-chart-tone-${tone}`)
  const [automatic, forced] = darkStrengthOf(tone)
  const strength = theme === 'dark' && forced !== undefined ? forced : /--hf-chart-strength: (\d+)%/u.exec(rule)?.[1]

  // The two ways to be in dark, the browser's own choice and data-theme, say the same.
  expect(automatic).toBe(forced)

  // A draw takes the strength of the theme (colour.css).
  const percent = tone === 'neutral' ? (theme === 'dark' ? 80 : 100) : Number(strength)

  return {
    colour: /--hf-chart-colour: var\(--hf-colour-([a-z-]+)\)/u.exec(rule)?.[1] ?? '',
    strength: percent / 100,
  }
}

/** The contrast of every tone against every surface of a card, in a theme. */
const measure = (theme: 'dark' | 'light') =>
  tones.flatMap((tone) =>
    cardSurfaces.map((surface) => {
      const { background, fill } = partOn(tone, surface, theme)

      return { ratio: contrast(fill, background), surface, tone }
    }),
  )

describe('the contrast of the tones', () => {
  it.each(themes)('reaches 3:1 on every surface of a card in %s', (theme) => {
    for (const { ratio, surface, tone } of measure(theme)) {
      expect(ratio, `${tone} on a ${surface} card`).toBeGreaterThanOrEqual(3)
    }
  })

  // The lowest ratios as they are now, so a change of a token or a strength shows how close it
  // comes to 3:1. They are written as Tokens/Kleur writes a ratio, which never rounds one up.
  it.each([
    ['light', '3,03:1', 'strong', 'positive'],
    ['dark', '3,17:1', 'warm', 'negative'],
  ] as const)('is lowest in %s at %s, on a %s card', (theme, lowest, surface, tone) => {
    const [first] = measure(theme).toSorted((a, b) => a.ratio - b.ratio)

    expect(formatRatio(first?.ratio)).toBe(lowest)
    expect(first).toMatchObject({ surface, tone })
  })

  // A known outcome and no requirement: positive and negative are as light as each other, so
  // they differ in colour only. Each part of a bar with them has a letter, on or under the
  // part.
  it.each(themes)('leaves positive and negative under 3:1 against each other in %s', (theme) => {
    for (const surface of cardSurfaces) {
      const positive = partOn('positive', surface, theme).fill
      const negative = partOn('negative', surface, theme).fill

      expect(contrast(positive, negative), `on a ${surface} card`).toBeLessThan(3)
    }
  })
})

describe('the letters and words of a bar (WCAG 1.4.3)', () => {
  const fills = ['outcome-win', 'outcome-draw-fill', 'outcome-loss']
  const words = ['outcome-win', 'outcome-draw', 'outcome-loss']
  const surfaces = [...new Set(['background-page', ...cardSurfaces.map(backgroundOf)])]

  it.each(['light', 'dark'] as const)('has every letter on a part at 4.5:1 in %s', (theme) => {
    const text = role('text-on-part')[theme]

    for (const fill of fills) {
      expect(contrast(text, role(fill)[theme]), fill).toBeGreaterThanOrEqual(4.5)
    }
  })

  it.each(['light', 'dark'] as const)('has every coloured word at 4.5:1 on each card and the page in %s', (theme) => {
    for (const surface of surfaces) {
      for (const word of words) {
        expect(contrast(role(word)[theme], role(surface)[theme]), `${word} on ${surface}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})
