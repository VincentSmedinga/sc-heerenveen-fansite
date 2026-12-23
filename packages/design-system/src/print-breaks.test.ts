import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { rulesOf } from './css-rules'

// Where a sheet of paper may break (issue 2113). A test cannot print, so it holds that the
// rules which keep things whole are there, on paper and nowhere else.

const files = readdirSync(import.meta.dirname, { encoding: 'utf8', recursive: true }).filter((file) =>
  file.endsWith('.css'),
)

/** The rules for paper of a stylesheet, with the conditions inside `@media print`. */
const paperRulesOf = (file: string) =>
  rulesOf(readFileSync(join(import.meta.dirname, file), 'utf8'))
    .filter(({ conditions }) => conditions[0] === '@layer hf.print' && conditions[1] === '@media print')
    .map((rule) => ({ ...rule, conditions: rule.conditions.slice(2) }))

/** What a selector gets on paper, under exactly these conditions. */
const onPaper = (file: string, selector: string, conditions: string[] = []) =>
  paperRulesOf(file)
    .filter((rule) => rule.selector === selector && rule.conditions.join() === conditions.join())
    .map((rule) => rule.declaration)

describe('where a sheet breaks', () => {
  it('keeps a row of a table and a list point without a list of its own whole', () => {
    expect(onPaper('print.css', ':is(tr, li:not(:has(li)))')).toContain('break-inside: avoid')
  })

  it('keeps a heading, its line of introduction and the head row of a table with what follows', () => {
    const headings = ':is(h1, h2, h3, h4, h5, h6, summary, thead)'

    expect(onPaper('print.css', headings)).toContain('break-after: avoid')
    expect(onPaper('print.css', ':is(h1, h2, h3, h4, h5, h6) + p:not(:last-child)')).toContain('break-after: avoid')
  })

  it('keeps the head row of a table with its first row', () => {
    expect(onPaper('print.css', 'thead + tbody > tr:first-child')).toContain('break-before: avoid')
  })

  it('keeps the line under a heading of a card with a share button with what follows', () => {
    expect(onPaper('components/card/card-share.css', '.hf-card-share + p:not(:last-child)')).toContain(
      'break-after: avoid',
    )
  })

  it.each([
    ['components/match-pitch/match-pitch.css', '.hf-match-pitch-teams'],
    ['components/match-pitch/match-pitch.css', '.hf-match-pitch-header'],
    ['components/tag/tag.css', '.hf-tag:not(:last-child)'],
    ['components/mark-row/mark-row.css', '.hf-mark-row:not(:last-child)'],
  ])('keeps a row between a heading and its block with what follows: %s, %s', (file, selector) => {
    expect(onPaper(file, selector)).toContain('break-after: avoid')
  })

  it.each([
    ['components/bar-chart/bar-chart.css', '.hf-bar-chart'],
    ['components/description-list/description-list.css', '.hf-description-list > div'],
    ['components/description-list/description-list.css', '.hf-description-list:not(.hf-description-list-stacked)'],
    ['components/donut-chart/donut-chart.css', '.hf-donut-chart'],
    ['components/form-chart/form-chart.css', '.hf-form-chart'],
    ['components/form-chart/form-chart.css', '.hf-form-timeline'],
    ['components/key-figures/key-figures.css', '.hf-key-figures'],
    ['components/match/match.css', '.hf-match'],
    ['components/match-bars/match-bars.css', '.hf-match-bars'],
    ['components/match-pitch/match-pitch.css', '.hf-match-pitch-field'],
    ['components/match-pitch/pitch-sketch.css', '.hf-pitch-sketch'],
    ['components/match-pitch/season-pitch.css', '.hf-season-pitch'],
    ['components/match-score-bar/match-score-bar.css', '.hf-match-score-bar'],
    ['components/notice/notice.css', '.hf-notice'],
    ['components/split-bar/split-bar.css', '.hf-split-bar'],
    ['components/winner/winner.css', '.hf-winner'],
  ])('keeps a chart, a field or a small block whole: %s, %s', (file, selector) => {
    expect(onPaper(file, selector)).toContain('break-inside: avoid')
  })

  it('keeps the label and the legend of the bars per match with the bars', () => {
    const file = 'components/match-bars/match-bars.css'

    expect(onPaper(file, 'p:has(+ .hf-match-bars)')).toContain('break-after: avoid')
    expect(onPaper(file, '.hf-match-bars-legend')).toContain('break-before: avoid')
  })

  it('does not keep a whole card together', () => {
    const cards = files.flatMap((file) =>
      paperRulesOf(file).filter(
        ({ declaration, selector }) => declaration === 'break-inside: avoid' && /\.hf-card(?![-\w])/u.test(selector),
      ),
    )

    expect(cards).toEqual([])
  })

  it.each([
    ['components/bar/bar.css', '.hf-bar-place'],
    ['components/bar-list/bar-list.css', '.hf-bar-list'],
    ['components/description-list/description-list.css', '.hf-description-list-stacked'],
    ['components/list/list.css', '.hf-list-loose'],
    ['components/match-header/match-header.css', '.hf-match-header'],
    ['components/match-pitch/match-pitch.css', '.hf-match-pitch'],
    ['components/match-substitutes/match-substitutes.css', '.hf-match-substitutes-list'],
    ['components/match-timeline/match-timeline.css', '.hf-match-timeline-list'],
  ])('is no grid where a browser would cut or move it whole: %s, %s', (file, selector) => {
    expect(onPaper(file, selector)).toContain('display: block')
  })

  it('keeps the space between the parts of a table with bars, which a block has no gap for', () => {
    expect(onPaper('components/bar/bar.css', '.hf-bar-place > :not(:last-child)')).toContain(
      'margin-block-end: var(--hf-space-m)',
    )
  })

  it('keeps the space between the board and the facts of a match, which a block has no gap for', () => {
    expect(onPaper('components/match-header/match-header.css', '.hf-match-header > * + *')).toContain(
      'margin-block-start: var(--hf-space-m)',
    )
  })

  it('keeps the space between the points of a loose list, which a block has no gap for', () => {
    expect(onPaper('components/list/list.css', '.hf-list-loose > :not(:last-child)')).toContain(
      'margin-block-end: var(--hf-space-m)',
    )
  })

  it('prints an upright pitch with two teams narrow enough for one sheet, and a half as wide as it is', () => {
    const upright = ['@container hf-match-pitch not (min-width: 40rem)']
    const field = '.hf-match-pitch .hf-match-pitch-field:not(.hf-match-pitch-field-half)'

    expect(onPaper('components/match-pitch/match-pitch.css', field, upright)).toEqual(['max-inline-size: 20rem'])
  })

  it('keeps a line of the course of a match whole in Safari, with the halves beside each other where it is wide', () => {
    const file = 'components/match-timeline/match-timeline.css'
    const notFirefox = ['@supports not (-moz-appearance: none)']
    const wide = [...notFirefox, '@container hf-match-timeline (inline-size >= 40rem)']

    expect(onPaper(file, '.hf-match-timeline-blocks', notFirefox)).toContain('display: flow-root')
    expect(onPaper(file, '.hf-match-timeline-block', notFirefox)).toContain('display: block')
    expect(onPaper(file, '.hf-match-timeline-block:first-child', wide)).toContain('float: inline-start')
    expect(onPaper(file, '.hf-match-timeline-block:nth-child(2)', wide)).toContain('margin-inline-start: 50%')
    expect(onPaper(file, '.hf-match-timeline-extra-time', wide)).toContain('clear: both')
    // Only the first half floats, the second stands beside it: two floats cut a line in Safari.
    expect(onPaper(file, '.hf-match-timeline-block:nth-child(2)', wide)).not.toContain('float: inline-end')
  })

  it('keeps a line of the substitutes whole in Safari, with two teams side by side as a table', () => {
    const file = 'components/match-substitutes/match-substitutes.css'
    const notFirefox = ['@supports not (-moz-appearance: none)']
    const wide = [...notFirefox, '@container hf-match-substitutes (min-width: 22rem)']
    const two = '.hf-match-substitutes-columns:not(:has(> :only-child))'

    expect(onPaper(file, '.hf-match-substitutes-columns', notFirefox)).toContain('display: block')
    expect(onPaper(file, '.hf-match-substitutes', notFirefox)).toContain('display: block')
    expect(onPaper(file, two, wide)).toEqual(expect.arrayContaining(['display: table', 'table-layout: fixed']))
    expect(onPaper(file, `${two} > *`, wide)).toContain('display: table-cell')
  })

  it('gives the legend of the pitch room for the ring of its sample disc, which Safari cuts at the foot of a sheet', () => {
    expect(onPaper('components/match-pitch/match-pitch.css', '.hf-match-pitch-legend > li')).toContain(
      'padding-block: 4px',
    )
  })

  it('lets the course of a match break between two lines in Firefox', () => {
    const file = 'components/match-timeline/match-timeline.css'
    const firefox = ['@supports (-moz-appearance: none)']
    const wide = [...firefox, '@media (width >= 40rem)']

    expect(onPaper(file, '.hf-match-timeline', firefox)).toContain('container-type: normal')
    expect(onPaper(file, '.hf-match-timeline-blocks', firefox)).toContain('display: flow-root')
    expect(onPaper(file, '.hf-match-timeline-block', firefox)).toContain('display: block')
    expect(onPaper(file, '.hf-match-timeline-block', wide)).toContain('float: inline-start')
    expect(onPaper(file, '.hf-match-timeline-block:nth-child(2)', wide)).toContain('float: inline-end')
    expect(onPaper(file, '.hf-match-timeline-extra-time', wide)).toEqual(
      expect.arrayContaining(['clear: both', 'float: none']),
    )
  })
})
