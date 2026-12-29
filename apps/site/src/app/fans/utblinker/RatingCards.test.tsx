import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { MatchRatings, RatedPlayer, SeasonWinner } from '#src/fans/match-ratings'
import type { RatingMatch, RatingPlayer } from '#src/fans/rating'

import {
  ClosedResultCard,
  EarlierWinnersCard,
  NextMatchCard,
  OpenCard,
  RulesCard,
  SavedView,
  WaitingCard,
} from './RatingCards'

/** The words of the link to `href`, without the tags around its last word and its arrow. */
const linkText = (html: string, href: string) =>
  new RegExp(`<a[^>]*href="${href}"[^>]*>(.*?)</a>`, 's').exec(html)?.[1]?.replaceAll(/<[^>]*>/g, '')

const now = new Date('2026-11-22T12:00:00Z')
const closesAt = new Date('2026-11-26T19:00:00Z')
const match: RatingMatch = {
  clubSlug: 'sparta-rotterdam',
  competition: 'Eredivisie',
  dateText: null,
  extraTime: false,
  goalsAgainst: 1,
  goalsFor: 3,
  home: true,
  id: 1,
  kickoffAt: new Date('2026-11-21T19:45:00Z'),
  matchDate: '2026-11-21',
  opponent: 'Sparta Rotterdam',
  round: 'Speelronde 14',
  season: '2026/27',
  status: 'played',
}
const next: RatingMatch = {
  ...match,
  goalsAgainst: null,
  goalsFor: null,
  home: true,
  id: 2,
  kickoffAt: new Date('2026-11-28T19:45:00Z'),
  matchDate: '2026-11-28',
  opponent: 'FC Twente',
  status: 'scheduled',
}
const players: RatingPlayer[] = [
  { appearanceId: 11, assist: false, goal: false, minutes: 90, name: 'Luca Oyen', playerId: 111, position: 'doelman' },
  { appearanceId: 12, assist: false, goal: true, minutes: 75, name: 'Pim Spits', playerId: 112, position: 'aanvaller' },
]

describe('the card with the form', () => {
  const html = renderToStaticMarkup(
    <OpenCard closesAt={closesAt} match={match} now={now}>
      <p>FORM</p>
    </OpenCard>,
  )

  it('says the trainer is rated too only for a match with a coach', () => {
    const plain = renderToStaticMarkup(
      <OpenCard closesAt={closesAt} match={match} now={now}>
        {null}
      </OpenCard>,
    )
    const withCoach = renderToStaticMarkup(
      <OpenCard closesAt={closesAt} match={match} now={now} withCoach>
        {null}
      </OpenCard>,
    )

    expect(plain).not.toContain('de trainer')
    expect(withCoach).toContain('een cijfer van 3 tot 9, en de trainer.')
    expect(withCoach).toContain('Met +½ komt er een half punt bij.')
    expect(plain).toContain('een cijfer van 3 tot 9.')
  })

  it('is a card of the game with a heading of level 2, the green tag and the match', () => {
    expect(html).toContain('hf-card-game-uitblinker')
    expect(html).toMatch(/<h2[^>]*>Geef je cijfers<\/h2>/)
    expect(html).toContain('hf-tag-open')
    expect(html).toContain('Open tot donderdag 20:00')
    expect(html).toContain('Sparta Rotterdam')
    expect(html).toContain('href="/wedstrijden/2026-27/2026-11-21-sparta-rotterdam"')
  })

  it('says who gets a grade and until when they can be changed, and then shows what it was given', () => {
    expect(html).toContain('30 minuten of langer')
    expect(html).toContain('een cijfer van 3 tot 9.')
    expect(html).toContain('Met +½ komt er een half punt bij.')
    expect(html).toContain('Je kunt ze wijzigen tot donderdag 26 november om 20:00.')
    expect(html.indexOf('Je kunt ze wijzigen')).toBeLessThan(html.indexOf('FORM'))
  })

  it('does not mention the coach, whose grade comes with another issue', () => {
    expect(html.toLowerCase()).not.toContain('trainer')
  })
})

describe('the other cards', () => {
  it('has the tag "Nog niet open" and the words of the report that is not finished', () => {
    const waiting = renderToStaticMarkup(<WaitingCard match={match} now={now} />)

    expect(waiting).toContain('Nog niet open')
    expect(waiting).toContain('Het verslag van deze wedstrijd is nog niet af.')
    expect(waiting).toContain(', wedstrijd, ')
    expect(waiting).not.toContain(', verslag, ')
    expect(waiting).not.toContain('<form')
  })

  it('names the next match and its day when the window is closed', () => {
    const html = renderToStaticMarkup(<NextMatchCard next={next} />)

    expect(html).toMatch(/<h2[^>]*>Volgende wedstrijd<\/h2>/)
    expect(html).toContain(
      'Na sc Heerenveen – FC Twente (zaterdag 28 november) geef je hier je cijfers, zodra het verslag af is.',
    )
  })

  it('says so, without a date, when the next match is not known', () => {
    const html = renderToStaticMarkup(<NextMatchCard next={undefined} />)

    expect(html).toContain('De volgende wedstrijd is nog niet bekend.')
    expect(html).not.toMatch(/\(\w+ \d+ \w+\)/)
  })

  it('has the short rules in the soft card of the side column, with the link to all rules', () => {
    const html = renderToStaticMarkup(<RulesCard />)

    expect(html).toContain('hf-card-soft')
    expect(html).toMatch(/<h2[^>]*>Spelregels<\/h2>/)
    expect(html).toContain('wijzigen')
    expect(html).toContain('Wie gemiddeld het hoogst scoort, is de uitblinker, speler of trainer.')
    expect(html).not.toContain('nooit de uitblinker')
    expect(html).toContain(
      '<a href="/fans/utblinker/spelregels">Alle <span class="hf-icon-word">spelregel<span class="hf-icon-tail">s<svg',
    )
  })
})

const running = (appearanceId: number, name: string, average: number, count: number): RatedPlayer => ({
  appearanceId,
  average,
  count,
  name,
  playerId: appearanceId,
})

describe('what is shown after saving', () => {
  const html = renderToStaticMarkup(
    <SavedView
      coach={null}
      grades={
        new Map([
          [11, 7.5],
          [12, 9],
        ])
      }
      names={new Map([[111, { givenName: 'Luca', surname: 'Oyen' }]])}
      players={players}
    />,
  )
  const rows = html.match(/<tr[\s\S]*?<\/tr>/g) ?? []
  const text = (row: string) =>
    row
      .replaceAll(/<[^>]*>/g, ' ')
      .replaceAll(/\s+/g, ' ')
      .trim()

  it('has the link Wijzigen under the table, a plain link with an arrow that goes to the form', () => {
    expect(linkText(html, '/fans/utblinker\\?wijzigen=1')).toBe('Wijzigen')
    expect(html).not.toMatch(/<button[^>]*>Wijzigen/)
    expect(html).not.toContain('hf-card-strip')
    expect(html.indexOf('</table>')).toBeLessThan(html.indexOf('?wijzigen=1'))
  })

  it('has no notice of its own: the card above already says until when the grades can change', () => {
    expect(html).not.toContain('role="status"')
    expect(html).not.toContain('Je kunt ze wijzigen')
  })

  it('has a table as wide as its content, in a group', () => {
    expect(html).toMatch(/^<div class="hf-data-table-group"[^>]*><div class="hf-table-container">/)
  })

  it('shows the names in PlayerName, with the surname in the stronger weight and nothing bold of its own', () => {
    const [header] = rows[1]?.match(/<th[\s\S]*?<\/th>/) ?? []

    expect(header).toMatch(/Luca[\s\S]*Oyen/)
    expect(header).toContain('hf-player-name')
    expect(header).not.toContain('<strong')
  })

  it('has no marks after the names: no (t), (u) or (trainer)', () => {
    expect(html).not.toMatch(/\((?:t|u|trainer)\)/)
  })

  it('has no sentence about the standing so far', () => {
    expect(html).not.toContain('tussenstand')
  })

  it('has the columns Speler and Jij, with the own grade and no average', () => {
    expect(text(rows[0] ?? '')).toBe('Speler Jij')
    expect(text(rows[1] ?? '')).toContain('Luca Oyen')
    // The own grade with the sign ½ (issue 1956).
    expect(text(rows[1] ?? '')).toContain('7½')
    expect(html).not.toContain('Gem')
    expect(html).not.toContain('nog te weinig cijfers')
  })

  it('marks no Útblinker before the window is closed', () => {
    expect(html).not.toContain('>Uitblinker<')
  })
})

describe('the order of the table after saving', () => {
  const four: RatingPlayer[] = ['Dirk Proper', 'Anton Beets', 'Mark Visser', 'Piet Dijk'].map((name, index) => ({
    appearanceId: 21 + index,
    assist: false,
    goal: false,
    minutes: 90,
    name,
    playerId: 200 + index,
    position: 'middenvelder',
  }))
  const order = (coach = false) => {
    const html = renderToStaticMarkup(
      <SavedView
        coach={coach ? { name: 'Robin Veldman', staffId: 3 } : null}
        grades={new Map(four.map((player) => [player.appearanceId, 7]))}
        // The form lists the players by name, and the table must not follow that order.
        names={new Map()}
        players={four.toSorted((a, b) => a.name.localeCompare(b.name))}
      />,
    )

    return [...html.matchAll(/(Dirk Proper|Anton Beets|Mark Visser|Piet Dijk|Robin Veldman)/g)].map((found) => found[0])
  }

  it('follows the line-up, and puts the coach last', () => {
    expect(order()).toEqual(['Dirk Proper', 'Anton Beets', 'Mark Visser', 'Piet Dijk'])
    expect(order(true)).toEqual(['Dirk Proper', 'Anton Beets', 'Mark Visser', 'Piet Dijk', 'Robin Veldman'])
  })
})

describe('the result of a closed window', () => {
  const brandsma = running(11, 'Luca Oyen', 7.8, 31)
  const ratings: MatchRatings = {
    players: [brandsma, running(12, 'Pim Spits', 8.9, 3)],
    supporters: 31,
    winner: brandsma,
  }

  it('shows the match, the Uitblinker, the table and the number of supporters', () => {
    const html = renderToStaticMarkup(<ClosedResultCard match={match} now={now} ratings={ratings} />)

    expect(html).toMatch(/<h2[^>]*>Uitslag van de laatste wedstrijd<\/h2>/)
    expect(html).toContain('Uitblinker van de wedstrijd')
    expect(html).toContain('<table')
    expect(html).toContain('31 fans gaven cijfers.')
    expect(html).toContain('nog te weinig cijfers')
  })

  it('has only the number when fewer than five supporters rated', () => {
    const html = renderToStaticMarkup(
      <ClosedResultCard
        match={match}
        now={now}
        ratings={{ players: [running(12, 'Pim Spits', 8.9, 3)], supporters: 3 }}
      />,
    )

    expect(html).toContain('3 fans gaven cijfers.')
    expect(html).not.toContain('<table')
    expect(html).not.toContain('hf-winner')
  })
})

describe('the card Uitblinkers', () => {
  const winners: SeasonWinner[] = [
    {
      average: 7.8,
      clubSlug: 'sparta-rotterdam',
      goalsAgainst: 1,
      goalsFor: 3,
      home: true,
      matchDate: '2026-11-21',
      matchId: 2,
      name: 'Dylan Vente',
      opponent: 'Sparta Rotterdam',
      season: '2026/27',
    },
    {
      average: 7.4,
      clubSlug: 'ajax',
      goalsAgainst: 2,
      goalsFor: 2,
      home: false,
      matchDate: '2026-11-14',
      matchId: 1,
      name: 'Andries Noppert',
      opponent: 'Ajax',
      season: '2026/27',
    },
  ]

  it('is a soft card with the opponent, the name and the average of each Útblinker in a table, and the link to the year', () => {
    const html = renderToStaticMarkup(<EarlierWinnersCard season="2026/27" winners={winners} />)

    expect(html).toContain('hf-card-soft')
    expect(html).toMatch(/<h2[^>]*>Uitblinkers<\/h2>/)
    expect(html).not.toContain('nog geen Uitblinker')
    expect(html).toContain('Dylan Vente')
    expect(html).toContain('7,8')
    expect(html).toContain('Sparta Rotterdam')
    expect(html).toContain('Ajax')
    expect(html).toContain('<abbr title="Gemiddeld cijfer">')
    expect(html).toContain('<span class="hf-table-legend-item">Gem gemiddeld cijfer</span>')
    expect(html).toContain(
      'href="/fans/utblinker/van-het-jaar">Útblinker van het <span class="hf-icon-word">jaa<span class="hf-icon-tail">r<svg',
    )
    expect(html.indexOf('Dylan Vente')).toBeLessThan(html.indexOf('Andries Noppert'))
  })

  it('says that the season has no Útblinker yet instead of the list, and keeps the link', () => {
    const html = renderToStaticMarkup(<EarlierWinnersCard season="2026/27" winners={[]} />)

    expect(html).toMatch(/<h2[^>]*>Uitblinkers<\/h2>/)
    expect(html).toContain('Dit seizoen is er nog geen Uitblinker.')
    expect(html).toContain('href="/fans/utblinker/van-het-jaar"')
  })
})

describe('the head coach in what is shown after saving', () => {
  const withCoach = renderToStaticMarkup(
    <SavedView
      coach={{ name: 'Robin Veldman', staffId: 3 }}
      coachGrade={6.5}
      grades={
        new Map([
          [11, 7],
          [12, 9],
        ])
      }
      names={new Map()}
      players={players}
    />,
  )

  it('puts the head coach last, with his own grade and the word trainer for a screen reader only', () => {
    expect(withCoach).toContain('Robin Veldman')
    expect(withCoach).not.toContain('(trainer)')
    expect(withCoach).toMatch(/Robin Veldman[\s\S]*hf-visually-hidden[^>]*>[^<]*trainer/)
    expect(withCoach.indexOf('Pim Spits')).toBeLessThan(withCoach.indexOf('Robin Veldman'))
    expect(withCoach).toContain('>6½<')
  })

  it('shows only the own grade of the coach, with no average', () => {
    expect(withCoach).not.toContain('nog te weinig cijfers')
    expect(withCoach).not.toContain('Gem')
  })
})

describe('the head coach in the table of a closed match', () => {
  it('stands last in the table of the result, after the players, without the mark', () => {
    const html = renderToStaticMarkup(
      <ClosedResultCard
        match={match}
        now={now}
        ratings={{
          coach: { average: 7.1, count: 12, name: 'Robin Veldman' },
          players: [
            { appearanceId: 11, average: 7.8, count: 12, name: 'Pim Spits', playerId: 1 },
            { appearanceId: 12, average: 6.2, count: 12, name: 'Teun Kuil', playerId: 2 },
          ],
          supporters: 12,
          winner: { average: 7.8, count: 12, name: 'Pim Spits', playerId: 1 },
        }}
      />,
    )

    expect(html.indexOf('Teun Kuil')).toBeLessThan(html.indexOf('Robin Veldman'))
    expect(html).toContain('hf-data-table-total')
    expect(html.match(/>Uitblinker</g)).toHaveLength(1)
  })
})
