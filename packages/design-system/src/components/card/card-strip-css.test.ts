import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, fallback, role } from '../../tokens/colourRoles'
import { cardGames } from './Card'

const css = readFileSync(join(import.meta.dirname, 'card-strip.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')

const tones = [...cardGames, 'blue', 'red'] as const

describe('the colours of the strip at the foot of a card', () => {
  // The link is in the text of the strip: regular, 16 pixels, so 4,5:1.
  it.each(tones)('keeps 4,5:1 for the text of the link of %s on its fill, in light and in dark', (tone) => {
    const background = role(`strip-background-${tone}`)
    const text = role(`strip-text-${tone}`)

    expect(contrast(text.light, background.light), 'light').toBeGreaterThanOrEqual(4.5)
    expect(contrast(text.dark, background.dark), 'dark').toBeGreaterThanOrEqual(4.5)
  })

  // The ring is 3 pixels thick and sits 2 pixels outside the text, so it is on the fill.
  it.each(tones)('keeps 3:1 for the focus ring on the fill of %s, in light and in dark', (tone) => {
    const background = role(`strip-background-${tone}`)
    const ring = role('focus')

    expect(contrast(ring.light, background.light), 'light').toBeGreaterThanOrEqual(3)
    expect(contrast(ring.dark, background.dark), 'dark').toBeGreaterThanOrEqual(3)
  })

  it.each(tones)('keeps the text of %s at 4,5:1 on the white card above the strip, in light and in dark', (tone) => {
    const surface = role('background-surface')
    const text = role(`strip-text-${tone}`)

    expect(contrast(text.light, surface.light)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(text.dark, surface.dark)).toBeGreaterThanOrEqual(4.5)
  })

  it.each(tones)('has a fill of %s that differs from the white card, in light and in dark', (tone) => {
    const background = role(`strip-background-${tone}`)
    const surface = role('background-surface')

    expect(background.light).not.toBe(surface.light)
    expect(background.dark).not.toBe(surface.dark)
  })

  it('has the tints of the design: the 50 and 200 tints of the game, and the blue and the red', () => {
    expect(role('strip-background-prognose').light).toBe('#fff2f0')
    expect(role('strip-line-prognose').light).toBe('#f6c7c1')
    expect(role('strip-text-prognose').light).toBe('#811f1c')
    expect(role('strip-background-blue').light).toBe('#eff6ff')
    expect(role('strip-line-blue').light).toBe('#b6cbea')
    expect(role('strip-background-red').light).toBe('#fdecea')
    expect(role('strip-line-red').light).toBe('#f3b8b3')
    expect(role('strip-text-red').light).toBe('#9b1c14')
  })

  it('has the blue of the soft card as the fill of the blue strip, in light and in dark', () => {
    expect(role('strip-background-blue')).toEqual(role('background-surface-soft'))
    expect(fallback('strip-background-blue')).toBe(fallback('background-surface-soft'))
  })

  it('keeps 4,5:1 for the link and 3:1 for the focus ring of the blue strip on a soft card', () => {
    // There the blue strip has the fill of the strong card (#2843).
    const background = role('background-surface-strong')
    const text = role('strip-text-blue')
    const ring = role('focus')

    for (const theme of ['light', 'dark'] as const) {
      expect(contrast(text[theme], background[theme]), `text, ${theme}`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(ring[theme], background[theme]), `ring, ${theme}`).toBeGreaterThanOrEqual(3)
    }
  })

  it.each(tones)('has the light colours of %s in a browser without light-dark()', (tone) => {
    for (const part of ['background', 'line', 'text']) {
      expect(fallback(`strip-${part}-${tone}`)).toBe(role(`strip-${part}-${tone}`).light)
    }
  })
})

describe('the strip in card-strip.css', () => {
  it('runs under the padding of the card to its edges, and the card has none under it', () => {
    expect(css).toContain('margin-inline: calc(var(--hf-card-padding-inline) * -1);')
    expect(css).toMatch(/\.hf-card:has\(> \.hf-card-strip\) \{[^}]*padding-block-end: 0;/s)
  })

  it('stays at the bottom of the card by letting the part above take the room, with no vertical margin', () => {
    expect(css).toMatch(/> :has\(\+ \.hf-card-strip\) \{\s*flex-grow: 1;/)
    expect(css).not.toMatch(/margin-block(-start|-end)?:\s*(auto|-)/)
  })

  it('has a line of 1 pixel above it and a space of 40px between two links that wrap with 6px between the rows', () => {
    expect(css).toContain('border-block-start: 1px solid var(--hf-strip-line);')
    // The gap between the rows (6px) comes first, then the one between the links (40px).
    expect(css).toContain('gap: var(--hf-space-s) calc(var(--hf-space-xl) + var(--hf-space-s));')
    expect(css).toContain('flex-wrap: wrap;')
  })

  it('makes only the text a link: regular, underlined, 24 pixels high, the colour of the strip', () => {
    expect(css).toMatch(
      /a \{[^}]*color: var\(--hf-strip-text\);[^}]*font-weight: var\(--hf-body-font-weight\);[^}]*min-block-size: 1\.5rem;/s,
    )
    expect(css).toContain('text-decoration-line: underline;')
    expect(css).not.toMatch(/(^|[^-])padding[^;]*;[^}]*\ba \{/s)
  })

  it.each(cardGames)('gives the strip of %s the colours of its game', (game) => {
    const body = css.match(new RegExp(String.raw`\.hf-card-game-${game} \{([^{}]*)\}`))?.[1] ?? ''

    for (const part of ['background', 'line', 'text']) {
      expect(body).toContain(`--hf-card-strip-${part}: var(--hf-colour-strip-${part}-${game});`)
    }
  })

  it('has the blue strip by default, and the blue and the red strip by a class', () => {
    expect(css).toContain('var(--hf-card-strip-background, var(--hf-colour-strip-background-blue))')
    expect(css).toMatch(/\.hf-card-strip-red \{[^}]*--hf-colour-strip-background-red/s)
    expect(css).toMatch(/\.hf-card-strip-blue \{[^}]*--hf-colour-strip-background-blue/s)
  })

  it('gives only the blue strip on a soft card the fill and the line of the strong card', () => {
    const [, selectors = '', body = ''] = css.match(/(\.hf-card-soft[^{}]*)\{([^{}]*)\}/) ?? []

    expect(selectors.split(',').map((selector) => selector.trim())).toEqual([
      '.hf-card-soft:not(.hf-card-game) > .hf-card-strip:not(.hf-card-strip-red)',
      '.hf-card-soft > .hf-card-strip-blue',
    ])
    expect(body).toContain('--hf-card-strip-background: var(--hf-colour-background-surface-strong);')
    expect(body).toContain('--hf-card-strip-line: var(--hf-colour-border-surface-strong);')
    expect(body).not.toContain('--hf-card-strip-text')
  })

  it('keeps the line of the strip a visible line, the underline and the arrow in forced colours', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'))

    expect(forced).toContain('border-block-start: 1px solid CanvasText;')
    expect(forced).toContain('color: LinkText;')
    expect(forced).not.toContain('text-decoration: none')
    expect(css).not.toMatch(/(^|[^-])text-decoration-line: none/)
  })

  it('has no fill on paper and keeps a line above the links', () => {
    const paper = css.slice(css.indexOf('@layer hf.print'))

    expect(paper).toContain('background-color: transparent;')
    expect(paper).toContain('border-block-start: 1px solid;')
  })
})
