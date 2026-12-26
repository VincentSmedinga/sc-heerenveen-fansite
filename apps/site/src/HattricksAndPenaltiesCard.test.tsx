import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import {
  AllTimeHattricksAndPenaltiesCard,
  penaltiesSentence,
  SeasonHattricksAndPenaltiesCard,
} from './PlayerGoalsCards'

// The card Hattricks en strafschoppen of all seasons and of a season (#2059, #2485, #2653).
// The cards are made up.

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
  const [, href, words] = /<a [^>]*href="(\/spelers[^"]*hattricks[^"]*)"[^>]*>(.*?)<\/a>/s.exec(html) ?? []

  return [href, words?.replaceAll(/<[^>]*>/g, '')]
}

describe('the sentence about the penalties (issue 2667)', () => {
  it('says "waren strafschoppen" of more than one and "was een strafschop" of one', () => {
    expect(penaltiesSentence(6, 100)).toBe('6 van de 100 doelpunten waren strafschoppen (6%)')
    expect(penaltiesSentence(1, 100)).toBe('1 van de 100 doelpunten was een strafschop (1%)')
  })
})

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

  it('has both links last, under the line of data (#2653)', () => {
    const html = cardOf(3, 'all', 30)
    const data = html.indexOf('kennen we de doelpunten niet')

    expect(data).toBeGreaterThan(html.indexOf('Strafschoppen</h3>'))
    expect(html.indexOf('/doelpunten/hattricks')).toBeGreaterThan(data)
    expect(html.indexOf('/doelpunten/strafschoppen')).toBeGreaterThan(html.indexOf('/doelpunten/hattricks'))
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

describe('SeasonHattricksAndPenaltiesCard (#2653)', () => {
  const scorers = (count: number, times: number) =>
    Array.from({ length: count }, (_, index) => ({
      id: `player:${times}:${index}`,
      player: `Jan Proef${index}`,
      surname: `Proef${index}`,
      times,
    }))

  const seasonCard = (props: Partial<Parameters<typeof SeasonHattricksAndPenaltiesCard>[0]>) =>
    renderToStaticMarkup(
      <SeasonHattricksAndPenaltiesCard
        competition="all"
        competitions={[]}
        doubles={[]}
        goals={{ ...goals, goals: 48, penalties: 1 }}
        hattricks={[]}
        matches={[]}
        penaltyScorers={[]}
        season="2024/25"
        {...props}
      />,
    )

  it('has the top five in the table and every player behind the button, named after its part', () => {
    const doubles = [...scorers(2, 3), ...scorers(2, 2), ...scorers(8, 1)]
    const html = seasonCard({ doubles })

    expect(html).toContain('>18 dubbelslagen</p>')
    expect(html).toContain('>en 8 spelers met één dubbelslag</p>')
    expect(html.replaceAll(/<[^>]*>/g, '')).toContain('Toon alle 12 spelers met een dubbelslag')
    // The first two places show, and the third waits for the button.
    expect(html).toContain(':nth-child(n + 3)')
    expect(html).toContain('Proef7')
  })

  it('has a sentence and the button only when the first place is too large for the top five', () => {
    const html = seasonCard({ hattricks: scorers(6, 1) })

    expect(html).toContain('>6 spelers met één hattrick</p>')
    expect(html.replaceAll(/<[^>]*>/g, '')).toContain('Toon alle 6 spelers met een hattrick')
    expect(html).toContain(':not(style, .hf-show-all-note, .hf-show-all-button)')
  })

  it('has no button when every player is in the top five', () => {
    const html = seasonCard({ penaltyScorers: [{ id: 'a', position: 1, scorer: scorers(1, 1)[0]!, times: 1 }] })

    expect(html).toContain('<table')
    expect(html).not.toContain('<button')
    expect(html).toContain('>1 van de 48 doelpunten was een strafschop (2%)</p>')
  })
})
