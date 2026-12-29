import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'match-timeline.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

/** The declarations of the first rule with this selector. */
function declarationsOf(selector: string) {
  const start = css.indexOf(`${selector} {`)

  return start === -1 ? '' : css.slice(start, css.indexOf('}', start))
}

describe('match-timeline.css', () => {
  it('writes the score of a goal bold, in tabular figures', () => {
    expect(declarationsOf('.hf-match-event-score')).toMatch(/font-variant-numeric: tabular-nums/u)
    expect(declarationsOf('.hf-match-event-score')).toMatch(/font-weight: var\(--hf-figure-font-weight\)/u)
  })

  it('gives the score the colour of the outcome for sc Heerenveen: win, draw and loss', () => {
    expect(declarationsOf('.hf-match-event-score-win')).toMatch(/color: var\(--hf-colour-outcome-win\)/u)
    expect(declarationsOf('.hf-match-event-score-draw')).toMatch(/color: var\(--hf-colour-outcome-draw\)/u)
    expect(declarationsOf('.hf-match-event-score-loss')).toMatch(/color: var\(--hf-colour-outcome-loss\)/u)
  })

  it('writes the minute of sc Heerenveen bold in the colour of a heading', () => {
    expect(declarationsOf('.hf-match-event-minute-ours')).toMatch(/font-weight: var\(--hf-figure-font-weight\)/u)
    expect(declarationsOf('.hf-match-event-minute-ours')).toMatch(/color: var\(--hf-colour-text-heading\)/u)
  })

  it('writes the minute of the opponent regular in grey', () => {
    expect(declarationsOf('.hf-match-event-minute')).toMatch(/font-weight: var\(--hf-body-font-weight\)/u)
    expect(declarationsOf('.hf-match-event-minute')).toMatch(/color: var\(--hf-colour-text-secondary\)/u)
  })

  it('writes the minute as a plain number, right-aligned, without a border or a background', () => {
    const minute = `${declarationsOf('.hf-match-event-minute')}${declarationsOf('.hf-match-event-minute-ours')}`

    expect(minute).not.toMatch(/border|background|padding/u)
    expect(declarationsOf('.hf-match-event-minute')).toMatch(/text-align: end/u)
    expect(declarationsOf('.hf-match-event-minute')).toMatch(/font-variant-numeric: tabular-nums/u)
    expect(declarationsOf('.hf-match-event-minute')).toMatch(/white-space: nowrap/u)
  })

  it('has no rule for forced colours: the weight of the minute stays without its colour', () => {
    expect(css).not.toMatch(/forced-colors/u)
  })

  it('makes no colour of its own for the score', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/iu)
  })

  it('flows the blocks through two columns from 40 rem, and not below it', () => {
    expect(css).toMatch(
      /@container hf-match-timeline \(inline-size >= 40rem\) \{\s*\.hf-match-timeline-halves \{[^}]*columns: 2;/u,
    )
    expect(declarationsOf('.hf-match-timeline-halves')).not.toMatch(/display: grid/u)
  })

  it('cuts off the line above a row that starts the second column (#2863)', () => {
    expect(declarationsOf('.hf-match-timeline-halves:not(:has(.hf-match-event-highlighted))')).toMatch(
      /clip-path: inset\(1px /u,
    )
  })

  it('cuts nothing off where a changed line may be at the top of a column', () => {
    expect(css).not.toMatch(/\.hf-match-timeline-halves \{[^}]*clip-path/u)
  })

  it('keeps the space under the first half outside the frame of a changed line', () => {
    const rule = declarationsOf('.hf-match-timeline-halves > :first-child .hf-match-event-highlighted:last-child')

    expect(rule).toMatch(/padding-block-end: 0;/u)
    expect(rule).toMatch(/margin-block-end: var\(--hf-space-l\);/u)
  })

  it('splits no event over two columns', () => {
    expect(declarationsOf('.hf-match-event')).toMatch(/break-inside: avoid/u)
  })

  it('keeps a heading with what follows, also where break-after is ignored', () => {
    const heading = declarationsOf('.hf-match-timeline-block:has(li:nth-child(3)) > :first-child')

    expect(heading).toMatch(/break-inside: avoid/u)
    expect(heading).toMatch(/padding-block-end: 4.5em/u)
    expect(heading).toMatch(/margin-block-end: -4.5em/u)
  })

  it('keeps a short block whole', () => {
    expect(declarationsOf('.hf-match-timeline-block:not(:has(li:nth-child(3)))')).toMatch(/break-inside: avoid/u)
  })
})
