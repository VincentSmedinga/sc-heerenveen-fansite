import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Without the comments, which mention env() in words.
const css = readFileSync(join(import.meta.dirname, 'page.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')

// Where the rules for paper start, at the end of the file. They are for the whole page.
const paperStart = css.indexOf('@layer hf.print')

// The room for the tracks at 52rem, where the columns start side by side: less 2rem between the
// columns and the margin on both sides, which is as wide as the inset of the device. A phone on
// its side has up to 62px (3.875rem) on each side, and a media query can't read that.
const roomAtTheBoundary = 52 - 2 - 2 * 3.875

// jsdom doesn't apply rules in a cascade layer to an element and has no safe area, so the test
// reads the text of the file.
describe('the safe area insets in page.css', () => {
  const uses = [...css.matchAll(/env\(\s*safe-area-inset-[a-z]+[^)]*\)/g)].map(([use]) => use)

  it('uses all four insets: the header, the body and the footer clear the notch, and the bars of the phone', () => {
    expect(new Set(uses.map((use) => use.match(/safe-area-inset-[a-z]+/)?.[0]))).toEqual(
      new Set(['safe-area-inset-bottom', 'safe-area-inset-left', 'safe-area-inset-right', 'safe-area-inset-top']),
    )
  })

  it('gives every inset a fallback of 0, so a browser without insets keeps today’s sizes', () => {
    expect(uses.length).toBeGreaterThan(0)

    for (const use of uses) {
      expect(use).toMatch(/^env\(safe-area-inset-[a-z]+, 0(px)?\)$/)
    }
  })

  it('puts every inset that adds to a margin inside max(), so it can only add room and never take any away', () => {
    // Remove each max(…) that holds an env(). What is left is the strip, which is as tall as
    // the inset (or the top edge, which is no less) and no more.
    const rest = css.replace(/max\([^;{}]*?env\(safe-area-inset-[a-z]+, 0px\)\)/g, '')

    expect([...rest.matchAll(/([a-z-]+):[^;]*env\(/g)].map(([, property]) => property)).toEqual(['block-size'])
  })
})

describe('the strip over the top edge in page.css', () => {
  const strip = css.match(/\.hf-page-top-edge \{([^}]*)\}/)?.[1] ?? ''

  it('is in the colour of the header, fixed, and takes no touch', () => {
    expect(strip).toContain('background-color: var(--hf-colour-background-header);')
    expect(strip).toContain('position: fixed;')
    expect(strip).toContain('pointer-events: none;')
  })

  it('is as tall as the top edge, which is the inset or no height without one', () => {
    expect(strip).toContain('block-size: var(--hf-top-edge, env(safe-area-inset-top, 0));')
  })

  it('is a real element and not a pseudo-element of the page, which Safari does not take the colour of the status bar from', () => {
    expect(css).not.toMatch(/\.hf-page(?![-\w])[^{]*::(before|after)/)
    expect(css.match(/\.hf-page \{([^{}]*)\}/)?.[1]).not.toContain('::')
  })

  it('has no opacity, which Safari does not count either', () => {
    expect(strip).not.toContain('opacity')
  })

  it('is always there on the screen: only paper takes it off the page', () => {
    expect(strip).not.toMatch(/display|visibility/)
    expect(css).not.toMatch(/hf-page-top-edge[^{]*\[hidden\]|hf-page-top-edge[^{]*:not\(/)
  })
})

describe('the stripes of the Frisian flag in page.css', () => {
  const footer = css.slice(css.indexOf('.hf-page-footer {'), paperStart)
  // The rule of a pseudo-element of the footer, without its nested media query.
  const rule = (selector: string) => footer.match(new RegExp(String.raw`\}\s*${selector} \{([^{}]*)\}`))?.[1] ?? ''

  const both = footer.match(/&::before,\s*&::after \{([^{}]*)\}/)?.[1] ?? ''
  const over = rule('&::before')
  const above = rule('&::after')

  it('is made of a gradient and a mask, with no image, no url() and no request', () => {
    expect(both).toContain('repeating-linear-gradient(')
    expect(above).toContain('mask-image: linear-gradient(')
    expect(css).not.toMatch(/url\(|@import|image-set\(/)
  })

  it('takes no touch or mouse on either part', () => {
    expect(both).toContain('pointer-events: none;')
  })

  it('has the part above the footer behind the content, in a page that isolates its stacking', () => {
    expect(above).toContain('z-index: -1;')
    expect(over).not.toContain('z-index')
    expect(css.match(/\.hf-page \{([^{}]*)\}/)?.[1]).toContain('isolation: isolate;')
  })

  it('has no border on the footer, so the padding box is the whole box and the two parts meet exactly at its top edge', () => {
    const own = footer.match(/^\.hf-page-footer \{([^{}]*)/)?.[1] ?? ''

    expect(own).not.toMatch(/(^|\s)border(-[a-z-]+)?:/)
    expect(css).not.toContain('--hf-colour-border-footer')
  })

  it('keeps what is in the footer above the part over it', () => {
    expect(footer.match(/> \* \{([^{}]*)\}/)?.[1]).toContain('position: relative;')
    expect(footer.match(/^\.hf-page-footer \{([^{}]*)/)?.[1]).toContain('position: relative;')
  })

  it('draws both parts from the same gradient, in the colours of the two tokens', () => {
    expect(both).toContain('var(--hf-stripe)')
    expect(over).toContain('--hf-stripe: var(--hf-colour-background-stripe-footer);')
    expect(above).toContain('--hf-stripe: var(--hf-colour-background-stripe);')
  })

  it('has neither part in forced colours or in print', () => {
    const media = footer.match(/@media \(forced-colors: active\), print \{\s*&::before,\s*&::after \{([^{}]*)\}/)?.[1]

    expect(media).toContain('display: none;')
  })
})

describe('the row of the header in page.css', () => {
  const header = css.slice(css.indexOf('.hf-page-header {'), css.indexOf('.hf-page-body {'))

  it('is a row with the logo and the theme button, and has no place for the menu', () => {
    expect(header).toContain('display: flex;')
    expect(header).toContain('align-items: center;')
    expect(header).not.toContain('.hf-navigation')
    expect(header).not.toContain('grid')
  })

  it('keeps the space under the logo that was between the logo and the line of the menu', () => {
    expect(header).toContain('padding-block: max(var(--hf-space-m), env(safe-area-inset-top, 0px)) var(--hf-space-xs);')
    expect(header).toContain('row-gap: var(--hf-space-xs);')
  })

  it('has 0.5rem between the logo and the first button, and no room between two buttons', () => {
    expect(header).not.toMatch(/(?<![a-z-])gap:|column-gap/)
    expect(header).toMatch(/> :where\(:first-child \+ \*\) \{\s*margin-inline-start: var\(--hf-space-s\);\s*\}/)
  })

  it('aligns the logo in its link to the top, so the link is as tall as the logo and not as the line of text', () => {
    expect(header).toMatch(/> :has\(> \.hf-logo\) > \.hf-logo \{[^}]*vertical-align: top;/)
  })

  it('keeps the logo an inline box, because a flex container around it would pass the underline of the link on to it', () => {
    expect(header).not.toMatch(/> :has\(> \.hf-logo\) \{[^}]*display: flex;/)
  })

  it('gives the logo the room the buttons leave, with room for its longest word or else the whole row', () => {
    const logo = header.match(/> :is\(\.hf-logo, :has\(> \.hf-logo\)\):first-child \{([^{}]*)@media/)?.[1]

    expect(logo).toContain('flex: 1 1 0;')
    expect(logo).toContain('min-inline-size: min(100%, var(--hf-wordmark-font-size) * 8);')
  })

  it('moves the buttons to the next row, at the end, when they do not fit beside that room', () => {
    expect(header).toContain('flex-wrap: wrap;')
    expect(header).toContain('justify-content: flex-end;')
  })

  it('hangs the shield in the margin on a screen only: Safari would hang it off the sheet of paper', () => {
    const hang = /margin-inline-start: calc\(-1 \* var\(--hf-logo-hang\)\);/g

    expect(css.match(hang)).toHaveLength(1)
    expect(header).toMatch(
      /@media screen and \(width >= 74rem\) \{\s*margin-inline-start: calc\(-1 \* var\(--hf-logo-hang\)\);/,
    )
  })
})

describe('the text in the footer in page.css', () => {
  const footer = css.slice(css.indexOf('.hf-page-footer {'), paperStart)
  // A nested media query of the footer, up to the closing brace at the depth of the query.
  const media = (query: string) =>
    footer.match(new RegExp(String.raw`@media \(${query}\) \{(.*?\n    \})\n`, 's'))?.[1] ?? ''

  const columns = media('width >= 40rem')

  it('keeps every line of text of the footer on one line from 40rem, but not the links', () => {
    expect(columns).toMatch(/> :not\(\.hf-navigation, \.hf-page-top-link\) \{\s*white-space: nowrap;\s*\}/)
  })

  it('lets a line break under that width, so a larger text size cannot make the page wider', () => {
    expect(footer.match(/white-space: nowrap;/g)).toHaveLength(1)
  })

  it('lets the column of the links take what is left, so the links wrap before the text does', () => {
    expect(columns).toContain('grid-template-columns: auto minmax(0, 1fr);')
    expect(columns).toContain('place-self: start end;')
  })

  it('has no place for a control any more: the theme switch is in the header', () => {
    expect(footer).not.toContain('nth-child(3)')
    expect(footer).not.toContain('hf-segmented-control')
  })

  it('has the links span all rows, so a second row of links does not push the lines of text apart', () => {
    expect(columns).toContain('grid-template-rows: auto auto 1fr;')
    expect(columns).toContain('grid-row: 1 / -1;')
  })

  it('balances the rows of links, in a list of inline blocks because a flex row cannot be balanced', () => {
    const list = footer.match(/\n {4}\.hf-navigation-list \{(.*?)\n {4}\}\n/s)?.[1] ?? ''

    expect(list).toContain('display: block;')
    expect(list).toContain('text-wrap: balance;')
    expect(list).toMatch(/> li \{[^}]*display: inline-block;[^}]*margin-inline-start: var\(--hf-space-l\);/)
    // The margin before a link, taken back at the start of the list, keeps links apart.
    expect(list).toContain('margin-inline-start: calc(-1 * var(--hf-space-l));')
  })
})

describe('the footer with a link to the top in page.css', () => {
  const footer = css.slice(css.indexOf('.hf-page-footer {'), paperStart)
  const withLink = footer.slice(footer.indexOf('&:has(> .hf-page-top-link) {'))
  // The part of the rule before its first nested rule.
  const own = withLink.match(/^[^{]*\{([^{}]*)/)?.[1] ?? ''
  const wide = withLink.match(/@media \(width >= 40rem\) \{(.*?\n {6}\})\n/s)?.[1] ?? ''

  it('adds a column for the link only when the footer has one, so a footer without it is as before', () => {
    expect(footer.match(/&:has\(> \.hf-page-top-link\)/g)).toHaveLength(1)
    expect(own).toContain('grid-template-columns: minmax(0, 1fr) auto;')
    expect(footer.match(/^\.hf-page-footer \{[^@]*/)?.[0]).toContain('grid-template-columns: minmax(0, 1fr);')
  })

  it('puts the link level with the two lines of text on a narrow screen and the links under them', () => {
    expect(withLink).toMatch(/> \.hf-page-top-link \{[^}]*grid-column: 2;[^}]*grid-row: 1 \/ 3;/)
    expect(withLink).toMatch(/> \.hf-navigation \{\s*grid-column: 1 \/ -1;/)
    expect(withLink).toMatch(/> :not\(\.hf-navigation, \.hf-page-top-link\) \{\s*grid-column: 1;/)
  })

  it('puts the link in a column of its own, top right, beside the links on a wide screen', () => {
    expect(wide).toContain('grid-template-columns: auto minmax(0, 1fr) auto;')
    expect(wide).toMatch(/> \.hf-page-top-link \{[^}]*grid-column: 3;[^}]*grid-row: 1 \/ -1;/)
    expect(wide).toMatch(/> \.hf-navigation \{\s*grid-column: 2;/)
  })

  it('leaves less space between the text and the link on a narrow screen than on a wide one', () => {
    expect(own).toContain('column-gap: var(--hf-space-s);')
    expect(wide).toContain('column-gap: var(--hf-space-xl);')
  })

  it('finds the links by their class, and not as the last child, which is the link to the top', () => {
    expect(footer).not.toContain(':last-child')
    expect(footer).toMatch(/> \.hf-navigation \{\s*margin-block-start: var\(--hf-space-s\);/)
  })
})

describe('the body in page.css', () => {
  const layout = readFileSync(join(import.meta.dirname, '../../tokens/layout.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')
  const token = (name: string) => Number(layout.match(new RegExp(String.raw`${name}: (\d+(?:\.\d+)?)rem;`))?.[1])
  const body = css.match(/\.hf-page-body \{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/)?.[1] ?? ''

  it('is one track of the width of the content under 52rem, and one track as wide as the page from there', () => {
    expect(token('--hf-content-max-width')).toBe(38)
    expect(token('--hf-page-max-width')).toBe(64)
    expect(body).toContain('grid-template-columns: minmax(0, var(--hf-content-max-width));')
    expect(body).toMatch(
      /@media \(width >= 52rem\) and \(height >= 32rem\) \{\s*grid-template-columns: minmax\(0, 1fr\);/,
    )
    expect(body.match(/grid-template-columns:/g)).toHaveLength(2)
  })

  it('puts the same space around the main as between the cells, with no gap of its own', () => {
    expect(body).toContain('--hf-page-body-cell-gap: var(--hf-space-xl);')
    expect(body).toContain('gap: var(--hf-page-body-cell-gap);')
    expect(body).not.toMatch(/(^|\s)column-gap:/)
    expect(css).not.toContain('--hf-page-body-column-gap')
  })

  it('keeps twice the largest space under the main', () => {
    expect(body).toContain('--hf-page-body-end-space: calc(2 * var(--hf-space-xl));')
    expect(body).toContain('padding-block: var(--hf-page-body-cell-gap) var(--hf-page-body-end-space);')
  })

  describe('a wide main beside a narrow sidebar, from 52rem to 66rem', () => {
    const range = '(width >= 52rem) and (width < 66rem) and (height >= 32rem)'
    const rule =
      css.match(/\.hf-page-main-grid\.hf-page-columns-wide-main \{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}/)?.[1] ?? ''
    const [paper = '', screen = ''] = rule.split(`@media screen and ${range}`)

    it('is one column in the order of the source', () => {
      expect(paper).toContain(`@media ${range}`)
      expect(paper).toContain('grid-template-areas: var(--hf-page-areas-narrow);')
      expect(paper).toContain('grid-template-rows: none;')
    })

    it('fills the width of the page on a screen', () => {
      expect(screen).toContain('grid-template-columns: minmax(0, 1fr);')
    })

    it('keeps a paragraph in a card as long as text elsewhere, but not the centred line of a result', () => {
      expect(screen).toMatch(
        /\.hf-card p:not\(\.hf-match-header-line\) \{\s*max-inline-size: var\(--hf-content-max-width\);/,
      )
      expect(paper).not.toContain('max-inline-size')
    })

    it('leaves paper as it was, with a column of 43.5rem', () => {
      expect(paper).toContain('grid-template-columns: minmax(0, 43.5rem);')
    })
  })

  describe('equal halves on a medium screen', () => {
    const tokens = readFileSync(join(import.meta.dirname, '../../tokens/layout.css'), 'utf8').replace(
      /\/\*.*?\*\//gs,
      '',
    )
    // From 52rem up to and not including 66rem, at least 32rem high, and not on paper.
    const range = '@media screen and (width >= 52rem) and (width < 66rem) and (height >= 32rem)'
    const halves = tokens.slice(tokens.indexOf(range))

    it('makes the sets with a sidebar on the end side equal to "equal", in that range only', () => {
      expect(tokens).toContain(range)
      expect(halves).toContain('--hf-page-columns-side: var(--hf-page-columns-equal);')
      expect(halves).toContain('--hf-page-columns-narrow-side: var(--hf-page-columns-equal);')
      expect(tokens.match(/--hf-page-columns-(side|narrow-side): var/g)).toHaveLength(2)
    })

    it('leaves the sets of a search and of a wide main as they are', () => {
      expect(halves).not.toMatch(/--hf-page-columns-(start-side|wide-main|equal):/)
    })

    it('gives a wide list one column over the width of the page in that range, on a screen', () => {
      const rule =
        css.match(/\.hf-page-main-grid\.hf-page-columns-wide-list \{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}/)?.[1] ??
        ''

      expect(rule.trim().startsWith(range)).toBe(true)
      expect(rule).toContain('grid-template-areas: var(--hf-page-areas-narrow);')
      expect(rule).toContain('grid-template-columns: minmax(0, 1fr);')
      expect(rule).toContain('grid-template-rows: none;')
      expect(rule).toMatch(/\.hf-card p \{\s*max-inline-size: var\(--hf-content-max-width\);/)
    })

    it('keeps a wide list in the main column of "narrow-side" from 66rem', () => {
      expect(tokens).toContain('--hf-page-columns-wide-list: var(--hf-page-columns-narrow-side);')
    })
  })

  it('leaves no trace of the old layout: no sidebar, introduction, wide page or subgrid', () => {
    const layoutCss = readFileSync(join(import.meta.dirname, '../../tokens/layout.css'), 'utf8')

    expect(css).not.toMatch(/hf-page-(sidebar|intro|cells|main-wide)|subgrid/)
    expect(layoutCss).not.toMatch(/max-width-(wide|broad)|sidebar-width/)
  })
})

describe('the cells of the main in page.css', () => {
  const rule = css.match(/\.hf-page-main \{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/)?.[1] ?? ''

  it('puts them under each other in one track that can shrink to 0, as wide as the content', () => {
    expect(rule).toContain('grid-template-columns: minmax(0, 1fr);')
    expect(rule).toContain('max-inline-size: var(--hf-content-max-width);')
  })

  it('has no auto-fit: a column never puts its cells side by side by itself', () => {
    expect(css).not.toContain('auto-fit')
  })
})

describe('the title row in page.css', () => {
  const rule = css.match(/\.hf-page-title\s*\{(.*?)\n {2}\}/s)?.[1] ?? ''

  it('wraps, so the control goes under the heading where they do not fit side by side', () => {
    expect(rule).toMatch(/display: flex/)
    expect(rule).toMatch(/flex-wrap: wrap/)
  })

  it('keeps the control at the end of the row, beside the heading and under it', () => {
    expect(rule).toMatch(/> :not\(:first-child\)\s*\{\s*margin-inline-start: auto;/)
  })

  it('lets wrapped="start" keep the control on the left when it wraps', () => {
    expect(css).toMatch(/&\.hf-page-title-start > :not\(:first-child\)\s*\{\s*margin-inline-start: 0;/)
  })
})

describe('the grid of a page with areas in page.css', () => {
  const layout = readFileSync(join(import.meta.dirname, '../../tokens/layout.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')
  const grid = css.match(/\.hf-page-main-grid \{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/)?.[1] ?? ''

  it('has one rule for a narrow screen and one from 52rem, and 52rem is written out once for the grid', () => {
    expect(grid).toContain('grid-template-areas: var(--hf-page-areas-narrow);')
    expect(grid).toContain('@media (width >= 52rem) and (height >= 32rem)')
    expect(grid).toContain('grid-template-areas: var(--hf-page-areas-wide);')
    expect(grid).toContain('grid-template-columns: var(--hf-page-columns);')
    expect(grid.match(/52rem/g)).toHaveLength(1)
  })

  it('is as wide as the page, not as wide as the content of a main without areas', () => {
    expect(grid).toContain('max-inline-size: none;')
    expect(css.indexOf('.hf-page-main-grid {')).toBeGreaterThan(css.indexOf('.hf-page-main {'))
  })

  it('has no order and no new rule with :has() for the grid, the toolbar or the section', () => {
    const after = css.slice(css.indexOf('.hf-page-main-grid {'), css.indexOf('.hf-page-title'))

    expect(after).not.toMatch(/(^|[\s;{])order:/)
    expect(after).not.toContain(':has(')
    expect(css.slice(css.indexOf('.hf-page-toolbar'))).not.toMatch(/(^|[\s;{])order:/)
  })

  it('has the same space between the cells as elsewhere, 2rem, across and down', () => {
    expect(css.match(/\.hf-page-main \{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/)?.[1]).toContain(
      'gap: var(--hf-page-body-cell-gap);',
    )
    expect(css.match(/\.hf-page-section \{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/)?.[1]).toContain(
      'gap: var(--hf-page-body-cell-gap);',
    )
  })

  it('does not stick, and makes the toolbar a wrapping row', () => {
    const toolbar = css.match(/\.hf-page-toolbar \{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/)?.[1] ?? ''

    expect(toolbar).toContain('flex-wrap: wrap;')
    expect(toolbar).not.toContain('sticky')
  })

  describe.each(['side', 'equal', 'narrow-side', 'start-side'])('the columns %s', (name) => {
    const value = layout.match(new RegExp(String.raw`--hf-page-columns-${name}: ([^;]*);`))?.[1] ?? ''
    const tracks = value.match(/minmax\([^)]*\)/g) ?? []
    const rem = (track: string, index: number) => Number(track.match(/([\d.]+)rem/g)?.[index]?.replace('rem', '') ?? 0)

    it('has two tracks that fill the page of 64rem with 2rem between them', () => {
      expect(tracks).toHaveLength(2)

      if (name === 'start-side') {
        expect(rem(tracks[0] ?? '', 0)).toBe(17.5)
      } else {
        expect(rem(tracks[0] ?? '', 1) + rem(tracks[1] ?? '', 1) + 2).toBe(64)
      }
    })

    it('lets the tracks shrink only to a width that fits in 52rem, where the columns start side by side', () => {
      expect(rem(tracks[0] ?? '', 0) + rem(tracks[1] ?? '', 0)).toBeLessThanOrEqual(roomAtTheBoundary)
    })
  })
})

describe('page.css on paper', () => {
  const paper = css.slice(paperStart)

  it('stacks the page as blocks, so Firefox starts the content on the first sheet', () => {
    expect(paper).toMatch(
      /\.hf-page,\s*\.hf-page-body,\s*\.hf-page-main,\s*\.hf-page-section,\s*\.hf-page-flow,\s*\.hf-page-flow-item \{\s*display: block;\s*\}/u,
    )
    expect(paper).toMatch(/\.hf-page \{\s*min-block-size: 0;\s*\}/u)
  })

  it('takes the strip over the top edge off every sheet', () => {
    expect(paper).toMatch(/\.hf-page-top-edge \{\s*display: none;\s*\}/u)
  })

  it('puts space between the blocks, and keeps the link back above the title', () => {
    expect(paper).toMatch(
      /\.hf-page-section > :not\(:last-child\),\s*\.hf-page-flow > :not\(:last-child\),\s*\.hf-page-flow-item > :not\(:last-child\) \{\s*margin-block: 0 var\(--hf-page-body-cell-gap\);/u,
    )
    expect(paper).toMatch(/\.hf-page-main > \.hf-page-back \{\s*margin-block-end: var\(--hf-space-m\);/u)
    expect(paper).toContain('padding-block-end: var(--hf-page-body-cell-gap);')
  })
})

describe('the header of page.css on paper', () => {
  it('has space under the logo, which stands there without the menu', () => {
    expect(css.slice(paperStart)).toMatch(/\.hf-page-header \{\s*padding-block-end: var\(--hf-space-m\);\s*\}/u)
  })
})

describe('the footer of page.css on paper', () => {
  const paper = css.slice(paperStart)

  it('stays on one sheet', () => {
    expect(paper).toMatch(/\.hf-page-footer \{\s*break-inside: avoid;\s*\}/u)
  })

  it('gives a line that is only on paper the width of the footer, and lets it wrap', () => {
    const line = paper.match(/\.hf-page-footer > \.hf-print-only \{([^{}]*)\}/u)?.[1]

    expect(line).toContain('grid-column: 1 / -1;')
    expect(line).toContain('overflow-wrap: anywhere;')
    expect(line).toContain('white-space: normal;')
  })
})

describe('the invitation above the footer', () => {
  it('takes the column of the body, and is gone on a page that asks for none', () => {
    const rule = css.match(/\.hf-page-invitation \{([^{}]*)/)?.[1] ?? ''

    expect(rule).toContain('--hf-colour-text-link: var(--hf-colour-text-invitation);')
    expect(rule).toContain('grid-template-columns: minmax(0, var(--hf-content-max-width));')
    expect(css).toMatch(/\.hf-page:has\(\[data-hf-no-invitation\]\) \.hf-page-invitation \{\s*display: none;/)
  })
})

describe('Page.Columns in page.css', () => {
  const screen =
    css.match(/@media screen and \(width >= 52rem\) and \(height >= 32rem\) \{[\s\S]*?\n {2}\}\n/)?.[0] ?? ''

  it('floats each item to its side, under the earlier item of that side, only on a wide screen', () => {
    expect(screen).toMatch(/\.hf-page-flow-start \{\s*clear: inline-start;\s*float: inline-start;\s*\}/)
    expect(screen).toMatch(/\.hf-page-flow-end \{\s*clear: inline-end;\s*float: inline-end;\s*\}/)
    expect(screen).toContain('inline-size: calc((100% - var(--hf-page-body-cell-gap)) / 2);')
    expect(css.replace(screen, '')).not.toMatch(/float: inline-(start|end)/)
  })
})

describe('the row of the header that stays in page.css', () => {
  const screens = (query: string) => {
    // The last: Page.Columns has a block with the same query as the wide row.
    const start = css.lastIndexOf(`@media screen and ${query} {`)

    expect(start).toBeGreaterThan(-1)

    return css.slice(start, css.indexOf('\n  }\n', start))
  }
  const narrow = screens('(width >= 20em) and (height >= 32rem)')
  const wide = screens('(width >= 52rem) and (height >= 32rem)')

  it('is sticky in a window of 20em by 32rem or more, and on no other window or on paper', () => {
    expect(narrow).toContain('position: sticky;')
    expect([...css.matchAll(/\.hf-page-header \{[^}]*position: sticky/g)]).toHaveLength(1)
  })

  it('lies over what scrolls under it and under the strip over the status bar', () => {
    const header = Number(narrow.match(/z-index: (\d+)/)?.[1])
    const strip = Number(css.match(/\.hf-page-top-edge \{[^}]*z-index: (\d+)/)?.[1])

    expect(header).toBeGreaterThan(1)
    expect(strip).toBeGreaterThan(header)
  })

  it('sticks under 52rem where it stands at the top of the page, so the row does not move', () => {
    // At the top of the page the header starts at the top of the window, so any other offset
    // would let the row travel before it sticks.
    expect(narrow).toContain('inset-block-start: 0;')
    expect(css).toMatch(
      /@media screen and \(width < 52rem\) \{\s*padding-block: max\(var\(--hf-space-s\), var\(--hf-top-edge, env\(safe-area-inset-top, 0px\)\)\) var\(--hf-space-s\);\s*\}/,
    )
  })

  it('says how far down the row that stays reaches, with 8px above and below it', () => {
    expect(narrow).toMatch(
      /--hf-page-header-stuck: calc\(\s*max\(var\(--hf-space-s\), var\(--hf-top-edge, env\(safe-area-inset-top, 0px\)\)\) \+\s*max\(2\.75rem, var\(--hf-logo-mark-size\)\) \+ var\(--hf-space-s\)\s*\);/,
    )
    expect(wide).toContain('--hf-page-header-stuck: calc(var(--hf-top-edge, 0px) + 2.75rem + 2 * var(--hf-space-s));')
  })

  it('shrinks the shield and the wordmark from 52rem only, to 5/9, over the first 80px', () => {
    expect(narrow).not.toContain('scale:')
    expect(wide).toContain('animation-range: 0 80px;')
    expect(css).toMatch(/@keyframes hf-page-header-logo \{\s*to \{\s*scale: calc\(5 \/ 9\);/)
  })

  // The shield keeps its right side and the wordmark its left side, so the wordmark stays
  // where it is and the space between them stays --hf-logo-gap. A scale does that from the
  // origin; anything else that moves a part of the logo sideways breaks it.
  describe.each([
    ['the scroll animation', '@supports (animation-timeline'],
    ['the fallback with the script', '@supports not ((animation-timeline'],
  ])('keeps the wordmark in its place and the shield on its right side, in %s', (_, supports) => {
    const start = wide.indexOf(supports)
    const end = wide.indexOf('\n      }\n', start)
    // A nested @media rule counts as part of the rule around it.
    const block = wide.slice(start, end).replace(/@media[^{]*\{([^{}]*)\}/g, '$1')
    // The declarations of every rule in the block that names the part of the logo.
    const declarations = (part: string) =>
      [...block.matchAll(/([^{};]+)\{([^{}]*)\}/g)]
        .filter(([, selector]) => new RegExp(String.raw`\.${part}(?![-\w])`).test(selector!))
        .map(([, , body]) => body!)
        .join('')

    it.each(['hf-logo-mark', 'hf-logo-wordmark'])('only changes the size of .%s', (part) => {
      expect(declarations(part)).not.toBe('')
      expect(declarations(part)).not.toMatch(/translate|transform|margin|inset|position/)

      const animations = [...declarations(part).matchAll(/animation-name: ([\w-]+);/g)].map(([, name]) => name!)
      // The last one wins: the first is the move down of the row, which the parts don't take.
      const animation = animations.at(-1)

      if (animation === undefined) {
        expect(declarations(part)).toMatch(/scale: calc\(1 - var\(--hf-page-header-shrink, 0\) \* 4 \/ 9\);/)
      } else {
        const frames = css.match(new RegExp(String.raw`@keyframes ${animation} \{\s*to \{([^{}]*)\}`))?.[1]

        expect(frames?.trim()).toBe('scale: calc(5 / 9);')
      }
    })
  })

  it('scales the shield from its right side and the wordmark from its left side', () => {
    expect(wide).toMatch(/\.hf-logo-mark \{\s*transform-origin: right center;\s*\}/)
    expect(wide).toMatch(/\.hf-logo-wordmark \{\s*transform-origin: left center;\s*\}/)
    expect([...css.matchAll(/transform-origin/g)]).toHaveLength(2)
  })

  it('changes size in one step with less motion', () => {
    expect(wide).toMatch(
      /prefers-reduced-motion: reduce\) \{[^}]*animation-range: 0 16px;\s*animation-timing-function: steps\(1, jump-end\);/,
    )
  })

  it('takes how far the page has scrolled from the script, without scroll animations', () => {
    expect(wide).toMatch(/@supports not \(\(animation-timeline: scroll\(\)\)[^{]*\{[\s\S]*--hf-page-header-shrink/)
  })

  it('shows where it ends in forced colours, without a change of height', () => {
    expect(narrow).toMatch(
      /forced-colors: active\) \{\s*border-block-end: 1px solid CanvasText;\s*padding-block-end: calc\(var\(--hf-space-xs\) - 1px\);/,
    )
    expect(narrow).toMatch(/@media \(width < 52rem\) \{\s*padding-block-end: calc\(var\(--hf-space-s\) - 1px\);/)
  })

  it('lets a released header scroll away, without shrinking and without room kept for it', () => {
    const start = css.indexOf('@media screen {\n    :root:has(.hf-page > .hf-page-header[data-hf-row-released])')
    const released = css.slice(start, css.indexOf('\n  }\n', start))

    expect(start).toBeGreaterThan(css.lastIndexOf('position: sticky;'))
    expect(released).toContain('--hf-page-header-stuck: initial;')
    expect(released).toMatch(/\.hf-page-header\[data-hf-row-released\] \{\s*position: static;/)
    expect(released).toMatch(
      /> \*,\s*\.hf-logo-mark,\s*\.hf-logo-wordmark \{\s*animation-name: none;\s*scale: none;\s*translate: none;/,
    )
  })

  it('has a line of 1px beside the bars on the closed iPhone Duo only', () => {
    const duo = screens('(device-width: 466px) and (device-height: 678px) and (width: 382px)')

    for (const bar of [
      '.hf-page-top-edge',
      '.hf-page-header',
      '.hf-page > .hf-navigation-header',
      '.hf-page-shortcuts',
    ]) {
      expect(duo).toContain(bar)
    }

    expect(duo).toContain('border-inline-end: 1px solid var(--hf-colour-background-header);')
    expect(duo).toContain('border-inline-end-color: var(--hf-colour-border-shortcuts);')
    expect([...css.matchAll(/border-inline-end: 1px/g)]).toHaveLength(1)
  })
})

describe('the row of the header (#2893)', () => {
  const noScript = css.match(/@media screen and \(scripting: none\) \{([\s\S]*?)\n {2}\}\n/)?.[1] ?? ''

  it('does not stay without JavaScript, and the bars under it start at the top of the window', () => {
    expect(noScript).toMatch(/:root:has\(\.hf-page > \.hf-page-header\) \{\s*--hf-page-header-stuck: initial;\s*\}/)
    expect(noScript).toMatch(/\.hf-page-header \{\s*position: static;/)
    expect(noScript).toContain('animation-name: none;')
    // After the rules that make the row stay, which have the same weight.
    expect(css.indexOf('(scripting: none)')).toBeGreaterThan(css.indexOf('position: sticky;'))
  })

  it('keeps two buttons together: the logo takes the whole row where both do not fit beside it', () => {
    expect(css).toMatch(/&:has\(> \.hf-round-button ~ \.hf-round-button\) > :is\(\.hf-logo,/)
    expect(css).toContain('(var(--hf-wordmark-font-size) * 8 + var(--hf-space-s) + 5.5rem - 100%) * 999')
  })
})
