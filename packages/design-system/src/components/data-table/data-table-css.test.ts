import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, fallback, mixOn, role } from '../../tokens/colourRoles'

const css = readFileSync(join(import.meta.dirname, 'data-table.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

/** The rule that starts with this selector, up to its first closing brace. */
const ruleOf = (selector: string, source = css) => {
  const start = source.indexOf(selector)

  expect(start, selector).not.toBe(-1)

  return source.slice(start, source.indexOf('}', start))
}

/** The CSS on one line, for a selector that Prettier breaks over more. */
const flat = css.replaceAll(/\s+/gu, ' ').replaceAll(':has( ', ':has(').replaceAll(') ) ', ')) ')

/** The block of columns behind the button while it is closed, outside the image of a card. */
const closedMore =
  '.hf-data-table-more[data-ready]:not([data-open], .hf-card-share-copy *):has(th:is(.hf-more-column, .hf-more-narrow, .hf-more-narrower, .hf-more-narrowest, .hf-more-tiny))'

/** The CSS without what stands in the `@media screen` blocks, so without what paper skips. */
const forPaper = () => {
  let rest = css

  for (let start = rest.indexOf('@media screen'); start !== -1; start = rest.indexOf('@media screen')) {
    let end = rest.indexOf('{', start) + 1

    for (let depth = 1; depth > 0 && end < rest.length; end += 1) {
      depth += rest[end] === '{' ? 1 : rest[end] === '}' ? -1 : 0
    }

    rest = rest.slice(0, start) + rest.slice(end)
  }

  return rest
}

describe('data-table.css', () => {
  it('keeps the column of the row headers from shrinking to one letter in a narrow table', () => {
    const start = css.indexOf('.hf-data-table tbody th,')

    expect(css.slice(start, css.indexOf('}', start))).toMatch(/min-inline-size: 2em/u)
  })

  it('lets a long row header break anywhere, so the page does not scroll sideways, and so can the header of that column', () => {
    const rule = ruleOf('.hf-data-table tbody th,\n  .hf-data-table thead th:first-child {')

    expect(rule).toMatch(/overflow-wrap: anywhere/u)
  })

  it('keeps room for a season in a row header, but not in a quiet one, whose column header stays whole', () => {
    expect(ruleOf('.hf-data-table-text tbody th:not(.hf-data-table-quiet) {')).toMatch(/min-inline-size: 7ch/u)
    expect(css).not.toMatch(/\.hf-data-table-text tbody th \{/u)

    const header = ruleOf('.hf-data-table-text thead th.hf-data-table-quiet-head {')

    expect(header).toMatch(/overflow-wrap: normal/u)
    expect(header).toMatch(/hyphens: manual/u)
  })

  it('gives a context row header the weight of the other cells, but not in the total row', () => {
    const rule = ruleOf(".hf-data-table-context tbody tr:not(.hf-data-table-total) > th[scope='row'] {")

    expect(rule).toMatch(/font-weight: var\(--hf-body-font-weight\)/u)
    // Nothing else changes: the size and the colour stay those of the other cells.
    expect(rule).not.toMatch(/color|font-size/u)
  })

  it.each([
    // A table with the place of a bar: the standings and the lists of players.
    ".hf-bar-table tbody th[scope='row'],",
    // A row header with a link or the name of a player or a country, in any other table.
    '.hf-data-table tbody th:has(a, .hf-player-name, .hf-country-name),',
    // The first column of a table whose headers are the key of a chart.
    '.hf-data-table-keyed :is(tbody th, thead th:first-child),',
    // The whole first column of a table in "Toon meer".
    '.hf-data-table-more :is(.hf-data-table, .hf-bar-table) :is(tbody th, thead th:first-child) {',
  ])('breaks a name only between words, and never wider than its block: %s', (selector) => {
    const rule = ruleOf(selector)

    // `break-word` counts the longest word as the smallest width of the column, so the table
    // gets wider and scrolls. `anywhere` and automatic hyphens let the column shrink first.
    expect(rule).toMatch(/overflow-wrap: break-word;/u)
    expect(rule).toMatch(/hyphens: manual;/u)
    expect(rule).toMatch(/max-inline-size: calc\(100cqi - 2 \* var\(--hf-space-s\)\);/u)
    // A name of a player in the cell sets `anywhere` itself, so it takes the cell's value.
    expect(rule).toMatch(/\* \{\s*overflow-wrap: inherit;/u)
    // Safari leaves the width of a flag out of the column while it has a largest width in per
    // cent, so the longest name beside a flag would break.
    expect(css.slice(css.indexOf(rule))).toMatch(/^[^@]*\.hf-flag \{\s*max-inline-size: none;/u)
  })

  it.each([
    ['.hf-data-table-group-fit .hf-data-table :is(tbody th, thead th:first-child) {', true],
    [`${closedMore} .hf-data-table :is(tbody th, thead th:first-child) {`, true],
    [
      `${closedMore} .hf-bar-table:not(.hf-player-figures *, .hf-top-scorers *) :is(tbody th, thead th:first-child) {`,
      false,
    ],
  ])('lets a name break anywhere where a table has to fit: %s', (selector, hyphenates) => {
    // The small tables of a group with `rowLength` have no block that scrolls, and a table with
    // columns behind the button fits its block.
    const rule = ruleOf(selector, flat)

    expect(rule).toMatch(/max-inline-size: none;/u)
    expect(rule).toMatch(/overflow-wrap: anywhere;/u)
    expect(rule.includes('hyphens: auto;')).toBe(hyphenates)
  })

  it('lets the names of a table with columns behind a button break anywhere only while the button shows', () => {
    // From 25rem every column shows without a button, and a name stays whole there.
    const open = flat.indexOf('@container hf-data-table-more (inline-size < 25rem)')

    expect(flat.indexOf(`${closedMore} .hf-data-table :is(`)).toBeGreaterThan(open)
    expect(
      flat.indexOf(`${closedMore} .hf-bar-table:not(.hf-player-figures *, .hf-top-scorers *) :is(`),
    ).toBeGreaterThan(open)
  })

  it('keeps the names of the figures of the players whole before the script runs too', () => {
    // Else a name would break until the script runs, and the table would jump (#2794).
    expect(flat.match(/\.hf-bar-table:not\(\.hf-player-figures \*, \.hf-top-scorers \*\) :is\(/gu)).toHaveLength(2)
  })

  it('keeps a name in the image of a card whole, however wide it is', () => {
    const rule = ruleOf('.hf-card-share-copy :is(.hf-data-table, .hf-bar-table) :is(tbody th, thead th:first-child) {')

    expect(rule).toMatch(/max-inline-size: none;/u)
    expect(rule).not.toMatch(/overflow-wrap|hyphens/u)
    // The name of a player outside a row header sets `anywhere` itself.
    expect(ruleOf('.hf-card-share-copy :is(.hf-data-table, .hf-bar-table) td .hf-player-name {')).toMatch(
      /overflow-wrap: break-word;/u,
    )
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

  it('leaves the image of a card out of the rule that puts a name under its flag', () => {
    // The copy of a card keeps `data-open`, and in an image a name wraps beside its flag.
    const selectors = [
      ...css.matchAll(
        /\.hf-data-table-more:is\(\[data-open\], :not\(\[data-ready\]\)\)[^{]*:is\(\.hf-data-table, \.hf-bar-table\)/gu,
      ),
    ]

    expect(selectors).toHaveLength(1)
    expect(selectors[0]?.[0]).toContain(':not(.hf-card-share-copy *)')
  })

  // With large text a table scrolls before a word of a name or a header breaks in two (#2754).
  it('keeps the words of the first column whole in a narrow block with large text', () => {
    expect(css).toMatch(
      /@container hf-table \(inline-size < 14em\) \{\s*\.hf-table-scroll > :is\(\.hf-data-table, \.hf-bar-table\) :is\(tbody th, thead th:first-child\) \{\s*overflow-wrap: break-word;/u,
    )
    // A name has no largest width, so it is whole also when it is wider than the block.
    expect(css).toMatch(/th:has\(\.hf-player-name\):not\(:has\(\.hf-flag\)\) \{\s*max-inline-size: none;/u)
  })

  it('breaks a name anywhere behind "Toon meer" only where the block holds enough letters', () => {
    const gates = [...css.matchAll(/@container hf-table \(inline-size >= 14em\) \{\s*\.hf-data-table-more/gu)]

    // Once before the script has run and once after it.
    expect(gates).toHaveLength(2)
  })

  it('gives the second line of a row header secondary text in both kinds of table', () => {
    expect(css).toMatch(/\.hf-data-table \.hf-data-table-secondary \{[^}]*display: block;/u)
  })

  it('fills the total row faintly in the tint of the lines, with a thin line above it', () => {
    const rule = /\.hf-data-table \.hf-data-table-total :is\(th, td\) \{[^}]*\}/u.exec(css)?.[0] ?? ''

    expect(rule).toContain('color-mix(')
    expect(rule).toContain('var(--hf-card-line, var(--hf-colour-border-default)) 50%')
    expect(rule).toContain('border-block-start: 1px solid var(--hf-card-line, var(--hf-colour-border-default))')
    expect(rule).toContain('font-weight: var(--hf-figure-font-weight)')
    // The text keeps the normal colour.
    expect(rule).not.toMatch(/(?<!-)color:/u)
  })

  it.each(['light', 'dark'] as const)('keeps the text of the total row at 4,5:1 on every card in %s', (theme) => {
    for (const [line, background] of [
      ['border-default', 'background-page'],
      ['border-surface', 'background-surface'],
      ['border-surface-strong', 'background-surface-strong'],
      ['border-surface-soft', 'background-surface-soft'],
      ['border-surface-warm', 'background-surface-warm'],
    ] as const) {
      const fill = mixOn(role(line)[theme], role(background)[theme], 0.5)

      expect(contrast(role('text-default')[theme], fill), background).toBeGreaterThanOrEqual(4.5)
    }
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
      /\.hf-data-table-more\[data-ready\]:not\(\[data-open\]\) \.hf-more-column \{\s*display: none;/u,
    )
  })

  it('hides the columns from the first paint where script is on, with the place of an unseen button (#2627)', () => {
    const start = flat.indexOf('@media screen and (scripting: enabled) {')

    expect(start).not.toBe(-1)

    const early = flat.slice(start)

    for (const [width, column] of [
      ['25rem', 'hf-more-column'],
      ['21rem', 'hf-more-narrow'],
      ['19.25rem', 'hf-more-narrower'],
      ['18rem', 'hf-more-narrowest'],
      ['16rem', 'hf-more-tiny'],
    ]) {
      expect(early).toMatch(
        new RegExp(
          `@container hf-data-table-more \\(inline-size < ${width}\\) \\{ \\.hf-data-table-more:not\\(\\[data-ready\\]\\):has\\(th\\.${column}\\) \\.hf-data-table-more-button \\{ display: inline-block; visibility: hidden; \\} \\.hf-data-table-more:not\\(\\[data-ready\\]\\) \\.${column} \\{ display: none; \\}`,
          'u',
        ),
      )
    }
  })

  it('gives a table with groups the place of its unseen buttons from the first paint where script is on (#2658)', () => {
    // The buttons of the server are not there without script: nothing shows them but the two
    // rules below, one for after the script and one for where script is on.
    expect(flat).toMatch(/\.hf-data-table-group-buttons, [^{]*\{ display: none; \}/u)
    expect(flat).toContain(
      '.hf-data-table-groups[data-ready] .hf-data-table-group-buttons, .hf-data-table-group-sorted { display: block; }',
    )

    const start = flat.indexOf('@media screen and (scripting: enabled) { @container hf-data-table-groups')

    expect(start).not.toBe(-1)

    const early = flat.slice(start, flat.indexOf('} } }', start) + 5)

    expect(early).toContain('(inline-size < 56rem)')
    expect(early).toContain(
      '.hf-data-table-groups:not([data-ready]) .hf-data-table-group-buttons { display: block; visibility: hidden; }',
    )

    for (const [part, display] of [
      ['.hf-group-hidden', 'none'],
      ['.hf-data-table-legend-all', 'none'],
      ['.hf-data-table-legend-group', 'inline'],
    ]) {
      expect(early).toContain(`.hf-data-table-groups:not([data-ready]) ${part} { display: ${display}; }`)
    }
  })

  it('shows every column of a table with groups while TableScroll measures it for paper (#2665)', () => {
    expect(flat).toContain('.hf-data-table-groups[data-ready]:not([data-all]) .hf-group-hidden { display: none; }')
  })

  it('measures a table with groups with the space beside its cells that paper gives it (#2665)', () => {
    const space = '.hf-table-scroll > .hf-data-table :is(th, td) { padding-inline: var(--hf-space-xs); }'

    expect(flat).toContain(`.hf-data-table-groups[data-all] ${space}`)
    expect(flat).toContain(`@media print {`)
    expect(flat.split('@media print {')[1]).toContain(`.hf-data-table-groups ${space}`)
  })

  it('gives a header that will be a button to sort the width of that button, before and after', () => {
    expect(flat).toContain('.hf-data-table-sortable thead th:not(:first-child) { min-inline-size: 1.5rem; }')
  })

  it('keeps a name beside its flag before the script has run, by outweighing the rule without script', () => {
    // The rule that puts it under the flag has `:is([data-open], :not([data-ready]))` and
    // `:not(.hf-card-share-copy *)`; a single `:not` with both would count as one class less,
    // and the lint would merge two plain `:not`s.
    expect(flat).toContain(
      '.hf-data-table-more:is(:not([data-ready])):not(.hf-card-share-copy *) :is(.hf-data-table, .hf-bar-table) tbody th :is(.hf-player-name-numbered, .hf-player-name-link, .hf-country-name) { flex-wrap: nowrap; }',
    )
  })

  it('shows the button only at a width where a column of the table is hidden', () => {
    const buttons = [
      ...css
        .replace(/\s+/gu, ' ')
        .matchAll(
          /@container hf-data-table-more \(inline-size < ([\d.]+rem)\) \{ \.hf-data-table-more\[data-ready\]:has\(th\.(hf-more-[a-z]+)\) \.hf-data-table-more-button \{ display: inline-block; \}/gu,
        ),
    ].map(([, width, column]) => [width, column])

    expect(buttons).toEqual([
      ['25rem', 'hf-more-column'],
      ['21rem', 'hf-more-narrow'],
      ['19.25rem', 'hf-more-narrower'],
      ['18rem', 'hf-more-narrowest'],
      ['16rem', 'hf-more-tiny'],
    ])
    // No other rule shows it: five of these, and five that keep its place before the script
    // has run (the test above).
    expect(css.match(/\.hf-data-table-more-button \{\s*display: inline-block;/gu)).toHaveLength(10)
  })

  it('puts small tables side by side only as far as they fit, by the width of their place and not the screen', () => {
    const start = css.indexOf('.hf-data-table-group {')

    expect(start).not.toBe(-1)
    expect(css.slice(start, css.indexOf('\n  }\n', start))).toMatch(
      /grid-template-columns: repeat\(auto-fit, minmax\(min\(\d+(?:\.\d+)?rem, 100%\), 1fr\)\)/u,
    )
    expect(css).not.toMatch(/@media \((?:min|max)-width/u)
  })

  it('stands at most three tables side by side, each a third, in a group that knows how long its rows are', () => {
    // `auto-fill` keeps the place of a table that isn't there.
    expect(css).toMatch(/\.hf-data-table-group-fit \{[^}]*grid-template-columns: repeat\(\s*auto-fill,/u)
    expect(css).toMatch(/calc\(\(100% - 2 \* var\(--hf-space-m\)\) \/ 3\)/u)
    expect(css).toMatch(/min\(max\(calc\(var\(--hf-data-table-group-row\) \* 1ch \+ 1\.75rem\), 6\.25rem\), 100%\)/u)
  })

  it('puts the third table of such a group directly under the second, beside the first', () => {
    expect(css).toMatch(/\.hf-data-table-group-fit \{[^}]*grid-template-rows: auto 1fr;/u)
    expect(css).toMatch(/& > :first-child \{\s*grid-row: span 2;/u)
  })

  it('never breaks a label or a count in such a group, such as the score 11–0', () => {
    expect(css).toMatch(/& :is\(th, td\) \{\s*white-space: nowrap;/u)
  })

  it('breaks a header of such a group only when it does not fit, as with more letter spacing', () => {
    expect(css).toMatch(
      /& thead th:first-child \{\s*hyphens: manual;\s*overflow-wrap: anywhere;\s*white-space: normal;/u,
    )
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

  it('hides the columns that go on a narrower block one step at a time', () => {
    const step = (width: string) => {
      const start = css.indexOf(`@container hf-data-table-more (inline-size < ${width})`)

      expect(start, width).not.toBe(-1)

      return css.slice(start, css.indexOf('\n  }\n', start))
    }
    const closed = '\\.hf-data-table-more\\[data-ready\\]:not\\(\\[data-open\\]\\)'

    // Under 21rem the minutes of a goalkeeper go, under 18rem the minutes of everyone else and
    // his yellow cards: a card of a phone is 15.9 to 20.3rem (#1851).
    expect(step('21rem')).toMatch(new RegExp(`${closed} \\.hf-more-narrow \\{\\s*display: none;`, 'u'))
    expect(step('19.25rem')).toMatch(new RegExp(`${closed} \\.hf-more-narrower \\{\\s*display: none;`, 'u'))
    expect(step('18rem')).toMatch(new RegExp(`${closed} \\.hf-more-narrowest \\{\\s*display: none;`, 'u'))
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

  it('folds a column of a table of numbers under the row header in a narrow block, at a lower width than text', () => {
    const start = css.indexOf('@container hf-table (inline-size < 27.5rem)')
    const narrow = css.slice(start, css.indexOf('@layer', start))

    expect(start).not.toBe(-1)
    expect(narrow).toMatch(/:not\(\.hf-data-table-text\) \.hf-data-table-fold-column \{\s*display: none;/u)
    expect(narrow).toMatch(/:not\(\.hf-data-table-text\) \.hf-data-table-folded \{\s*display: block;/u)
    // Where there is room the line is gone, so nothing is read twice.
    expect(ruleOf('.hf-data-table:not(.hf-data-table-text) .hf-data-table-folded {')).toMatch(/display: none;/u)
    // A range of years never breaks after its dash.
    expect(ruleOf('.hf-data-table:not(.hf-data-table-text) :is(')).toMatch(/white-space: nowrap;/u)
  })

  it('keeps a button that sorts inside the block of its table, so its text breaks where it has to (#2069)', () => {
    const rule = ruleOf('.hf-data-table .hf-data-table-sort {')

    // The width of the block, less the space before the button and the reach of its focus ring.
    // The width of the cell can't be used: it follows the button.
    expect(rule).toMatch(/max-inline-size: calc\(100cqi - var\(--hf-space-s\) - 0\.3125rem\)/u)
  })

  it('lets the text of a button that sorts give way to that width, while its arrow keeps its size', () => {
    expect(ruleOf('.hf-data-table-sort-text {')).toMatch(/min-inline-size: 0/u)
    // The arrow of the header is the `.hf-icon` rule with the size of the arrow.
    expect(flat).toMatch(/\.hf-icon \{ --hf-icon-size: 0\.75; flex: none;/u)
  })

  describe('on paper', () => {
    const print = () => css.slice(css.indexOf('@layer hf.print'))

    it('does not scroll the block of a table, so a table starts at its first column', () => {
      expect(print()).toMatch(/@media print \{\s*\.hf-table-scroll \{\s*overflow: visible;\s*\}/u)
    })

    it('has no column that stays', () => {
      expect(css).toMatch(/position: sticky;/u)
      expect(forPaper()).not.toMatch(/position: sticky/u)
    })

    it('gives the names of a ranking the same room as while it is measured', () => {
      const names = /\.hf-data-table-sticky-place tbody th \{\s*min-inline-size: 8em;\s*\}/u
      const before = css.slice(0, css.indexOf('@layer hf.print'))

      expect(print()).toMatch(new RegExp(`\\.hf-table-scroll\\[data-paper\\] > ${names.source}`, 'u'))
      expect(before).toMatch(new RegExp(`\\.hf-table-scroll\\[data-measuring='paper'\\] > ${names.source}`, 'u'))
    })

    it('has every column behind "Toon meer", and no button', () => {
      expect(forPaper()).not.toMatch(/\.hf-more-(column|narrow|narrowest) \{/u)
      // What is left of the button is the rule that hides it.
      expect(forPaper().match(/\.hf-data-table-more-button \{[^}]*\}/gu)).toEqual([
        expect.stringMatching(/display: none;/u),
      ])
    })

    it('makes a table as small as TableScroll says, and no other table', () => {
      expect(print()).toMatch(/\.hf-table-scroll > table \{\s*zoom: var\(--hf-table-paper-zoom, 1\);\s*\}/u)
    })

    it('shows the header of a column that sorts without its underline', () => {
      expect(print()).toMatch(/\.hf-data-table \.hf-data-table-sort \{\s*text-decoration: none;\s*\}/u)
    })
  })
})

describe('small finds of narrow tables (#2747)', () => {
  it('keeps the header of a fitted group from widening its column of labels', () => {
    expect(ruleOf('& thead th:first-child > .hf-data-table-heading')).toMatch(
      /display: block;\s*inline-size: 0;\s*white-space: nowrap;/u,
    )
  })

  it('shows the few letters of a row header in a narrow place, and keeps the word for a screen reader (#2976)', () => {
    expect(flat).toContain(
      '@container hf-table (inline-size < 17rem) { .hf-data-table .hf-data-table-row-short { display: inline; } .hf-data-table .hf-data-table-row-long { block-size: 1px; clip-path: inset(50%);',
    )
  })

  it('lets a column of text that never folds break after its dash in a narrow place', () => {
    expect(css).toMatch(
      /@container hf-data-table-more \(inline-size < 20rem\) \{\s*\.hf-data-table-more \.hf-data-table:not\(\.hf-data-table-text\) \.hf-data-table-text-column \{\s*white-space: normal;/u,
    )
  })
})

describe('a club name in the standings', () => {
  it('stays whole in a block under 14em, such as a phone with large text, so it scrolls (#2823)', () => {
    expect(flat).toContain(
      "@container hf-table (inline-size < 14em) { .hf-standings-table.hf-bar-table tbody th[scope='row'] { max-inline-size: none; overflow-wrap: normal; } }",
    )
  })

  it('lets a block with bleed in a fold reach a step further on each side (#2981)', () => {
    expect(flat).toMatch(
      /\.hf-disclosure:not\(\.hf-disclosure-plain\) > \.hf-disclosure-content > \.hf-data-table-bleed \{ margin-inline: calc\(-1 \* var\(--hf-space-s\)\);/u,
    )
  })

  it('hides a tiny column only in the narrowest block, before and after the script (#2981)', () => {
    const blocks = [...flat.matchAll(/@container hf-data-table-more \(inline-size < 16rem\)/gu)]

    expect(blocks).toHaveLength(2)
    expect(flat).toContain('.hf-data-table-more[data-ready]:not([data-open]) .hf-more-tiny { display: none; }')
    expect(flat).toContain('.hf-data-table-more:not([data-ready]) .hf-more-tiny { display: none; }')
  })

  it('gives each table of a roomy group 8.5rem before two stand side by side (#2981)', () => {
    expect(ruleOf('.hf-data-table-group-roomy {')).toContain('minmax(min(8.5rem, 100%), 1fr)')
  })

  it('lets the words of a cell with wraps break in a column of figures (#2981)', () => {
    expect(ruleOf('.hf-data-table td.hf-numeric.hf-cell-wraps {')).toContain('white-space: normal')
  })
})
