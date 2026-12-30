import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = join(import.meta.dirname, '..', '..')
const shared = 'components/row-lines/row-lines.css'

const cssFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? cssFiles(join(dir, entry.name))
      : entry.name.endsWith('.css')
        ? [relative(src, join(dir, entry.name))]
        : [],
  )

// A selector list, split at the commas that are not inside brackets.
const split = (list: string) => {
  const parts = ['']
  let depth = 0

  for (const character of list) {
    depth += character === '(' ? 1 : character === ')' ? -1 : 0

    if (character === ',' && depth === 0) {
      parts.push('')
    } else {
      parts[parts.length - 1] += character
    }
  }

  return parts.map((selector) => selector.trim())
}

// A nested selector in the place of its parent: at the `&`, or else under it.
const nested = (parent: string, part: string) =>
  part.includes('&') ? part.replaceAll('&', parent) : `${parent} ${part}`.trim()

type Declaration = { property: string; selector: string; value: string }

// Every declaration with its full selector: nested rules joined, at-rules left out.
const declarations = (file: string): Declaration[] => {
  const css = readFileSync(join(src, file), 'utf8').replace(/\/\*.*?\*\//gs, '')
  const found: Declaration[] = []
  const path: string[][] = []

  for (const [, text = '', delimiter] of css.matchAll(/([^{};]*)([{};])/g)) {
    if (delimiter === '{') {
      path.push(text.trim().startsWith('@') ? [] : split(text.trim().replace(/\s+/g, ' ')))
      continue
    }

    const [, property, value] = /^\s*([a-z-]+)\s*:\s*(.+?)\s*$/s.exec(text) ?? []

    if (property !== undefined && value !== undefined) {
      const selectors = path
        .filter((level) => level.length > 0)
        .reduce((outer, level) => outer.flatMap((parent) => level.map((part) => nested(parent, part))), [''])

      found.push(...selectors.map((selector) => ({ property, selector, value })))
    }

    if (delimiter === '}') {
      path.pop()
    }
  }

  return found
}

// The element a selector styles is a row of one of the lists with lines.
const row = new RegExp(
  [
    String.raw`\.hf-(match|news-item|discussion-item|short-line|short-fact|short-staff|match-event)`,
    String.raw`\.hf-(prediction-list-item|figure-list-item|on-this-day-match|round-results-match)`,
  ]
    .map((classes) => `${classes}(?![\\w-])[^ >+~]*$`)
    .concat([
      String.raw`\.hf-description-list-(sections|aligned) > div[^ >+~]*$`,
      String.raw`\.hf-description-list-holders > li[^ >+~]*$`,
      String.raw`\.hf-match-pitch-roster-list > li[^ >+~]*$`,
      String.raw`\.hf-list-lines > li[^ >+~]*$`,
    ])
    .join('|'),
)

const lineOrSpace =
  /^(border(-(top|block(-start)?))?(-(width|style|color))?|padding(-(top|bottom|block(-(start|end))?))?)$/

// Inside a prediction or a description a match is part of a row, and has no space of its own.
const inside = ['.hf-prediction-list-text .hf-match', '.hf-description-list dd > .hf-match']

const roomy = ['.hf-match', '.hf-news-item', '.hf-discussion-item']
const dense = [
  '.hf-short-line',
  '.hf-prediction-list-item',
  '.hf-figure-list-item',
  '.hf-description-list-aligned > div',
  '.hf-description-list-holders > li',
  '.hf-match-event',
  '.hf-on-this-day-match',
  '.hf-round-results-match',
  '.hf-match-pitch-roster-list > li',
  '.hf-list-lines > li',
]
// A list at the top of its card starts without a line (#2546).
const openTop = '.hf-list-open-top > li:first-child > .hf-news-item'
// A pair of a list in parts has a space of its own above and under it.
const section = '.hf-description-list-sections > div'
// The holders of a record have no line above the first.
const holders = '.hf-description-list-holders > li'
// Where a list starts: under its heading, its term or the button that opens it, or first in a
// card (#2799).
const starts = [
  ':is(h1, h2, h3, h4, h5, h6, .hf-card-share) + *',
  'dt + dd > :first-child',
  'summary + .hf-disclosure-content > :first-child',
  '.hf-card > :first-child',
  '.hf-form-table-matches > :first-child',
  ':is(h1, h2, h3, h4, h5, h6, .hf-card-share) + .hf-show-all > :first-child',
  ':is(h1, h2, h3, h4, h5, h6, .hf-card-share) + .hf-show-all > style:first-child + *',
]
const opening = (selector: string) => starts.some((start) => selector.startsWith(start))
// The first row of a list, from the list.
const columns = ':not(.hf-list-across, .hf-list-columns)'
const firstRows = [
  ':is(.hf-prediction-list, .hf-figure-list, .hf-match-timeline-list) > li:first-child',
  ':is(.hf-on-this-day-list, .hf-round-results-list, .hf-match-pitch-roster-list) > li:first-child',
  `.hf-list-lines${columns} > li:first-child`,
  `${columns} > li:first-child > :is(.hf-match, .hf-news-item)`,
  `${columns} > li:first-child > :is(.hf-discussion-item, .hf-short-line)`,
  ':is(.hf-description-list-sections, .hf-description-list-aligned) > div:first-child',
  '.hf-pick-list > .hf-pick-list-group:first-child',
  '.hf-prediction-outcomes > .hf-prediction-outcomes-block:first-child',
]

describe('the lines between the rows of a list', () => {
  const rules = declarations(shared)
  const of = (property: string) => rules.filter((rule) => rule.property === property)

  it('are the only rules for the line and the space of a row', () => {
    const others = cssFiles(src)
      .filter((file) => file !== shared)
      .flatMap((file) => declarations(file).map((rule) => ({ ...rule, file })))
      .filter(
        ({ property, selector }) => lineOrSpace.test(property) && row.test(selector) && !inside.includes(selector),
      )

    expect(others).toEqual([])
  })

  it('recognises the rows it guards, also in a nested rule', () => {
    for (const selector of [...roomy, ...dense, 'li:first-child > .hf-match', '.hf-match-event:last-child']) {
      expect(selector, selector).toMatch(row)
    }

    expect('.hf-match-event-minute').not.toMatch(row)
    expect('.hf-match + .hf-game-links').not.toMatch(row)
    expect(declarations('components/match-pitch/match-pitch.css').map(({ selector }) => selector)).toContain(
      '.hf-match-pitch-roster-list',
    )
  })

  it('give matches, news and discussions the medium space, a part of a list its own and every other row the small one', () => {
    const space = new Map(of('padding-block').map(({ selector, value }) => [selector, value]))

    expect(Object.fromEntries(space)).toEqual(
      Object.fromEntries([
        ...roomy.map((selector) => [selector, 'var(--hf-space-m)']),
        ...dense.map((selector) => [selector, 'var(--hf-space-s)']),
        [section, 'calc(var(--hf-space-s) + var(--hf-space-xs)) var(--hf-space-m)'],
      ]),
    )
  })

  it('draw a line above every row in the colour of the lines of a card', () => {
    const lines = of('border-block-start')

    expect(new Set(lines.map(({ value }) => value))).toEqual(
      new Set(['1px solid var(--hf-card-line, var(--hf-colour-border-default))']),
    )
    expect(lines.map(({ selector }) => selector)).toEqual([
      'li > :is(.hf-match, .hf-news-item, .hf-discussion-item, .hf-short-line)',
      ...dense.slice(1, 3),
      section,
      ...dense.slice(3),
    ])
    // Besides the lists that start: one first row has no line, under a top scorer.
    expect(rules.filter((rule) => rule.selector.includes('first-child') && !opening(rule.selector))).toEqual([
      { property: 'border-block-start-width', selector: '.hf-top-scorers-matches li:first-child', value: '0' },
      { property: 'border-block-start-width', selector: openTop, value: '0' },
      { property: 'padding-block-start', selector: openTop, value: '0' },
      { property: 'border-block-start-width', selector: `${holders}:first-child`, value: '0' },
      { property: 'padding-block-start', selector: `${holders}:first-child`, value: '0' },
      // The list under the button that opens it keeps a step from that button.
      {
        property: 'padding-block-start',
        selector: 'summary + .hf-disclosure-content > :is(ul, ol):first-child',
        value: 'var(--hf-space-s)',
      },
    ])
  })

  it('draw no line above the first row of a list under its heading, term or button, or first in a card', () => {
    const selectorsOf = (property: string) =>
      of(property)
        .filter(({ selector, value }) => opening(selector) && value === '0')
        .map(({ selector }) => selector)
    const firstOfEach = starts.flatMap((start) => firstRows.map((first) => `${start}${first}`))
    const series = starts.map((start) => `${start}.hf-streak-table tbody:first-of-type`)

    expect(selectorsOf('border-block-start-width').toSorted()).toEqual([...firstOfEach, ...series].toSorted())
    // The space above goes with the line. A table of series has none of its own.
    expect(selectorsOf('padding-block-start').toSorted()).toEqual(firstOfEach.toSorted())
  })

  it('leave no space under the last row', () => {
    expect(of('padding-block-end').map(({ selector, value }) => [selector, value])).toEqual(
      [
        'li:last-child > :is(.hf-match, .hf-news-item, .hf-discussion-item, .hf-short-line)',
        ...dense.slice(1, 3).map((selector) => `${selector}:last-child`),
        `${section}:last-child`,
        ...dense.slice(3).map((selector) => `${selector}:last-child`),
      ].map((selector) => [selector, '0']),
    )
  })
})
