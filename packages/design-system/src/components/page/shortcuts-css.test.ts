import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Without the comments, which mention the rules in words.
const strip = (text: string) => text.replace(/\/\*.*?\*\//gs, '')
const css = strip(readFileSync(join(import.meta.dirname, 'shortcuts.css'), 'utf8'))
const page = strip(readFileSync(join(import.meta.dirname, 'page.css'), 'utf8'))
const focus = strip(readFileSync(join(import.meta.dirname, '../../base/focus.css'), 'utf8'))

// jsdom has no cascade layers and no scroll animations, so the test reads the text of the file.
const rule = (selector: string) =>
  css.match(
    new RegExp(
      String.raw`\n  ${selector.replace('.', String.raw`\.`)} \{([^{}]*(?:\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}[^{}]*)*)\}`,
    ),
  )?.[1] ?? ''

describe('the bar in shortcuts.css', () => {
  const bar = rule('.hf-page-shortcuts')

  it('is on the colours of its own roles, with a line under it, and as wide as the page', () => {
    expect(bar).toContain('background-color: var(--hf-colour-background-shortcuts);')
    expect(bar).toContain('border-block-end: 1px solid var(--hf-colour-border-shortcuts);')
    expect(bar).toContain('display: flex;')
    expect(bar).not.toMatch(/max-inline-size|max-width|inline-size:/)
  })

  it('is gone from the width and height where the body has two columns, with display: none, so a screen reader skips it', () => {
    const wide = page.match(
      /@media (\(width >= 52rem\) and \(height >= 32rem\)) \{\s*grid-template-columns: minmax\(0, 1fr\)/,
    )?.[1]

    expect(wide).toBe('(width >= 52rem) and (height >= 32rem)')
    expect(bar).toContain(`@media ${wide} {\n      &:not(.hf-page-shortcuts-every-width) {\n        display: none;`)
    expect(css).toContain('@media (20em < width) and ((width < 52rem) or (height < 32rem)) {')
    expect(css).not.toContain('visibility')
  })

  it('keeps a bar that shows at every width, and keeps a heading clear of it on a wide screen too', () => {
    expect(css).toMatch(
      /@media \(width > 20em\) \{\s*html:has\(\.hf-page-shortcuts-every-width\) \{\s*scroll-padding-block-start: calc\(\s*var\(--hf-page-header-stuck, var\(--hf-top-edge, env\(safe-area-inset-top, 0px\)\)\) \+ var\(--hf-shortcuts-height\)\s*\);/,
    )
  })

  it('sticks under the row of the header that stays, or under the strip over the status bar, over the cells, but not when it wraps', () => {
    expect(bar).toMatch(
      /@media \(width > 20em\) \{[^}]*inset-block-start: var\(--hf-page-header-stuck, var\(--hf-top-edge, env\(safe-area-inset-top, 0\)\)\);/,
    )
    expect(bar).toMatch(/@media \(width > 20em\) \{[^}]*position: sticky;/)
    expect(bar).toMatch(/@media \(width > 20em\) \{[^}]*z-index: 1;/)
  })

  it('keeps the heading of a link out from under the bar that sticks, as far as the bar shows and sticks', () => {
    expect(css).toMatch(
      /@media \(20em < width\) and \(\(width < 52rem\) or \(height < 32rem\)\) \{\s*html:has\(\.hf-page-shortcuts\) \{\s*scroll-padding-block-start: calc\(\s*var\(--hf-page-header-stuck, var\(--hf-top-edge, env\(safe-area-inset-top, 0px\)\)\) \+ var\(--hf-shortcuts-height\)\s*\);/,
    )
    expect(css).toContain('--hf-shortcuts-height: calc(2.25rem + 11px);')
  })

  it('has no padding at the end, so the row runs to the edge, apart from the notch', () => {
    expect(bar).toContain(
      'padding-inline: max(var(--hf-page-inset), env(safe-area-inset-left, 0px)) env(safe-area-inset-right, 0);',
    )
  })

  it('starts at the inset of the page, in line with the menu, and where the page is wider than its column it ends there too', () => {
    expect(bar).not.toContain('padding-inline: max(var(--hf-page-margin)')
    expect(bar).toMatch(
      /@media \(width >= 66rem\) \{\s*padding-inline-end: max\(var\(--hf-page-inset\), env\(safe-area-inset-right, 0px\)\);/,
    )
  })
})

describe('the label in shortcuts.css', () => {
  const label = rule('.hf-page-shortcuts-label')

  it('stays where it is and on one line, in the type style of the label', () => {
    expect(label).toContain('flex: none;')
    expect(label).toContain('white-space: nowrap;')
    expect(label).toContain('text-transform: uppercase;')
    expect(label).toContain('var(--hf-label-font-size)')
    expect(label).toContain('color: var(--hf-colour-text-shortcuts-label);')
  })
})

describe('the row in shortcuts.css', () => {
  const row = rule('.hf-page-shortcuts-row')

  it('scrolls sideways with no scrollbar, and the page does not', () => {
    expect(row).toContain('overflow-x: auto;')
    expect(row).toContain('scrollbar-width: none;')
    expect(row).toContain('&::-webkit-scrollbar {\n      display: none;')
    expect(row).toContain('min-inline-size: 0;')
  })

  it('fades at both edges with a mask moved by two registered lengths', () => {
    expect(row).toContain('mask-image: linear-gradient(')
    expect(row).toContain('var(--hf-shortcuts-fade-start)')
    expect(row).toContain('var(--hf-shortcuts-fade-end)')
    expect(css).toMatch(/@property --hf-shortcuts-fade-start \{[^}]*syntax: '<length>';/)
    expect(css).toMatch(/@property --hf-shortcuts-fade-end \{[^}]*syntax: '<length>';/)
  })

  it('moves the fade with the scrolling, in CSS and with no time of its own', () => {
    expect(row).toContain('animation-timeline: scroll(x self);')
    expect(row).toContain('animation-name: hf-shortcuts-fade;')
    expect(css).not.toMatch(/animation-duration|animation:|\d(ms|s)\b/)
    expect(css).toMatch(
      /@keyframes hf-shortcuts-fade \{\s*0% \{[^}]*--hf-shortcuts-fade-start: 0;[^}]*\}\s*4% \{[^}]*--hf-shortcuts-fade-start: 1\.5rem;[^}]*\}\s*96% \{[^}]*--hf-shortcuts-fade-end: 1\.5rem;[^}]*\}\s*100% \{[^}]*--hf-shortcuts-fade-end: 0;/,
    )
  })

  it('falls back to a fixed fade at the right and room behind the last link, without scroll animations', () => {
    expect(row).toMatch(/@supports not \(animation-timeline: scroll\(\)\) \{\s*--hf-shortcuts-fade-end: 1\.5rem;/)
    expect(css).toMatch(
      /@supports not \(animation-timeline: scroll\(\)\) \{\s*\.hf-page-shortcuts-list \{\s*padding-inline-end: var\(--hf-space-l\);/,
    )
  })

  it('snaps to the start of a link, near one only, with room for the fade on both sides', () => {
    expect(row).toContain('scroll-snap-type: x proximity;')
    expect(row).toContain('scroll-padding-inline: calc(1.5rem + 5px);')
    expect(css).toMatch(/\.hf-page-shortcuts-list > li \{\s*scroll-snap-align: start;/)
    expect(css).not.toContain('mandatory')
  })

  it('leaves 5px of room round the links, which the row takes back at the start', () => {
    expect(rule('.hf-page-shortcuts-list')).toContain('padding: 5px;')
    expect(row).toContain('margin-inline-start: -5px;')
  })
})

// The one rule of the current link, and of the links beside it (data-hf-shortcuts-current).
const currentRule = (link: string) =>
  link.match(/&\[aria-current='location'\],\s*&\[data-hf-shortcuts-current\] \{([^}]*)\}/)?.[1] ?? ''

describe('a link in shortcuts.css', () => {
  const link = rule('.hf-page-shortcuts-link')

  it('is 36 pixels high at the usual text size with the corners of a card, over the 24 pixels WCAG asks for', () => {
    expect(link).toContain('block-size: 2.25rem;')
    expect(link).toContain('border-radius: 0.5rem;')
    expect(link).toContain('white-space: nowrap;')
  })

  it('has no underline at rest, and it appears under the mouse only where there is one', () => {
    expect(link).toContain('text-decoration-line: none;')
    expect(link).toMatch(/@media \(hover: hover\) \{\s*&:hover \{[^}]*text-decoration-line: underline;/)
    expect(link).not.toMatch(/}\s*&:hover/)
  })

  it('gets the same fill when pressed and with the focus, without the flash of the browser', () => {
    expect(link).toContain('color: var(--hf-colour-text-shortcuts-link);')
    expect(link).toMatch(
      /&:is\(:active, :focus-visible\) \{[^}]*background-color: var\(--hf-colour-background-shortcuts-pressed\);/,
    )
    expect(link).toContain('-webkit-tap-highlight-color: transparent;')
  })

  it('changes colour and fill with the motion tokens, so reduced motion takes the change away', () => {
    expect(link).toContain('color var(--hf-motion-duration-short) var(--hf-motion-ease-change)')
    expect(link).toContain('background-color var(--hf-motion-duration-quick) var(--hf-motion-ease-change)')
  })

  it('has a red line under the text of the link to the place where the reader is, from a token, 3px thick', () => {
    const current = currentRule(link)

    expect(current).toContain('text-decoration-color: var(--hf-colour-accent-shortcuts);')
    expect(current).toContain('text-decoration-line: underline;')
    expect(current).toContain('text-decoration-thickness: 3px;')
    expect(current).toContain('text-decoration-skip-ink: none;')
  })

  it('makes the current link 200 heavier, without a transition of the weight, and keeps its size', () => {
    const current = currentRule(link)

    expect(link).toContain('font-weight: var(--hf-anchor-font-weight);')
    expect(current).toContain('font-weight: var(--hf-anchor-current-font-weight);')
    expect(current).not.toMatch(/font-size|padding|block-size|inline-size|border|margin|transition/)
    expect(link).not.toMatch(/transition:[^;]*font-weight/)
  })

  it('keeps its line under the mouse, because the rule of the current link comes after the one of the mouse', () => {
    expect(link.indexOf('&:hover')).toBeGreaterThan(-1)
    expect(link.indexOf("&[aria-current='location']")).toBeGreaterThan(link.indexOf('&:hover'))
    expect(link.indexOf("&[aria-current='location']")).toBeGreaterThan(link.indexOf('&:active'))
  })

  it('draws the focus ring inside the link, its width and colour left to the base styles', () => {
    expect(focus).toContain('outline: 0.1875rem solid;')
    expect(link).toMatch(/&:focus-visible \{\s*outline-offset: -0\.1875rem;\s*\}/)
    expect(css.match(/outline[^;]*;/g)).toEqual(['outline-offset: -0.1875rem;'])
  })
})

describe('the wrapped bar in shortcuts.css', () => {
  const narrow = css.match(/@media \(width <= 20em\) \{(.*)\n\s*\}\n\}/s)?.[1] ?? ''

  it('wraps at 20em, which follows the text size of the visitor, so nothing scrolls sideways', () => {
    expect(narrow).toMatch(/\.hf-page-shortcuts \{[^}]*flex-wrap: wrap;/)
    expect(narrow).toMatch(/\.hf-page-shortcuts-row \{[^}]*overflow: visible;/)
    expect(narrow).toMatch(/\.hf-page-shortcuts-row \{[^}]*mask-image: none;/)
    expect(narrow).toMatch(/\.hf-page-shortcuts-row \{[^}]*animation-name: none;/)
    expect(narrow).toMatch(/\.hf-page-shortcuts-row \{[^}]*scroll-snap-type: none;/)
    expect(narrow).toMatch(/\.hf-page-shortcuts-list \{[^}]*flex-wrap: wrap;/)
  })

  it('pulls the list back by the padding of a link, so the text of the first link is in line with the label', () => {
    expect(narrow).toMatch(/\.hf-page-shortcuts-list \{[^}]*margin-inline-start: calc\(-1 \* var\(--hf-space-s\)\);/)
  })
  it('lets a link that does not fit run over more lines, at least 36 pixels high, and breaks a word only when it must', () => {
    const link = narrow.match(/\.hf-page-shortcuts-link \{([^}]*)\}/)?.[1] ?? ''

    expect(link).toContain('white-space: normal;')
    expect(link).toContain('overflow-wrap: anywhere;')
    expect(link).toContain('block-size: auto;')
    expect(link).toContain('min-block-size: 2.25rem;')
    // Room for the focus ring, which is inside the link.
    expect(link).toContain('padding-block: var(--hf-space-xs);')
  })
})

describe('shortcuts.css on paper', () => {
  const paper = css.slice(css.indexOf('@layer hf.print'))

  it('has no bar with links to the cards', () => {
    expect(paper).toMatch(/\.hf-page-shortcuts \{\s*display: none;\s*\}/u)
  })
})
