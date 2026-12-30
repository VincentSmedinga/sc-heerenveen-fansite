import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, fallback, role } from '../../tokens/colourRoles'
import { pompebledPath, pompebledRotation } from '../logo/Pompebled'
import { winnerMarks } from '../winner/winnerMarkPaths'
import { cardGames } from './Card'

const css = readFileSync(join(import.meta.dirname, 'card-watermark.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')

// The text a card holds: the text, the secondary text and a link. The heading of a game card
// has the colour of its game.
const texts = ['text-default', 'text-secondary', 'text-link'] as const

const rule = (game: string) => css.match(new RegExp(String.raw`\.hf-card-game-${game} \{([^{}]*)\}`))?.[1] ?? ''

describe('the watermark of a game card in card-watermark.css', () => {
  it.each(cardGames)('keeps 4,5:1 for all the text of %s on the card and its watermark', (game) => {
    const surface = role('background-surface')
    const watermark = role(`watermark-${game}`)

    for (const text of [...texts, `text-heading-${game}`]) {
      for (const background of [surface, watermark]) {
        expect(contrast(role(text).light, background.light), `${text} in light`).toBeGreaterThanOrEqual(4.5)
        expect(contrast(role(text).dark, background.dark), `${text} in dark`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  // One card stands out on the soft surface (Uitblinker van het jaar).
  it.each(cardGames)('keeps 4,5:1 for all the text of %s on a soft card', (game) => {
    const soft = role('background-surface-soft')

    for (const text of [...texts, `text-heading-${game}`]) {
      expect(contrast(role(text).light, soft.light), `${text} in light`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(role(text).dark, soft.dark), `${text} in dark`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it.each(cardGames)('gives %s a watermark that shows on the card, in light and in dark', (game) => {
    const watermark = role(`watermark-${game}`)
    const surface = role('background-surface')

    expect(watermark.light).not.toBe(surface.light)
    expect(watermark.dark).not.toBe(surface.dark)
  })

  it.each(cardGames)('has the light colours of %s in a browser without light-dark()', (game) => {
    expect(fallback(`watermark-${game}`)).toBe(role(`watermark-${game}`).light)
    expect(fallback(`text-heading-${game}`)).toBe(role(`text-heading-${game}`).light)
  })

  it.each(cardGames)('paints the watermark and the headings of %s in its own colour', (game) => {
    const body = rule(game)

    expect(body).toContain(`--hf-card-watermark-colour: var(--hf-colour-watermark-${game});`)
    expect(body).toContain(`--hf-card-heading-colour: var(--hf-colour-text-heading-${game});`)
  })

  it('colours the headings of a game card that is not transparent', () => {
    expect(css).toMatch(
      /\.hf-card-game:not\(\.hf-card-transparent\) :is\(h1, h2, h3, h4, h5\) \{\s*color: var\(--hf-card-heading-colour\);/,
    )
  })

  it('sits in the top right corner, where the strip at the foot cannot cover it', () => {
    expect(css).toContain('inset-block-start: 0;')
    expect(css).not.toContain('inset-block-end')
    expect(css).toContain('translate(var(--hf-card-watermark-x), calc(var(--hf-card-watermark-y) * -1))')
  })

  it('shows only on the white card, not on a strong, soft, warm or transparent one', () => {
    expect(css).toMatch(
      /\.hf-card-game:is\(\.hf-card-transparent, \.hf-card-strong, \.hf-card-soft, \.hf-card-warm\)::before \{\s*display: none;/,
    )
  })

  it('takes 60% of the width of the card, and at most 15rem', () => {
    expect(css).toContain('inline-size: min(60%, 15rem);')
  })

  it.each(cardGames)('draws %s as a mask in SVG in the file, without a request to another address', (game) => {
    const body = rule(game)

    expect(body).toMatch(/--hf-card-watermark-image: url\(['"]data:image\/svg\+xml,/)
    // The only address is the namespace of SVG, which is a name and no request.
    expect(body.replace('http://www.w3.org/2000/svg', '')).not.toMatch(/https?:/)
  })

  it('draws the large mark of an Uitblinker for the Útblinker, in one colour and without the rim', () => {
    const body = css.match(/\.hf-card-game-uitblinker \{([^{}]*)\}/)?.[1] ?? ''
    const drawing = decodeURIComponent(body)

    expect(drawing).toContain(`viewBox="${winnerMarks.large.viewBox}"`)
    expect(drawing).toContain(`<path d="${winnerMarks.large.beams}"`)
    expect(drawing).toContain(`<g transform="rotate(${pompebledRotation})"><path d="${pompebledPath}"/></g>`)
    expect(drawing).not.toContain('#fff')
    expect(body).not.toContain('fill-opacity')
  })

  it('stays clear of the name beside a compact Winner: smaller, and higher over the edge', () => {
    expect(css).toMatch(
      /\.hf-card-game:has\(> \.hf-winner-compact\) \{\s*--hf-card-watermark-y: 42%;\s*&::before \{\s*inline-size: 7rem;/u,
    )
  })

  it('is gone in forced colours, where a mask would be painted in the text colour', () => {
    expect(css).toMatch(/forced-colors: active\) \{\s*display: none;/)
  })

  // Hidden and not removed: with `display: none` on paper, Firefox does not lay a page with
  // such a card out again after a container query (issue 2135). A test cannot see that, so it
  // holds the rule.
  it('is hidden on paper, where Safari would print the mask as a dark block, and keeps its box', () => {
    const paper = css.slice(css.indexOf('@layer hf.print'))

    expect(paper).toMatch(
      /^@layer hf\.print \{\s*@media print \{\s*\.hf-card-game::before \{\s*visibility: hidden;\s*\}\s*\}\s*\}\s*$/u,
    )
  })

  it('takes no clicks, sits under the content and is clipped by the card', () => {
    expect(css).toContain('pointer-events: none;')
    expect(css).toContain('z-index: -1;')
    expect(css).toContain('overflow: clip;')
  })
})
