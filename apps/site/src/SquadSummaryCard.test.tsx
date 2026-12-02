import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SquadSummaryCard } from './SquadSummaryCard'

const none = { ages: 0, countries: 0 }
const render = (...args: Parameters<typeof SquadSummaryCard>) => renderToStaticMarkup(SquadSummaryCard(...args))
const plain = (html: string) => html.replaceAll(/<[^>]*>/g, ' ').replaceAll(/\s+/g, ' ')

describe('the card "In het kort"', () => {
  it('is a soft card with an h2 and a description list of the five lines in order, the average with a comma', () => {
    const html = render({
      summary: { ages: { average: 24.34, oldest: 34, youngest: 17 }, countries: 11, players: 28, unknown: none },
    })

    expect(html).toContain('<section class="hf-card hf-card-soft" aria-labelledby="in-het-kort">')
    expect(html).toContain('<h2 class="hf-heading-2" id="in-het-kort">In het kort</h2>')
    expect(html).toContain('<dl class="hf-description-list hf-description-list-stacked hf-description-list-aligned">')
    expect(plain(html)).toContain(
      'Spelers 28 Gemiddelde leeftijd nu 24,3 jaar Jongste 17 jaar Oudste 34 jaar Landen 11',
    )
    expect(html).not.toContain('kennen we')
  })

  it('shows one decimal also for a whole average', () => {
    const summary = { ages: { average: 24, oldest: 30, youngest: 20 }, players: 3, unknown: none }

    expect(plain(render({ summary }))).toContain('24,0 jaar')
  })

  it('says under the lines of how many players we miss the age and the country', () => {
    const html = render({
      summary: {
        ages: { average: 24, oldest: 30, youngest: 20 },
        countries: 5,
        players: 28,
        unknown: { ages: 5, countries: 1 },
      },
    })
    const sentences =
      'Van 5 van de 28 spelers kennen we de leeftijd niet. Van 1 van de 28 spelers kennen we het land niet.'

    expect(plain(html)).toContain(sentences)
    expect(html.indexOf('</dl>')).toBeLessThan(html.indexOf(sentences))
  })

  it('has no lines with an age and no line Landen when the summary has none', () => {
    const text = plain(render({ summary: { players: 28, unknown: none } }))

    expect(text).toContain('Spelers 28')
    expect(text).not.toMatch(/leeftijd|Jongste|Oudste|Landen/)
  })
})
