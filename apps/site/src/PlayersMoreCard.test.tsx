import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { PlayersMoreCard } from './PlayersMoreCard'
import { matchData } from './test-matches'
import { figuresData, noReports, reportPlayer } from './test-report-figures'
import { squadData } from './test-squad'
import { withoutIcons } from './without-icons'

const played = matchData.matches.find((item) => item.status === 'played')!

const goal = (player: string, personId: number, personSlug: null | string = null): PublicMatch['goals'][number] => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: player,
  personFamilyNamePrefix: null,
  personGivenName: 'Pier',
  personId,
  personSlug,
  player,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
})

/** One played match with these scorers, so every scorer is known. */
const withScorers = (...scorers: PublicMatch['goals']): PublicMatch[] => [
  { ...played, goals: scorers, goalsAgainst: 0, goalsFor: scorers.length },
]

const complete = {
  ...squadData,
  completeness: { bestSource: 'selectie' as const, level: 'compleet' as const, markedComplete: false, playerCount: 5 },
}

const render = (props: Partial<Parameters<typeof PlayersMoreCard>[0]> = {}) =>
  withoutIcons(
    renderToStaticMarkup(
      <PlayersMoreCard
        current="2026/27"
        figures={figuresData}
        matches={withScorers(goal('Dijkstra', 1), goal('Dijkstra', 1), goal('Bouma', 2))}
        season="2026/27"
        squad={complete}
        {...props}
      />,
    ),
  )

const textOf = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .replaceAll(' ,', ',')
    .replaceAll(' .', '.')
    .trim()

const hrefsOf = (html: string) =>
  [...html.matchAll(/<a href="([^"]+)">([^<]*)<\/a>/g)].map(([, href, text]) => [text, href])

describe('the card Meer van 2026/27', () => {
  it('is a soft card with a heading of level 2 that names the season, and has no anchor', () => {
    const html = render()

    expect(html).toContain('<section class="hf-card hf-card-soft" aria-labelledby="meer-van-het-seizoen">')
    expect(html).toContain('<h2 class="hf-heading-2" id="meer-van-het-seizoen">Meer van 2026/27</h2>')
    expect(html).not.toContain('hf-heading-anchored')
  })

  it('has one fact and one link for each theme, in the order Doelpunten, Speeltijd, Selecties, and says it counts every match', () => {
    const text = textOf(render())

    expect(text).toBe(
      'Meer van 2026/27 ' +
        'Doelpunten 2 spelers scoorden, Pier Dijkstra 2 keer. Naar Doelpunten 2026/27 ' +
        'Speeltijd De meeste minuten: Luca Oyen, 930. Naar Speeltijd 2026/27 ' +
        'Selecties Dit seizoen: 2 van 4 spelers buitenlands. Naar Selecties ' +
        'Alle wedstrijden van het seizoen. Van 2 van de 14 wedstrijden kennen we de minuten niet.',
    )
  })

  it('has links that say where they go and keep the season, and Selecties has no season', () => {
    expect(hrefsOf(render())).toEqual([
      ['Naar Doelpunten 2026/27', '/spelers/doelpunten'],
      ['Naar Speeltijd 2026/27', '/spelers/speeltijd'],
      ['Naar Selecties', '/spelers/selecties'],
    ])
    expect(hrefsOf(render({ season: '2025/26' }))).toEqual([
      ['Naar Doelpunten 2025/26', '/spelers/doelpunten/2025-26'],
      ['Naar Speeltijd 2025/26', '/spelers/speeltijd/2025-26'],
      ['Naar Selecties', '/spelers/selecties'],
    ])
  })

  it('names the season in the heading and in the sentence of Selecties when it is not the current one', () => {
    const text = textOf(render({ season: '2025/26' }))

    expect(text).toContain('Meer van 2025/26')
    expect(text).toContain('In 2025/26: 2 van 4 spelers buitenlands.')
    expect(text).not.toContain('Dit seizoen')
  })

  it('links the names to the page of the player where there is one', () => {
    const html = render({ matches: withScorers(goal('Dijkstra', 1, 'pier-dijkstra'), goal('Bouma', 2)) })

    expect(html).toContain('<a href="/spelers/pier-dijkstra"')
    expect(textOf(html)).toContain('2 spelers scoorden, Pier Bouma en Pier Dijkstra 1 keer.')
  })

  it('says "1 speler scoorde" for one scorer, and counts the players of a crowded first place instead of naming them', () => {
    expect(textOf(render({ matches: withScorers(goal('Dijkstra', 1)) }))).toContain(
      '1 speler scoorde, Pier Dijkstra 1 keer.',
    )
    expect(
      textOf(render({ matches: withScorers(goal('Dijkstra', 1), goal('Bouma', 2), goal('Hoekstra', 3)) })),
    ).toContain('3 spelers scoorden, 3 van hen 1 keer.')
  })

  it('names every player who shares the most minutes', () => {
    const tied = {
      ...figuresData,
      players: [
        reportPlayer(1, 'Luca Oyen', { minutes: 900, personFamilyName: 'Oyen', personGivenName: 'Luca' }),
        reportPlayer(2, 'Sander Vos', { minutes: 900, personFamilyName: 'Vos', personGivenName: 'Sander' }),
      ],
    }

    expect(textOf(render({ figures: tied }))).toContain('De meeste minuten: Luca Oyen en Sander Vos, 900.')
  })

  it('leaves out Speeltijd for a season without a match report, or when the reports could not be read', () => {
    for (const figures of [noReports, undefined]) {
      const html = render({ figures })

      expect(html).not.toContain('Speeltijd')
      expect(textOf(html)).toContain('Doelpunten')
      expect(textOf(html).endsWith('Alle wedstrijden van het seizoen.')).toBe(true)
    }
  })

  it('says nothing of missing matches when we know every scorer and every minute', () => {
    const text = textOf(render({ figures: { ...figuresData, known: 14 } }))

    expect(text.endsWith('Alle wedstrijden van het seizoen.')).toBe(true)
  })

  it('leaves out Doelpunten for a season without a goal', () => {
    const html = render({ matches: withScorers() })

    expect(html).not.toContain('Doelpunten')
    expect(html).toContain('Speeltijd')
  })

  it('leaves out Selecties for a squad that is probably not complete', () => {
    const html = render({
      squad: { ...squadData, completeness: { ...complete.completeness, level: 'deels' } },
    })

    expect(html).not.toContain('Selecties')
    expect(html).toContain('Speeltijd')
  })

  it('is no card at all for a season without a fact', () => {
    expect(
      render({
        figures: noReports,
        matches: withScorers(),
        squad: { ...squadData, completeness: undefined },
      }),
    ).toBe('')
  })
})
