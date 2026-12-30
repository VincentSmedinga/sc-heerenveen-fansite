import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { legendsOf } from '#src/test-legend'
import { withoutIcons } from '#src/without-icons'

import { yearWinnersPath } from './fans-paths'
import { SeasonRankingCard, YearWinnerCards } from './SupporterRatingsCards'

const card = (props: Partial<Parameters<typeof SeasonRankingCard>[0]> = {}) =>
  renderToStaticMarkup(
    <SeasonRankingCard
      current
      oldSource={false}
      rows={[
        { average: 7.25, matches: 9, name: 'Speler A', place: 1, playerId: 1, ratings: 200 },
        { average: 7, matches: undefined, name: 'Speler B', place: 2, playerId: null, ratings: undefined },
      ]}
      season="2026/27"
      seasonOnly={false}
      {...props}
    />,
  )

describe('the card Cijfers van de fans', () => {
  it('is a table with a caption, the places, the matches and the rating with a comma', () => {
    const html = card()

    expect(html).toContain('<caption')
    expect(html).toContain('Seizoen 2026/27')
    expect(html).toContain('Speler A')
    expect(html).toContain('7,3')
    expect(html).toContain('>9<')
    // A figure that we do not have is a dash, never a nought.
    expect(html).toContain('–')
    expect(html).toContain('Wedstrijden met cijfers')
  })

  it('puts the limits in the line about the data under the table, not under the heading', () => {
    const html = card({ limits: ['telt alle wedstrijden'] })

    expect(html.indexOf('Telt alle wedstrijden')).toBeGreaterThan(html.indexOf('</table>'))
    expect(html).not.toMatch(/<\/h2><p[^>]*>Telt alle wedstrijden/)
  })

  it('leaves the limits out when there is no table to count', () => {
    expect(card({ limits: ['telt alle wedstrijden'], rows: [] })).not.toContain('Telt alle wedstrijden')
  })

  it('says in the legend what W is and from how many matches a player stands there', () => {
    const html = card()

    expect(legendsOf(html)).toEqual([
      'W: wedstrijden met 5 cijfers of meer, Gem: gemiddelde van alle cijfers van het seizoen',
    ])
    expect(html).toContain('Een speler staat er vanaf 3 wedstrijden.')
    expect(html).not.toContain('alleen het seizoencijfer bekend')
  })

  it('says that a dash is a season of which only the season rating is known', () => {
    expect(card({ seasonOnly: true })).toContain('van dat seizoen is alleen het seizoencijfer bekend')
  })

  it('has the source line for an old season and none for the running one', () => {
    expect(card({ oldSource: true })).toContain('Cijfers van bezoekers van de Fansite, 2001 tot 2007.')
    expect(card()).not.toContain('Cijfers van bezoekers')
  })

  it('has no season picker of its own, and links to the Uitblinkers of the year', () => {
    const html = card()

    expect(html).not.toContain('<form')
    expect(html).not.toContain('<select')
    expect(html).toContain(`href="${yearWinnersPath}"`)
    expect(html).toContain('Útblinker van het <span class="hf-icon-word">jaa<span class="hf-icon-tail">r')
  })

  it('says there was no election in an earlier season without a player', () => {
    const html = card({ current: false, rows: [], season: '2012/13' })

    expect(html).toContain('<p>Geen verkiezing in 2012/13</p>')
    expect(html).not.toContain('nog geen cijfers')
    expect(html).not.toContain('dit seizoen')
    expect(html).not.toContain('<table')
    expect(html).toContain(`href="${yearWinnersPath}"`)
  })

  it('says there are no ratings yet, instead of an empty table, in the running season', () => {
    const html = card({ rows: [] })

    expect(html).toContain('Dit seizoen zijn er nog geen cijfers.')
    expect(html).not.toContain('Geen verkiezing')
    expect(html).not.toContain('<table')
    expect(html).toContain(`href="${yearWinnersPath}"`)
  })
})

describe('the cards of the Útblinkers van het jaar', () => {
  const html = renderToStaticMarkup(
    <YearWinnerCards
      winners={[
        { average: undefined, players: [], season: '2026/27' },
        {
          average: 7.1,
          players: [
            { name: 'Speler A', ratings: 631 },
            { name: 'Speler D', ratings: 1 },
          ],
          season: '2005/06',
        },
        { average: 6.9, players: [{ name: 'Speler B', ratings: undefined }], season: '1998/99' },
      ]}
    />,
  )

  it('has a card with its own h2 for each season, named by it', () => {
    expect(html.match(/<h2/g)).toHaveLength(3)
    expect(html).toContain('Seizoen 2005/06')
    expect(html).toContain('aria-labelledby="uitblinker-2005-06"')
    expect(html).not.toContain('<table')
  })

  it('has a mark for each player of an equal rating, with the rating and the number of ratings', () => {
    expect(html).toContain('Speler A')
    expect(html).toContain('Speler D')
    expect(html).toContain('7,1')
    expect(html).toContain('Gemiddelde van 631 cijfers')
    expect(html).toContain('Gemiddelde van 1 cijfer<')
    expect(html).toContain('Útblinker van het jaar')
  })

  it('says it is the average of all ratings where there is no number of ratings', () => {
    expect(html).toContain('Gemiddelde van alle cijfers')
  })

  it('has a soft card for the best season of all, whose winners have a label of their own', () => {
    const [, best = '', other = ''] = html.split('<section')

    expect(html.match(/hf-card-soft/g)).toHaveLength(1)
    expect(html.match(/Útblinker van de útblinkers/g)).toHaveLength(2)
    expect(html.match(/Útblinker van het jaar/g)).toHaveLength(1)
    expect(`${best}${other}`).toContain('Speler A')
  })

  it('gives gold beams to the marks labelled "Útblinker van de útblinkers", and to no other', () => {
    const marks = [
      ...html.matchAll(/<div[^>]*class="(hf-winner(?:| [^"]*))"[\s\S]*?Útblinker van (de útblinkers|het jaar)/g),
    ]

    expect(marks.map(([, classes, label]) => [classes!.includes('hf-winner-gold'), label])).toEqual([
      [true, 'de útblinkers'],
      [true, 'de útblinkers'],
      [false, 'het jaar'],
    ])
  })

  it('says "Na het seizoen" for the season that has no winner yet, without a mark', () => {
    expect(html).toContain('Na het seizoen')
    expect(html.match(/hf-winner-badge/g)).toHaveLength(3)
  })
})

describe('the cards of the Útblinkers van het jaar without a season', () => {
  it('says there is none instead of cards', () => {
    const html = renderToStaticMarkup(<YearWinnerCards winners={[]} />)

    expect(html).toContain('Nog geen útblinkers.')
    expect(html).not.toContain('hf-winner')
  })
})

describe('the short ranking on Spelers › Cijfers', () => {
  const rows = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
      average: 9 - index / 10,
      matches: 3,
      name: `Speler ${index + 1}`,
      place: index + 1,
      playerId: index + 1,
      ratings: 30,
    }))

  it('has one table with every player, with the places going on, and a button after the first five', () => {
    const html = card({ rows: rows(7) })

    expect(html.match(/<table/g)).toHaveLength(1)
    expect(html).toContain('Speler 7')
    expect(html).toMatch(/>6<\/td>/)
    expect(html).toContain('nth-child(n + 6)')
    expect(withoutIcons(html)).toMatch(/<button[^>]*aria-expanded="false"[^>]*>Toon alle 7 spelers<\/button>/)
    expect(html).toContain(yearWinnersPath)
    expect(html).not.toContain('<details')
  })

  it('puts the button under the table and its legend, and the line that limits the list under it', () => {
    const html = withoutIcons(card({ rows: rows(7) }))
    const button = html.indexOf('Toon alle 7 spelers')

    expect(html.indexOf('gemiddelde van alle cijfers van het seizoen')).toBeLessThan(button)
    expect(html.indexOf('Een speler staat er vanaf')).toBeGreaterThan(button)
  })

  it('has no button with five players or fewer', () => {
    expect(card({ rows: rows(5) })).not.toContain('Toon alle')
  })
})
