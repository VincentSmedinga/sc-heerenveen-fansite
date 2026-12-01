import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, fallback, role } from '../../tokens/colourRoles'

const css = readFileSync(join(import.meta.dirname, 'data-table.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('data-table.css', () => {
  it('lets a long row header break anywhere, so the page does not scroll sideways, and so can the header of that column', () => {
    const start = css.indexOf('.hf-data-table tbody th,')

    expect(start).not.toBe(-1)
    expect(css.slice(start, css.indexOf('}', start))).toContain('thead th:first-child')
    expect(css.slice(start, css.indexOf('}', start))).toMatch(/overflow-wrap: anywhere/u)
  })

  it('keeps the column of the row headers from shrinking to one letter in a narrow table', () => {
    const start = css.indexOf('.hf-data-table tbody th,')

    expect(css.slice(start, css.indexOf('}', start))).toMatch(/min-inline-size: 2em/u)
  })

  it('breaks a name only between words with all columns, also without JavaScript, and never wider than the block', () => {
    const start = css.search(
      /\.hf-data-table-more:is\(\[data-open\], :not\(\[data-ready\]\)\):not\(\.hf-card-share-copy \*\)\s+:is\(\.hf-data-table, \.hf-bar-table\)\s+:is\(tbody th, thead th:first-child\) \{/u,
    )

    expect(start).not.toBe(-1)

    const rule = css.slice(start, css.indexOf('}', start))

    // `break-word` counts the longest word as the smallest width of the column, so the table
    // gets wider and scrolls. `anywhere` and automatic hyphens let the column shrink first.
    expect(rule).toMatch(/overflow-wrap: break-word;/u)
    expect(rule).toMatch(/hyphens: manual;/u)
    expect(rule).toMatch(/max-inline-size: calc\(100cqi - 2 \* var\(--hf-space-s\)\);/u)
    // A name of a player in the cell sets `anywhere` itself, so it takes the cell's value.
    expect(rule).toMatch(/\* \{\s*overflow-wrap: inherit;/u)
    // Safari leaves the width of a flag out of the column while it has a largest width in per
    // cent, so the longest name beside a flag would break.
    expect(css.slice(start)).toMatch(/^[^@]*\.hf-flag \{\s*max-inline-size: none;/u)
  })

  it('puts two tables under each other, and side by side from 34.25rem of the block, with the legend under both', () => {
    const start = css.indexOf('.hf-data-table-beside {')
    const wide = css.indexOf('@container hf-data-table-more (inline-size >= 34.25rem)')

    expect(start).not.toBe(-1)
    // One column that may be narrower than its content, so a phone does not scroll sideways.
    expect(css.slice(start, css.indexOf('> *', start))).toContain('grid-template-columns: minmax(0, 1fr);')
    expect(css.slice(start, css.indexOf('> *', start))).toContain('gap: var(--hf-space-l) var(--hf-space-m);')
    expect(wide).toBeGreaterThan(start)

    const rules = css.slice(wide, css.indexOf('\n  }\n', wide))

    expect(rules).toContain('grid-template-columns: repeat(2, minmax(0, 1fr));')
    expect(rules).toMatch(/> \.hf-bar-legend \{\s*grid-column: 1 \/ -1;/u)
    // The cells keep their space: a table that does not fit never gets tighter.
    expect(rules).not.toContain('padding')
  })

  it('lets a name go under its flag where the place is narrow for the size of the text', () => {
    const start = css.indexOf('@container hf-data-table-more (inline-size < 12em)')

    expect(start).not.toBe(-1)
    // In `em`, so letters of 200% on a phone count as narrow and normal letters never do.
    expect(css.slice(start, css.indexOf('}', start))).toMatch(
      /\.hf-data-table-more:is\(\[data-open\], :not\(\[data-ready\]\)\):not\(\.hf-card-share-copy \*\)[^{]*:is\(\.hf-player-name-numbered, \.hf-player-name-link, \.hf-country-name\) \{\s*flex-wrap: wrap;/u,
    )
  })

  it('leaves the image of a card out of every rule for a table with all its columns that wraps names', () => {
    // The copy of a card keeps `data-open`, and an image can't scroll to the last column.
    const selectors = [
      ...css.matchAll(
        /\.hf-data-table-more:is\(\[data-open\], :not\(\[data-ready\]\)\)[^{]*:is\(\.hf-data-table, \.hf-bar-table\)/gu,
      ),
    ]

    expect(selectors).toHaveLength(2)

    for (const [selector] of selectors) {
      expect(selector).toContain(':not(.hf-card-share-copy *)')
    }
  })

  it('gives the second line of a row header secondary text in both kinds of table', () => {
    expect(css).toMatch(/\.hf-data-table \.hf-data-table-secondary \{[^}]*display: block;/u)
  })

  it('fills the total row and puts a heavier line above it', () => {
    expect(css).toMatch(
      /\.hf-data-table-total :is\(th, td\) \{[^}]*background-color:[^}]*border-block-start: 2px solid/u,
    )
  })

  it('folds a column under 44rem of the table itself, and not of the window', () => {
    expect(css).toMatch(/\.hf-data-table-fold \{[^}]*container: hf-data-table-fold hf-table \/ inline-size;/u)

    const start = css.indexOf('@container hf-data-table-fold (inline-size < 44rem)')

    expect(start).not.toBe(-1)
    expect(css.slice(start)).toMatch(/\.hf-data-table-fold-column \{\s*display: none;/u)
    expect(css.slice(start)).toMatch(/\.hf-data-table-folded \{\s*display: block;/u)
    expect(css).toMatch(/\.hf-data-table-text \.hf-data-table-folded \{\s*display: none;/u)
  })

  it('hides the more columns only in a block under 25rem of its own, and only after the script has run', () => {
    expect(css).toMatch(/\.hf-data-table-more \{[^}]*container: hf-data-table-more \/ inline-size;/u)
    expect(css).toMatch(/\.hf-data-table-more \.hf-data-table-more-button \{\s*display: none;/u)
    expect(css).toMatch(/\.hf-data-table-more-button \{[^}]*font-size: var\(--hf-body-font-size\);/u)

    const start = css.indexOf('@container hf-data-table-more (inline-size < 25rem)')

    expect(start).not.toBe(-1)
    expect(css.slice(start)).toMatch(
      /\.hf-data-table-more\[data-ready\] \.hf-data-table-more-button \{\s*display: inline-block;/u,
    )
    expect(css.slice(start)).toMatch(
      /\.hf-data-table-more\[data-ready\]:not\(\[data-open\]\) \.hf-more-column \{\s*display: none;/u,
    )
  })

  it('puts small tables side by side only as far as they fit, by the width of their place and not the screen', () => {
    const start = css.indexOf('.hf-data-table-group {')

    expect(start).not.toBe(-1)
    expect(css.slice(start, css.indexOf('\n  }\n', start))).toMatch(
      /grid-template-columns: repeat\(auto-fit, minmax\(min\(\d+(?:\.\d+)?rem, 100%\), 1fr\)\)/u,
    )
    expect(css).not.toMatch(/@media \((?:min|max)-width/u)
  })

  it('stands only as many tables side by side as fit a row on one line, in a group that knows how long its rows are', () => {
    expect(css).toMatch(
      /\.hf-data-table-group-fit \{\s*grid-template-columns: repeat\(\s*auto-fit,\s*minmax\(min\(calc\(var\(--hf-data-table-group-row\) \* 1ch \+ 2\.125rem\), 100%\), 1fr\)\s*\);/u,
    )
  })

  it('puts the third table of such a group directly under the second, beside the first', () => {
    expect(css).toMatch(/\.hf-data-table-group-fit \{[^}]*grid-template-rows: auto 1fr;/u)
    expect(css).toMatch(/& > :first-child \{\s*grid-row: span 2;/u)
  })

  it('never breaks a label behind a marker in such a group, such as the score 11–0', () => {
    expect(css).toMatch(/& \.hf-data-table-marked \{\s*white-space: nowrap;/u)
  })

  it('lets a long score break after its dash in a table with all its columns and little room, also without JavaScript', () => {
    expect(css).toMatch(
      /@container hf-data-table-more \(inline-size < 18\.375rem\) \{\s*\.hf-data-table-more:is\(\[data-open\], :not\(\[data-ready\]\)\) \.hf-data-table td\.hf-cell-breaks \{\s*white-space: normal;/u,
    )
  })

  it('lets a header beside a hidden one run over it by three steps m, and wrap when that is not enough', () => {
    const rule =
      /thead th:first-child:has\(\+ th > \.hf-visually-hidden:only-child\) > \[aria-hidden='true'\] \{([^}]*)\}/u.exec(
        css,
      )?.[1]

    expect(rule).toMatch(/display: block;\s*margin-inline-end: calc\(-3 \* var\(--hf-space-m\)\);/u)
    // It may not be forced onto one line: then it lies over the table beside it.
    expect(rule).not.toContain('nowrap')
  })

  it('scrolls a table that does not fit sideways in its own block, which keeps hidden words inside it', () => {
    // Never up or down (`hidden`): the swipe of a finger belongs to the page.
    expect(css).toMatch(/\.hf-table-scroll \{\s*overflow: auto hidden;\s*position: relative;\s*\}/u)
  })

  it('keeps the line for screen readers after a sort inside the block, so nothing sticks out below', () => {
    expect(css).toMatch(/\.hf-table-scroll > \.hf-data-table-status \{\s*inset-block-start: 0;\s*\}/u)
  })

  it('shows the full stop after the legend behind the last item that is left, while the others are hidden', () => {
    const closed = css.slice(css.indexOf('@container hf-data-table-more (inline-size < 25rem)'))

    expect(closed).toMatch(
      /\.hf-data-table-more\[data-ready\]:not\(\[data-open\]\) \.hf-table-legend-stop-closed \{\s*display: inline;/u,
    )
  })

  it('keeps a season whole', () => {
    expect(css).toMatch(/\.hf-data-table \.hf-data-table-whole \{\s*white-space: nowrap;/u)
  })

  it('keeps room behind the last column of signs, for the ring of its link', () => {
    expect(css).toMatch(
      /\.hf-table-scroll \.hf-data-table-mark-column:last-child \{\s*padding-inline-end: var\(--hf-space-s\);/u,
    )
  })

  it('draws a sign in red text on a red fill', () => {
    expect(css).toMatch(
      /\.hf-data-table-mark \{[^}]*background-color: var\(--hf-colour-background-missing\);[^}]*color: var\(--hf-colour-text-missing\);/u,
    )
  })

  it.each(['light', 'dark'] as const)('has a sign whose text reaches 4.5:1 on its fill in %s', (theme) => {
    expect(contrast(role('text-missing')[theme], role('background-missing')[theme])).toBeGreaterThanOrEqual(4.5)
  })

  it('has a sign whose text reaches 4.5:1 on its fill in a browser without light-dark()', () => {
    expect(contrast(fallback('text-missing'), fallback('background-missing'))).toBeGreaterThanOrEqual(4.5)
  })
})
