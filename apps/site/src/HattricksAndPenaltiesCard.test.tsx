import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { AllTimeHattricksAndPenaltiesCard } from './PlayerGoalsCards'

// The part Hattricks of the card Hattricks en strafschoppen of all seasons has a link to the
// page that has them all (#2059, #2485). The card is made up.

const goals = {
  allGoals: 9,
  goals: 9,
  known: 3,
  ownGoalsAgainst: 0,
  ownGoalsFor: 0,
  penalties: 0,
  played: 4,
  scorers: 2,
}

const cardOf = (total: number, competition: 'all' | 'cup' = 'all', scorers = 0) =>
  renderToStaticMarkup(
    <AllTimeHattricksAndPenaltiesCard
      competition={competition}
      competitions={[]}
      goals={goals}
      hattricks={{ top: { left: [], shown: [] }, total }}
      matches={[]}
      penaltyScorers={{ left: [], shown: [] }}
      penaltyScorersTotal={scorers}
    />,
  )

const linkOf = (html: string) => {
  const [, href, words] = /<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/s.exec(html.split('</h3>')[1] ?? '') ?? []

  return [href, words?.replaceAll(/<[^>]*>/g, '')]
}

describe('AllTimeHattricksAndPenaltiesCard', () => {
  it('names the link after the one hattrick, or after all of them', () => {
    expect(linkOf(cardOf(1))).toEqual(['/spelers/doelpunten/hattricks', 'De hattrick'])
    expect(linkOf(cardOf(33))).toEqual(['/spelers/doelpunten/hattricks', 'Alle 33 hattricks'])
  })

  it('keeps the chosen competition on the link', () => {
    expect(linkOf(cardOf(2, 'cup'))[0]).toBe('/spelers/doelpunten/hattricks?competitie=beker')
  })

  it('ends with a link to every penalty scorer, only with more than five (#2646)', () => {
    const html = cardOf(0, 'cup', 30)

    expect(html).toContain('href="/spelers/doelpunten/strafschoppen?competitie=beker"')
    expect(html.replaceAll(/<[^>]*>/g, '')).toContain('Alle 30 spelers met een benutte strafschop')
    expect(html.indexOf('kennen we de doelpunten niet')).toBeLessThan(html.indexOf('/strafschoppen?'))
    expect(cardOf(0, 'all', 5)).not.toContain('/spelers/doelpunten/strafschoppen')
  })

  it('has no closed block with every hattrick', () => {
    expect(cardOf(33)).not.toContain('<details')
  })

  it('leaves out the part without a hattrick, and says the coverage once, at the foot', () => {
    expect(cardOf(0)).not.toContain('Hattricks</h3>')
    expect(cardOf(0)).toContain('Strafschoppen</h3>')
    expect(cardOf(2).match(/kennen we de doelpunten niet/g)).toHaveLength(1)
  })
})

describe('a group too large for the top five on the card (#2611)', () => {
  const places = (count: number, times: number) =>
    Array.from({ length: count }, (_, index) => ({
      id: `player:${index}`,
      position: 1,
      scorer: { givenName: 'Jan', player: `Jan Proef${index}`, surname: `Proef${index}` },
      times,
    }))

  it('says a sentence instead of the names, for the hattricks and for the penalties', () => {
    const html = renderToStaticMarkup(
      <AllTimeHattricksAndPenaltiesCard
        competition="all"
        competitions={[]}
        goals={{ ...goals, penalties: 12 }}
        hattricks={{ top: { left: places(4, 1), shown: [] }, total: 4 }}
        matches={[]}
        penaltyScorers={{ left: places(6, 2), shown: [] }}
        penaltyScorersTotal={6}
      />,
    )

    expect(html).toContain('>4 spelers met één hattrick</p>')
    expect(html).toContain('>6 spelers met 2 strafschoppen</p>')
    expect(html).not.toContain('<table')
    expect(html).not.toContain('Proef0')
  })
})
