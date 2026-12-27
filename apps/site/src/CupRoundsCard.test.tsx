import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { CupRoundsCard } from './CupRoundsCard'
import { withoutIcons } from './without-icons'

const render = (rounds: Parameters<typeof CupRoundsCard>[0]['rounds']) =>
  withoutIcons(renderToStaticMarkup(<CupRoundsCard rounds={rounds} />))

describe('CupRoundsCard', () => {
  const html = render([
    { round: 'Finale', seasons: 2 },
    { round: 'Achtste finale', seasons: 4 },
    { round: 'Eerder', seasons: 9 },
  ])

  it('is a card on the soft surface with a heading of level 2 and its anchor', () => {
    expect(html).toContain('aria-labelledby="hoe-ver-we-kwamen"')
    expect(html).toMatch(/<h2[^>]* id="hoe-ver-we-kwamen"[^>]*>.*Hoe ver we kwamen/s)
    expect(html).toContain('hf-card-soft')
  })

  it('has a table with a caption, the columns Ronde and Seizoenen and a row for each round', () => {
    expect(html).toContain('<caption')
    expect(html).toContain('In hoeveel seizoenen sc Heerenveen in de KNVB Beker tot welke ronde kwam')
    expect(
      [...html.matchAll(/<th[^>]*scope="col"[^>]*>(.*?)<\/th>/gs)].map(([, cell]) => cell?.replaceAll(/<[^>]*>/g, '')),
    ).toEqual(['Ronde', 'Seizoenen'])
    expect(
      [...html.matchAll(/<th scope="row"[^>]*>(.*?)<\/th>/gs)].map(([, cell]) => cell?.replaceAll(/<[^>]*>/g, '')),
    ).toEqual(['Finale', 'Achtste finale', 'Eerder'])
  })

  it('says what it counts under the table', () => {
    expect(html).toContain(
      'Alleen de beker. Elk seizoen telt bij de laatste ronde die we speelden, en Eerder is elke ronde voor de achtste finale.',
    )
  })

  it('is not there without a season to count', () => {
    expect(render([])).toBe('')
  })
})
