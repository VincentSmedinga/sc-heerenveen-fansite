import { readdirSync, readFileSync } from 'node:fs'
import { join, sep } from 'node:path'
import { describe, expect, it } from 'vitest'

const components = join(import.meta.dirname, '..')

// jsdom doesn't apply rules in a cascade layer or break lines, so the test reads the text of
// the files, without the comments.
const read = (file: string) => readFileSync(join(components, file), 'utf8').replace(/\/\*.*?\*\//gs, '')

const css = read('body/body.css')

// The declarations of the first rule with this selector in a text, or '' when there is none.
const block = (text: string, selector: string) => {
  const start = text.indexOf(`${selector} {`)
  if (start === -1) return ''
  const open = text.indexOf('{', start)
  let depth = 0
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === '{') depth += 1
    if (text[i] === '}') depth -= 1
    if (depth === 0) return text.slice(open + 1, i)
  }
  return ''
}

describe('body.css', () => {
  const narrow = /@media \(width < 20em\) \{\s*body \{([^}]*\{[^}]*\})[^}]*\}\s*\}/.exec(css)?.[1] ?? ''

  it('breaks a word that is longer than its line, so running text and lists do not make the page wider (#1791)', () => {
    expect(block(css, '\n  body')).toContain('overflow-wrap: break-word;')
  })

  it('leaves the narrowest width of a box alone, so a column of a table keeps its longest word whole', () => {
    expect(css).not.toContain('anywhere')
  })

  it('gives all text a hyphen only in a window narrower than 20em, and only in a word of 6 letters or more (#1960)', () => {
    expect(narrow).toContain('hyphens: auto;')
    expect(narrow).toMatch(/@supports \(hyphenate-limit-chars: 6 3 3\) \{\s*hyphenate-limit-chars: 6 3 3;/)
    // Nowhere else, so text of ordinary size keeps its line breaks.
    expect(css.match(/hyphens: auto/g)).toHaveLength(1)
    expect(block(css, '\n  body')).not.toContain('hyphens')
  })

  it('breaks a date or a time only between its words, without a hyphen', () => {
    const time = block(css, 'time')

    expect(time).toContain('hyphens: manual;')
    expect(time).toContain('overflow-wrap: normal;')
  })

  it('never gives an address a hyphen: a link to a mail, or a link whose text is an address', () => {
    expect(block(read('link/link.css'), ":is(a[href^='mailto:' i], .hf-link-address)")).toContain('hyphens: manual;')
  })
})

describe('the one place for hyphens', () => {
  it('is body.css: headings take it from there', () => {
    expect(read('heading/heading.css')).not.toContain('hyphens')
  })

  it('has hyphens at every width only where a decision says so: a narrow card, a table, a list in parts, a form, a legend and the pitch', () => {
    // Each file with `hyphens: auto` of its own, and how many times.
    const own = Object.fromEntries(
      readdirSync(components, { recursive: true })
        .map(String)
        .filter((file) => file.endsWith('.css'))
        .map((file) => [file.split(sep).join('/'), read(file).match(/hyphens: auto/g)?.length ?? 0])
        .filter(([, count]) => count),
    )

    expect(own).toEqual({
      'body/body.css': 1,
      // The title of a card narrower than 12em: large text that no media query sees (#2799).
      'card/card.css': 1,
      // One of them is the closed table of "Toon meer" before the script has run.
      'data-table/data-table.css': 4,
      // The name of a part of a list in parts, which is in small capitals (#2760).
      'description-list/description-list.css': 1,
      // The name of a club in a card that is narrow for its text (#2978).
      'form-table/form-table.css': 1,
      // The names above the columns, once for each width of a row on one line.
      'input-table/input-table.css': 2,
      'match-pitch/pitch-player.css': 1,
      // The clubs and scorers of a match, only with large text on a narrow screen (#2823).
      'match/match.css': 1,
      // An item of a legend, for a word that is longer than the line (#2863).
      'table-columns.css': 1,
    })
  })
})

// A name of a player or a club never gets a hyphen: it breaks at a space, and only when a word
// is longer than the line inside the word, without one (#1960). The one exception is a match
// with large text on a phone (#2823, match-css.test.ts).
const names = [
  ['player-name/player-name.css', '.hf-player-name'],
  ['match/match.css', '.hf-match-clubs'],
  ['match/match.css', '.hf-match-goals'],
  ['match-header/match-header.css', '.hf-match-header-name'],
  ['match-header/match-header.css', '.hf-match-header-scorers'],
  ['match-neighbours/match-neighbours.css', '.hf-match-neighbours-item'],
  ['match-penalty-series/match-penalty-series.css', '.hf-match-penalty-name'],
  ['match-pitch/match-pitch.css', '.hf-match-pitch-team-club'],
  ['round-results/round-results.css', '.hf-round-results-row'],
  ['score-grid/score-grid.css', '.hf-score-grid-club'],
  ['standout-results-table/standout-results-table.css', '.hf-standout-results-table th.hf-standout-results-club'],
  ['winner/winner.css', '.hf-winner-name'],
  ['data-table/data-table.css', '.hf-data-table :is(tbody th, thead th:first-child) :is(a, .hf-country-name)'],
] as const

describe.each(names)('the name in %s', (file, selector) => {
  it(`never gets a hyphen: ${selector}`, () => {
    expect(block(read(file), selector)).toContain('hyphens: manual;')
  })
})
