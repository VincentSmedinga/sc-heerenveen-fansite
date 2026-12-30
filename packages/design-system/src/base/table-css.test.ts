import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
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

describe('the room between the columns of a table', () => {
  const root = join(import.meta.dirname, '..')
  const files = readdirSync(root, { recursive: true }).map(String)

  /**
   * The folders of the components that draw a table: their stylesheets can make a cell tighter
   * with a selector that names no `th` or `td`, such as the class of a cell. The pitch draws
   * players and not columns, so only its rules that do name a cell count.
   */
  const tableFolders = new Set(
    files
      .filter((file) => file.endsWith('.tsx') && !/\.(?:test|stories)\./u.test(file))
      .filter((file) => /<(?:table|th|td)\b/u.test(readFileSync(join(root, file), 'utf8')))
      .map((file) => dirname(file))
      .filter((folder) => folder.startsWith('components/') && folder !== 'components/match-pitch'),
  )

  /** A step of the scale from `s` up, once or twice, or with more room behind it. */
  const wideEnough = /^(?:var\(--hf-space-(?:s|m|l|xl)\) ?){1,2}$|^calc\(var\(--hf-space-(?:s|m|l|xl)\) \+/u

  /**
   * Each declaration of a stylesheet with the rules it stands in. A walk over the braces, so
   * the declarations of a rule with another rule inside it count too.
   */
  const declarationsOf = (css: string) => {
    const rules: string[] = []
    const declarations: { declaration: string; rules: string[] }[] = []
    let text = ''

    for (const character of css) {
      if (character === '{') {
        rules.push(text.trim().replaceAll(/\s+/gu, ' '))
      } else if (character === ';' || character === '}') {
        declarations.push({ declaration: text.trim().replaceAll(/\s+/gu, ' '), rules: [...rules] })
      } else {
        text += character
        continue
      }

      if (character === '}') {
        rules.pop()
      }

      text = ''
    }

    return declarations
  }

  /** The declarations that give the sides of a cell, or of a part of a table, less room. */
  const tighter = files
    .filter((file) => file.endsWith('.css'))
    .flatMap((file) =>
      declarationsOf(read(file)).flatMap(({ declaration, rules }) => {
        const [, value] = /^padding(?:-inline(?:-start|-end)?|-left|-right)?: (.+)$/u.exec(declaration) ?? []
        const inTable = tableFolders.has(dirname(file)) || /\b(?:th|td)\b|\.hf-numeric/u.test(rules.join(' '))

        return value === undefined || wideEnough.test(value) || !inTable
          ? []
          : [`${file.replace('components/', '')}: ${rules.at(-1) ?? ''} { ${declaration}; }`]
      }),
    )

  /**
   * Every place that may give less room than `--hf-space-s`, with why. A new one fails this
   * test: a table that does not fit changes its form (#2976), it does not get tighter.
   */
  const allowed = [
    // A button or a list in or beside a table: no cell, and the cell around it keeps its room.
    'data-table/data-table.css: .hf-top-scorers-table .hf-data-table-sort, .hf-data-table .hf-data-table-sort { padding: 0; }',
    'data-table/data-table.css: .hf-data-table-stack-list { padding: 0; }',
    'form-table/form-table.css: .hf-form-table-toggle-button { padding: 0; }',
    'input-table/input-table.css: .hf-input-table-item { padding: 0; }',
    'top-scorers-table/top-scorers-table.css: .hf-top-scorers-toggle-button { padding: 0; }',
    // The admin: a column of signs has no room at its sides, so eight fit a phone, and the sign
    // itself is no cell.
    'data-table/data-table.css: .hf-data-table-text .hf-data-table-mark-column { padding-inline: 0; }',
    'data-table/data-table.css: .hf-data-table-mark { padding-inline: 0; }',
    // Uitslagen geteld: only the outside of its tables, where the gap of the group is.
    'data-table/data-table.css: & tr > :first-child { padding-inline-start: 0; }',
    'data-table/data-table.css: & tr > :last-child { padding-inline-end: 0; }',
    // Paper, and the measuring of a table for paper.
    'data-table/data-table.css: .hf-data-table-groups[data-all] .hf-table-scroll > .hf-data-table :is(th, td) { padding-inline: var(--hf-space-xs); }',
    'data-table/data-table.css: .hf-data-table-groups .hf-table-scroll > .hf-data-table :is(th, td) { padding-inline: var(--hf-space-xs); }',
    // The list in place of a table with `stack`, which has no columns.
    'data-table/data-table.css: > .hf-data-table-total { padding-inline: var(--hf-space-xs); }',
    // The column with only an arrow, the cell with a block that is opened and a hidden column.
    'form-table/form-table.css: .hf-form-table :is(th, td).hf-form-table-toggle { padding-inline: 0; }',
    'form-table/form-table.css: .hf-form-table tr.hf-form-table-panel > td { padding-inline: 0; }',
    'form-table/form-table.css: .hf-form-table :is(th, td).hf-form-table-marks { padding-inline: 0; }',
    // A table of fields that is laid out as a list of fields where it is narrow.
    'input-table/input-table.css: .hf-input-table :is(table, tbody, tr, th, td) { padding: 0; }',
    'input-table/input-table.css: .hf-input-table tr { padding: var(--hf-space-m) 0; }',
    'input-table/input-table.css: .hf-input-table-one-line tr { padding: var(--hf-space-s) 0; }',
    'input-table/input-table.css: .hf-input-table-one-line-short tr { padding: var(--hf-space-xs) 0; }',
    'input-table/input-table.css: .hf-input-table-one-line-short .hf-input-table-shared-line { padding-inline-start: calc(var(--hf-input-table-number) + var(--hf-space-s)); }',
    'input-table/input-table.css: .hf-input-table-one-line-long tr { padding: var(--hf-space-xs) 0; }',
    'input-table/input-table.css: .hf-input-table-one-line-long .hf-input-table-shared-line { padding-inline-start: calc(var(--hf-input-table-number) + var(--hf-space-s)); }',
    // The card Basisspelers per positie, until it gets a new design (#2976).
    'match-pitch/season-pitch.css: :is(th, td) { padding-inline: var(--hf-space-xs); }',
    // The inside of the block of a score, which is no cell.
    'standout-results-table/standout-results-table.css: .hf-standout-results-score { padding-inline: 0.375em; }',
    // A very narrow table of streaks: the number stands over its series, at the outside.
    'streak-table/streak-table.css: .hf-streak-table-figure { padding-inline: 0; }',
    'streak-table/streak-table.css: .hf-streak-table-header { padding-inline: 0; }',
    // The column with only an arrow, and the cell and the block of a row that is opened.
    'top-scorers-table/top-scorers-table.css: .hf-top-scorers-expandable .hf-top-scorers-toggle { padding-inline: 0; }',
    'top-scorers-table/top-scorers-table.css: .hf-top-scorers-matches { padding-inline: min(var(--hf-space-s), 4cqi); }',
    'top-scorers-table/top-scorers-table.css: .hf-top-scorers-table > tbody > tr.hf-top-scorers-panel > td { padding-inline: 0; }',
  ]

  it('is --hf-space-s beside every cell, as base/table.css sets it, on every width', () => {
    expect(read('base/table.css')).toMatch(/th,\s*td \{[^}]*padding-inline: var\(--hf-space-s\);/u)
  })

  it('is made smaller by no rule, but the listed ones', () => {
    expect(tighter.toSorted()).toEqual(allowed.toSorted())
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
