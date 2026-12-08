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
})
