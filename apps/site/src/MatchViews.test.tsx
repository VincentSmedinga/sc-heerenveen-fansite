import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { EditorSources, imageCredit, MatchLine, MatchLines, onePlayerPlace, SourceCredit } from './MatchViews'
import { OpponentsCredit } from './OpponentViews'

const textOf = (element: Parameters<typeof renderToStaticMarkup>[0]) =>
  renderToStaticMarkup(element)
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

const page = {
  kind: 'programme',
  language: 'nl',
  readAt: new Date('2026-10-25T12:05:00Z'),
  title: 'Eredivisie 2026/27',
} as const
const seasonPage = { ...page, season: '1996/97' }

describe('imageCredit', () => {
  it('has no button for a card without facts', () => {
    expect(imageCredit(false)).toBeUndefined()
    expect(imageCredit(false, '2025/26')).toBeUndefined()
  })

  it('gives the credit of Wikipedia for a card with facts, and no season for the current season', () => {
    expect(imageCredit(true)).toMatchObject({ season: undefined })
    expect(imageCredit(true)?.source).toBeDefined()
  })

  it('gives the season of a card of a season that is over, for the image and its file name', () => {
    expect(imageCredit(true, '2025/26')).toMatchObject({ season: '2025/26' })
  })
})

describe('the credit under the image of a card', () => {
  it('names the source of the matches the card counts: Wikipedia, the archive or both', () => {
    expect(textOf(imageCredit(true)?.source)).toBe('Gegevens van Wikipedia')
    expect(textOf(imageCredit(true, undefined, [{ dataSource: 'wikipedia' }])?.source)).toBe('Gegevens van Wikipedia')
    // Matches that are all ours need no credit under the image.
    expect(imageCredit(true, undefined, [{ dataSource: 'oude-fansite' }])?.source).toBeUndefined()
    expect(textOf(imageCredit(true, undefined, 'both')?.source)).toBe('Gegevens van Wikipedia en sc Heerenveen Fansite')
  })
})

describe('SourceCredit', () => {
  const credit = (props: Partial<Parameters<typeof SourceCredit>[0]>) =>
    textOf(<SourceCredit edited={false} pages={[]} season="1996/97" {...props} />)

  it('is nothing for old matches and no page of Wikipedia: our own data needs no credit', () => {
    expect(renderToStaticMarkup(<SourceCredit edited={false} pages={[]} season="1996/97" source="archive" />)).toBe('')
  })

  it('names Wikipedia and the archive when the matches come from both, or a page of Wikipedia was read', () => {
    expect(credit({ pages: [page], source: 'both' })).toContain('Bronnen')
    // The league table comes from Wikipedia, so it is named even when all matches are old.
    expect(credit({ pages: [page], source: 'archive' })).toContain('Bronnen')
  })

  it('names Wikipedia alone when the matches come from it, as it always did', () => {
    expect(credit({ pages: [page] })).toContain('Bronnen Wikipedia, licentie')
    expect(credit({ pages: [page] })).not.toContain('archief')
  })

  it('names the English Wikipedia for a page of it, with the licence, and links to that Wikipedia', () => {
    const english = {
      kind: 'matches',
      language: 'en',
      readAt: new Date('2026-11-09T12:05:00Z'),
      title: '2009–10 SC Heerenveen season',
    } as const
    const dutch = { ...english, language: 'nl', title: 'KNVB Beker 2008/09 (mannen)' } as const

    expect(credit({ pages: [english, dutch], season: '2009/10' })).toContain(
      'Wikipedia, licentie CC BY-SA 4.0 . Pagina’s: sc Heerenveen in het seizoen 2009/10 (Engelse Wikipedia) , KNVB Beker 2008/09 (mannen) .',
    )
    expect(
      renderToStaticMarkup(<SourceCredit edited={false} pages={[english]} season="2009/10" source="wikipedia" />),
    ).toContain('href="https://en.wikipedia.org/wiki/2009%E2%80%9310_SC_Heerenveen_season"')
  })

  it('names TheStatsAPI in its own sentence and narrows the licence when a report of it counts', () => {
    const text = credit({ fromStatsApi: true, pages: [page] })

    expect(text).toContain('Opstellingen, wissels en kaarten komen deels van TheStatsAPI.')
    expect(text).toContain('Onze uitslagen en doelpunten zijn ook CC BY-SA 4.0.')
    expect(text).toContain('Bronnen Wikipedia, licentie')
    expect(text).not.toContain('Bron: Wikipedia')
    expect(
      credit({
        fromStatsApi: true,
        pages: [page],
        squad: { pages: [{ readAt: page.readAt, title: 'Sc Heerenveen in het seizoen 2026/27' }], wikidata: false },
      }),
    ).toContain('Onze selectiegegevens, uitslagen en doelpunten zijn ook CC BY-SA 4.0.')
    expect(credit({ pages: [page] })).not.toContain('TheStatsAPI')
    expect(credit({ pages: [page] })).toContain('Onze wedstrijdgegevens zijn ook CC BY-SA 4.0.')
  })

  it('is nothing for Wikipedia without a page, as it always was', () => {
    expect(credit({})).toBe('')
  })
})

describe('OpponentsCredit', () => {
  const credit = (props: Partial<Parameters<typeof OpponentsCredit>[0]>) =>
    textOf(<OpponentsCredit edited={false} pages={[]} seasons={['1996/97']} {...props} />)

  it('is nothing when no season has a page of Wikipedia and the matches are all ours', () => {
    expect(credit({ source: 'archive' })).toBe('')
  })

  it('names both when seasons have a page of Wikipedia and some matches are old', () => {
    expect(credit({ pages: [seasonPage], source: 'both' })).toContain('Bronnen')
  })

  it('is nothing for Wikipedia without a page', () => {
    expect(credit({})).toBe('')
  })

  it('names the table of a season in the Eerste divisie after that league, also in a list by season', () => {
    const table = (season: string, title: string) => ({
      ...seasonPage,
      kind: 'standings' as const,
      season,
      title,
    })
    // More than ten pages, so the list gathers the pages of a season on one line.
    const seasons = Array.from({ length: 10 }, (_, index) => `${1993 + index}/${String(1994 + index).slice(2)}`)
    const html = renderToStaticMarkup(
      <OpponentsCredit
        edited={false}
        pages={[
          table('1992/93', 'Eerste divisie 1992/93'),
          ...seasons.map((season) => table(season, `Eredivisie ${season}`)),
        ]}
        seasons={['1992/93', ...seasons]}
      />,
    )

    expect(html).toMatch(/<a[^>]*aria-label="Eerste divisie 1992\/93"[^>]*>Eerste divisie<\/a>/)
    expect(html).toMatch(/<a[^>]*aria-label="Eredivisie 1993\/94"[^>]*>Eredivisie<\/a>/)
  })
})

describe('the line of a match that is being played', () => {
  const now = new Date('2026-10-30T13:40:00Z')
  const live: PublicMatch = {
    afterNinetyAgainst: null,
    afterNinetyFor: null,
    attendance: null,
    competition: 'Eredivisie',
    dataSource: 'wikipedia',
    dateText: null,
    extraTime: false,
    goals: [],
    goalsAgainst: null,
    goalsFor: null,
    home: true,
    // More than two hours ago: without a report the line says the data is not there.
    kickoffAt: new Date('2026-10-30T10:00:00Z'),
    matchDate: '2026-10-30',
    neutral: false,
    note: null,
    opponent: 'Testdorp FC',
    penaltiesAgainst: null,
    penaltiesFor: null,
    referee: null,
    refereeCountry: null,
    refereeFamilyName: null,
    refereeGivenName: null,
    round: 'Speelronde 12',
    stadium: null,
    status: 'scheduled',
  }
  const address = '/wedstrijden/2026-27/2026-10-30-testdorp-fc'

  it('links to its page, named live verslag, in place of the result, and no stand', () => {
    const html = renderToStaticMarkup(<MatchLine live match={live} now={now} reportHref={address} />)

    expect(html).toContain(`href="${address}"`)
    expect(textOf(<MatchLine live match={live} now={now} reportHref={address} />)).toMatch(/, live verslag$/)
    expect(html).not.toMatch(/>Live<|Het verslag/)
    expect(html).not.toContain('Gegevens nog niet beschikbaar')
    expect(html).not.toMatch(/\d–\d/u)
  })

  it('keeps the line plain, with the message about the data, when the match has no page', () => {
    const html = renderToStaticMarkup(<MatchLine match={live} now={now} />)

    expect(html).not.toContain('<a')
    expect(html).toContain('Gegevens nog niet beschikbaar')
  })

  it('links a match before its kick-off with the report to its page as a report, not as live', () => {
    const upcoming = { ...live, kickoffAt: new Date('2026-10-30T18:30:00Z') }
    const html = renderToStaticMarkup(<MatchLine match={upcoming} now={now} reportHref={address} />)

    expect(html).toContain(', verslag</span>')
    expect(html).not.toContain('live verslag')
  })

  it('names live verslag for the matches of the set only, in a list', () => {
    const other = { ...live, opponent: 'Andere Club', round: 'Speelronde 11' }
    const html = renderToStaticMarkup(
      <MatchLines
        liveReports={new Set(['Eredivisie|Speelronde 12'])}
        matches={[other, live]}
        now={now}
        reportAddresses={
          new Map([
            ['Eredivisie|Speelronde 11', '/wedstrijden/2026-27/2026-10-29-andere-club'],
            ['Eredivisie|Speelronde 12', address],
          ])
        }
      />,
    )

    expect(html.match(/, live verslag</g)).toHaveLength(1)
    expect(html.match(/, verslag</g)).toHaveLength(1)
  })
})

describe('the line of a match without a result (#1622)', () => {
  const now = new Date('2026-10-30T13:40:00Z')
  const unknown: PublicMatch = {
    afterNinetyAgainst: null,
    afterNinetyFor: null,
    attendance: null,
    competition: 'Eredivisie',
    dataSource: 'oude-fansite',
    dateText: null,
    extraTime: false,
    goals: [],
    goalsAgainst: null,
    goalsFor: null,
    home: true,
    kickoffAt: null,
    matchDate: '1992-03-08',
    neutral: false,
    note: null,
    opponent: 'Testdorp FC',
    penaltiesAgainst: null,
    penaltiesFor: null,
    referee: null,
    refereeCountry: null,
    refereeFamilyName: null,
    refereeGivenName: null,
    round: 'Speelronde 27',
    stadium: null,
    status: 'result_unknown',
  }

  it('says "Uitslag onbekend" with the day and the club, and no score, dash or message about missing data', () => {
    const html = renderToStaticMarkup(<MatchLine match={unknown} now={now} />)

    expect(html).toContain('Uitslag onbekend')
    expect(textOf(<MatchLine match={unknown} now={now} />)).toContain('sc Heerenveen')
    expect(textOf(<MatchLine match={unknown} now={now} />)).toContain('Testdorp FC')
    expect(html).toContain('<time')
    expect(html).not.toMatch(/\d–\d|0 tegen 0/u)
    expect(html).not.toContain('Gegevens nog niet beschikbaar')
    expect(html).not.toContain('<a')
  })
})

describe('EditorSources', () => {
  const added = { id: 5, matchDate: '2009-05-12', opponent: 'FC Groningen', round: 'Finale' }

  it('names the source of a match the editors added, next to the match', () => {
    const text = textOf(<EditorSources sources={[{ ...added, sourceLine: 'Leeuwarder Courant, 12 mei 2009' }]} />)

    expect(text).toContain('Een wedstrijd heeft onze redactie zelf toegevoegd, met de bron erbij')
    expect(text).toContain('FC Groningen')
    expect(text).toContain('Leeuwarder Courant, 12 mei 2009')
  })

  it('names every source when there are more, and shows nothing without a match of the editors', () => {
    expect(
      textOf(
        <EditorSources
          sources={[
            { ...added, sourceLine: 'Krant A' },
            { ...added, id: 6, sourceLine: 'Krant B' },
          ]}
        />,
      ),
    ).toContain('Enkele wedstrijden heeft onze redactie zelf toegevoegd')
    expect(textOf(<EditorSources sources={[]} />)).toBe('')
  })
})

describe('the link under an opened row of the scorers (#2525)', () => {
  const scorer = {
    givenName: 'Jan',
    goals: 2,
    href: '/spelers/jan-de-vries',
    id: '1',
    player: 'de Vries',
    position: 1,
    surname: 'de Vries',
  }

  it('leads to all his goals, in the competition of the card', () => {
    expect(onePlayerPlace(scorer, undefined, []).players[0]?.matchesLink?.href).toBe('/spelers/jan-de-vries/doelpunten')
    expect(onePlayerPlace(scorer, undefined, [], 'cup').players[0]?.matchesLink).toEqual({
      href: '/spelers/jan-de-vries/doelpunten?competitie=beker',
      label: 'Alle doelpunten van Jan de Vries',
    })
  })

  it('is not there without a page of his, or without the matches', () => {
    expect(onePlayerPlace({ ...scorer, href: undefined }, undefined, []).players[0]?.matchesLink).toBeUndefined()
    expect(onePlayerPlace(scorer, undefined, undefined).players[0]?.matchesLink).toBeUndefined()
  })
})
