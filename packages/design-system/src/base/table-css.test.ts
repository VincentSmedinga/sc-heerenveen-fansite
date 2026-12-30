import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// jsdom doesn't apply rules in a cascade layer, so the test reads the text of the files,
// without the comments, which mention the rules in words.
const read = (file: string) =>
  readFileSync(join(import.meta.dirname, '..', file), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('the columns of figures', () => {
  const table = read('base/table.css')

  it('are as wide as their figures: room for two digits, the smallest width, one line', () => {
    expect(table).toMatch(
      /:is\(th, td\)\.hf-numeric \{[^}]*box-sizing: content-box;[^}]*inline-size: 1%;[^}]*min-inline-size: 2ch;[^}]*white-space: nowrap;/u,
    )
  })

  it('still end their figures at the end of the cell', () => {
    expect(table).toMatch(/:is\(th, td\)\.hf-numeric \{[^}]*text-align: end;/u)
  })
})

describe('the tables', () => {
  it('sit in a container of their own width, by a name, and no rule of a table asks for the window', () => {
    expect(read('base/table.css')).toMatch(/\.hf-table-container \{\s*container: hf-table \/ inline-size;\s*\}/u)
    expect(read('components/bar/bar.css')).toMatch(/container-name: hf-bar-place hf-table;/u)
    expect(read('components/data-table/data-table.css')).toMatch(
      /container: hf-data-table-fold hf-table \/ inline-size;/u,
    )
    expect(read('base/table.css')).not.toMatch(/@media[^{]*width/u)
    expect(read('components/data-table/data-table.css')).not.toMatch(/@media[^{]*width/u)
    expect(read('components/player-figures-table/player-figures.css')).not.toMatch(/@media[^{]*width/u)
  })
})

describe('the room between the columns of figures', () => {
  const styles = readdirSync(join(import.meta.dirname, '..'), { recursive: true })
    .map(String)
    .filter((file) => file.endsWith('.css'))

  /** The rules of a file that set the space at the sides of a cell of a table. */
  const rulesOf = (file: string) =>
    [...read(file).matchAll(/([^{}]+)\{([^{}]*)\}/gu)]
      .map(([, selector = '', body = '']) => ({ body, selector: selector.trim() }))
      .filter(({ selector }) => /\b(?:th|td)\b|\.hf-numeric/u.test(selector))
      .flatMap(({ body, selector }) =>
        [...body.matchAll(/(?<![-\w])padding(?:-inline(?:-start|-end)?|-left|-right)?: ([^;]+);/gu)].map(
          ([declaration, value = '']) => ({
            rule: `${file}: ${selector.replaceAll(/\s+/gu, ' ')} { ${declaration} }`,
            value,
          }),
        ),
      )

  /** A step of the scale from `s` up, once or twice, or with the room of a bar behind it. */
  const wideEnough = /^(?:var\(--hf-space-(?:s|m|l|xl)\) ?){1,2}$|^calc\(var\(--hf-space-(?:s|m|l|xl)\) \+/u

  it('is --hf-space-s beside every cell, as base/table.css sets it, on every width', () => {
    expect(read('base/table.css')).toMatch(/th,\s*td \{[^}]*padding-inline: var\(--hf-space-s\);/u)
  })

  it('is made smaller by no rule, but in a DataTable.Group, a column of signs and a few narrow tables', () => {
    const tighter = styles
      .flatMap(rulesOf)
      .filter(({ value }) => !wideEnough.test(value))
      .map(({ rule }) => rule)
      .filter((rule) => !/hf-data-table-group|& :is\(th, td\)|hf-data-table-mark/u.test(rule))
      // A table of text on a narrow phone, and there only the columns that hold no figures.
      .filter((rule) => !/\.hf-data-table-text :is\(th, td\):not\(\.hf-numeric\)/u.test(rule))
      // In a narrow card a table with bars, a table with a column of years and a table whose
      // row headers hold whole words make room for names and days (#2747).
      .filter((rule) => !/\.hf-data-table-more \.hf-bar-table :is\(th, td\)/u.test(rule))
      .filter((rule) => !/\.hf-data-table:has\(tbody \.hf-data-table-word\) :is\(th, td\)/u.test(rule))
      // The table of a shoot-out holds names; its columns of figures have the room of one. A
      // table of fields is laid out as a list of fields where it is narrow.
      .filter((rule) => !/^components\/(?:match-penalty-series|input-table)\//u.test(rule))
      // The cell of a row that opens holds a block of matches that has its own space, and is no
      // column of figures.
      .filter((rule) => !/^components\/top-scorers-table\/.*tr\.hf-top-scorers-panel > td \{/u.test(rule))
      // The figures of the players keep their names whole, so on a narrow block they make room
      // for the longest surname. In a very narrow table of streaks the cell under a row header
      // makes room for a season and the link to the matches (#2794).
      .filter(
        (rule) => !/^components\/player-figures-table\/.*\.hf-player-figures \.hf-bar-table :is\(th, td\)/u.test(rule),
      )
      .filter((rule) => !/^components\/streak-table\/.*\.hf-streak-table-more > td \{/u.test(rule))
      // The table of places of a season pitch, only on a phone, so a long surname fits (#2863).
      .filter((rule) => !/^components\/match-pitch\/season-pitch\.css: :is\(th, td\)/u.test(rule))
      // In the table of the form, the column of the arrow has no space of its own, the cell
      // of a row that opens holds a block of matches with its own space, and a column of marks
      // that is hidden has no width.
      .filter((rule) => !/^components\/form-table\/.*(?:toggle|panel > td|hf-form-table-marks)/u.test(rule))

    expect(tighter).toEqual([])
  })

  it('is --hf-space-s beside the number of a round and the standing of a shoot-out too', () => {
    expect(read('components/match-penalty-series/match-penalty-series.css')).toMatch(
      /th:first-child,\s*td\.hf-match-penalty-standing,\s*thead th:last-child \{\s*padding-inline: var\(--hf-space-s\);/u,
    )
  })
})

describe('the icons in the headers of the tables and in the events', () => {
  it('have no largest width, so the base styles do not shrink them in a column as narrow as its figures', () => {
    expect(read('components/match-icon/match-icon.css')).toMatch(/max-inline-size: none;/u)
  })
})

describe('the table of the figures of the players', () => {
  it('lets its columns be as wide as their figures, as eight columns with two digits do not fit 320 pixels', () => {
    expect(read('components/player-figures-table/player-figures.css')).toMatch(/min-inline-size: 0;/u)
  })
})
