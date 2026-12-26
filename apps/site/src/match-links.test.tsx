import type { SearchableMatch } from '@fansite/db/match-search'
import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { type CompetitionChoice } from './competition'
import { matchLinksOf, showWords } from './match-links'
import { cardLinkWords, type Filters, findMatches, parseFilters, refereeNamesOf } from './match-search'
import { cleanSheetsOf, homeAwayOf, scoreCountsOf } from './matches'
import { CleanSheetsCard, HomeAwayCard, ScoreCountsView } from './MatchViews'
import { dutchRefereesOf } from './referees'
import { withoutIcons } from './without-icons'

// Every match is made up. The same list is a list of the search and a list of a theme page.
let nextId = 1

function made(values: Partial<SearchableMatch>): SearchableMatch {
  const id = nextId++

  return {
    afterNinetyAgainst: null,
    afterNinetyFor: null,
    clubCountry: null,
    clubId: 1,
    clubName: 'Testdorp FC',
    clubSlug: 'testdorp-fc',
    competition: 'Eredivisie',
    dataSource: 'wikipedia',
    dateText: null,
    extraTime: false,
    goalsAgainst: 0,
    goalsFor: 0,
    home: true,
    id,
    kickoffAt: null,
    matchDate: '2001-09-01',
    neutral: false,
    note: null,
    opponent: 'Testdorp FC',
    penaltiesAgainst: null,
    penaltiesFor: null,
    referee: null,
    refereeCountry: null,
    refereeFamilyName: null,
    refereeGivenName: null,
    round: `Speelronde ${id}`,
    season: '2001/02',
    stadium: null,
    status: 'played',
    ...values,
  }
}

const all: SearchableMatch[] = [
  made({ goalsAgainst: 0, goalsFor: 0 }),
  made({ goalsAgainst: 0, goalsFor: 0, home: false, season: '2002/03' }),
  made({ goalsAgainst: 1, goalsFor: 3, season: '2002/03' }),
  made({ competition: 'KNVB Beker', goalsAgainst: 1, goalsFor: 1, penaltiesAgainst: 3, penaltiesFor: 4 }),
  made({ competition: 'UEFA Cup', goalsAgainst: 2, goalsFor: 1, home: false, season: '2002/03' }),
  made({ competition: 'Johan Cruijff Schaal', goalsAgainst: 1, goalsFor: 2, season: '2002/03' }),
  made({ competition: 'Play-offs UEFA Cup', goalsAgainst: 0, goalsFor: 2, home: false, season: '2002/03' }),
  made({ competition: 'Eerste divisie', goalsAgainst: 0, goalsFor: 2, season: '2003/04' }),
  made({ goalsAgainst: 0, goalsFor: 5, season: '2003/04' }),
  made({ goalsAgainst: 2, goalsFor: 2, home: false, season: '2003/04' }),
]
const world = {
  clubs: [{ name: 'Testdorp FC', slug: 'testdorp-fc' }],
  countries: [],
  referees: [],
  seasons: ['2001/02', '2002/03', '2003/04'],
}
const scopes: { choice: CompetitionChoice; season?: string }[] = [
  { choice: 'all' },
  { choice: 'all', season: '2003/04' },
  { choice: 'league' },
  { choice: 'playoffs' },
  { choice: 'playoffs', season: '2002/03' },
  { choice: 'cup' },
  { choice: 'cup', season: '2002/03' },
  { choice: 'europe', season: '2002/03' },
]

/** The number of matches the search shows for the address of a link. */
function shown(href: string, matches: readonly SearchableMatch[] = all) {
  const { searchParams } = new URL(href, 'https://example.test')
  const filters: Filters = parseFilters(
    Object.fromEntries([...searchParams.keys()].map((key) => [key, searchParams.getAll(key)])),
    world,
  )

  return findMatches(matches, filters, undefined).length
}

describe('the links of the theme pages to the search', () => {
  it.each(scopes)('counts what the card says and what the search shows: %o', ({ choice, season }) => {
    const search = matchLinksOf(all, { competition: choice, season })
    const inScope = (season === undefined ? all : all.filter((match) => match.season === season)).map(
      (match) => ({ ...match, goals: [] }) as unknown as PublicMatch,
    )

    for (const { count, goalsAgainst, goalsFor, outcome } of scoreCountsOf(inScope, choice)) {
      const link = search.score(goalsFor, goalsAgainst, outcome)

      expect(link?.count).toBe(count)
      expect(shown(link!.href)).toBe(count)
    }

    const { away, home } = homeAwayOf(inScope, choice)

    expect(search.venue('thuis')?.count ?? 0).toBe(home.played)
    expect(search.venue('uit')?.count ?? 0).toBe(away.played)
    expect(search.cleanSheets()?.count ?? 0).toBe(cleanSheetsOf(inScope, choice).matches.length)

    for (const link of [search.venue('thuis'), search.venue('uit'), search.cleanSheets()]) {
      if (link !== undefined) {
        expect(shown(link.href)).toBe(link.count)
      }
    }
  })

  const cup = 'KNVB Beker'
  // Level scores that a shoot-out decided either way, beside draws without one, and a score
  // that is not level with a shoot-out, as after the second match of a tie over two matches.
  const shootOuts: SearchableMatch[] = [
    made({ goalsAgainst: 2, goalsFor: 2 }),
    made({ competition: cup, goalsAgainst: 2, goalsFor: 2, penaltiesAgainst: 3, penaltiesFor: 4 }),
    made({ competition: cup, goalsAgainst: 2, goalsFor: 2, penaltiesAgainst: 5, penaltiesFor: 4 }),
    made({ competition: cup, goalsAgainst: 2, goalsFor: 2, penaltiesAgainst: 7, penaltiesFor: 6 }),
    made({ competition: cup, goalsAgainst: 0, goalsFor: 0, penaltiesAgainst: 3, penaltiesFor: 5 }),
    made({ goalsAgainst: 1, goalsFor: 2 }),
    made({ competition: cup, goalsAgainst: 1, goalsFor: 2, penaltiesAgainst: 3, penaltiesFor: 4 }),
    made({ competition: 'UEFA Cup', goalsAgainst: 1, goalsFor: 2, penaltiesAgainst: 4, penaltiesFor: 3 }),
  ]

  it.each(scopes)('opens exactly the matches of each score with penalties: %o', ({ choice, season }) => {
    const search = matchLinksOf(shootOuts, { competition: choice, season })
    const inScope = (season === undefined ? shootOuts : shootOuts.filter((match) => match.season === season)).map(
      (match) => ({ ...match, goals: [] }) as unknown as PublicMatch,
    )

    for (const { count, goalsAgainst, goalsFor, outcome } of scoreCountsOf(inScope, choice)) {
      const link = search.score(goalsFor, goalsAgainst, outcome)

      expect(link?.count).toBe(count)
      expect(shown(link!.href, shootOuts)).toBe(count)
    }
  })

  it('says of a level score that was won or lost that it was after penalties', () => {
    const counts = scoreCountsOf(
      shootOuts.map((match) => ({ ...match, goals: [] }) as unknown as PublicMatch),
      'all',
    )
    const scores = withoutIcons(
      renderToStaticMarkup(
        <ScoreCountsView counts={counts} empty="Geen." search={matchLinksOf(shootOuts, { competition: 'all' })} />,
      ),
    )

    expect(scores).toContain(', toon de wedstrijd met 2–2, winst na strafschoppen')
    expect(scores).toContain(', toon de 2 wedstrijden met 2–2, verlies na strafschoppen')
    expect(scores).toContain(', toon de wedstrijd met 2–2, gelijk<')
    expect(scores).toContain('href="/wedstrijden/zoeken?strafschoppen=nee&amp;wij=2&amp;zij=2"')
    expect(scores).toContain('href="/wedstrijden/zoeken?strafschoppen=gewonnen&amp;wij=2&amp;zij=2"')
    expect(scores).not.toContain('met 2–1, winst na strafschoppen')
  })

  it('leaves out a link that finds no match', () => {
    expect(matchLinksOf(all, { competition: 'cup' }).score(9, 9, 'draw')).toBeUndefined()
    // No shoot-out, so no 0–0 was won.
    expect(matchLinksOf(all, { competition: 'all' }).score(0, 0, 'win')).toBeUndefined()
    expect(matchLinksOf(all, { competition: 'cup', season: '2003/04' }).cleanSheets()).toBeUndefined()
  })

  it('puts the season and the competition in the address', () => {
    expect(matchLinksOf(all, { competition: 'league', season: '2003/04' }).cleanSheets()?.href).toBe(
      '/wedstrijden/zoeken?van=2003%2F04&tot=2003%2F04&competitie=eredivisie&competitie=eerste-divisie&zij=0',
    )
    expect(matchLinksOf(all, { competition: 'all' }).cleanSheets()?.href).toBe('/wedstrijden/zoeken?zij=0')
  })

  it('says what you get, with the number', () => {
    expect(showWords({ count: 111, href: '/' }, 'met 0–0')).toBe('Toon de 111 wedstrijden met 0–0')
    expect(showWords({ count: 1, href: '/' }, 'met 0–0')).toBe('Toon de wedstrijd met 0–0')
  })

  it('says all matches or the one match under a card', () => {
    expect(cardLinkWords({ count: 362 }, 'waarin we de nul hielden')).toBe(
      'Alle 362 wedstrijden waarin we de nul hielden',
    )
    expect(cardLinkWords({ count: 1 }, 'uit')).toBe('De wedstrijd uit')
  })

  const played = all.map((match) => ({ ...match, goals: [] }) as unknown as PublicMatch)

  it('links each score, with a name that says where the link goes', () => {
    const search = matchLinksOf(all, { competition: 'all' })
    const counts = scoreCountsOf(played, 'all')
    const scores = withoutIcons(renderToStaticMarkup(<ScoreCountsView counts={counts} empty="Geen." search={search} />))

    expect(scores).toContain('href="/wedstrijden/zoeken?wij=0&amp;zij=0"')
    expect(scores).toContain(', toon de 2 wedstrijden met 0–0')
  })

  it('ends the card Thuis en uit of one season with a link for each side', () => {
    const html = withoutIcons(
      renderToStaticMarkup(
        <HomeAwayCard
          competition="all"
          matches={played}
          search={matchLinksOf(all, { competition: 'all' })}
          surface="default"
        />,
      ),
    )

    expect(html).toMatch(
      /<\/table>.*href="\/wedstrijden\/zoeken\?waar=thuis"[^>]*>(<[^>]+>)*Alle 6 wedstrijden thuis.*href="\/wedstrijden\/zoeken\?waar=uit"[^>]*>(<[^>]+>)*Alle 4 wedstrijden uit/,
    )
  })

  it('has no link under the card Thuis en uit of all seasons', () => {
    const html = renderToStaticMarkup(
      <HomeAwayCard
        competition="all"
        matches={played}
        search={matchLinksOf(all, { competition: 'all' })}
        since="2001/02"
        surface="default"
      />,
    )

    expect(html).not.toContain('/wedstrijden/zoeken')
  })

  const cleanSheets = (since?: string) =>
    withoutIcons(
      renderToStaticMarkup(
        <CleanSheetsCard
          competition="all"
          matches={played}
          search={matchLinksOf(all, { competition: 'all' })}
          since={since}
        />,
      ),
    )

  it('has no link on the card De nul gehouden of a season: its list holds every clean sheet', () => {
    expect(cleanSheets()).toContain('aria-labelledby="de-nul-gehouden"')
    expect(cleanSheets()).not.toContain('/wedstrijden/zoeken')
  })

  it('has over all seasons one paragraph and the link, without a list or a button', () => {
    const html = cleanSheets('2001/02')

    expect(html).toMatch(
      /<p>\d+ keer de nul gehouden in \d+ wedstrijden\. (Geen|\d+) daarvan eindigden? in 0–0\.<\/p><p><a href="\/wedstrijden\/zoeken\?zij=0"/,
    )
    expect(html).not.toContain('hf-match')
    expect(html).not.toContain('<form')
  })
})

describe('the link of a referee to his matches (#1227)', () => {
  const refereed: SearchableMatch[] = [
    made({ goalsAgainst: 0, goalsFor: 2, referee: 'Karin Proefstad' }),
    made({ goalsAgainst: 1, goalsFor: 1, home: false, referee: 'Karin Proefstad', season: '2002/03' }),
    made({ competition: 'KNVB Beker', goalsAgainst: 2, goalsFor: 1, referee: 'Karin Proefstad', season: '2002/03' }),
    made({ competition: 'UEFA Cup', goalsAgainst: 0, goalsFor: 1, home: false, referee: 'Pieter Maquette' }),
    made({ goalsAgainst: 3, goalsFor: 0, referee: null, refereeFamilyName: null }),
  ]
  const refereeWorld = { ...world, referees: refereeNamesOf(refereed) }

  /** The number of matches the search shows for the address of a link. */
  const shownFor = (href: string) => {
    const { searchParams } = new URL(href, 'https://example.test')
    const filters = parseFilters(
      Object.fromEntries([...searchParams.keys()].map((key) => [key, searchParams.getAll(key)])),
      refereeWorld,
    )

    return findMatches(refereed, filters, undefined).length
  }

  it.each(scopes)('counts what the row says and what the search shows: %o', ({ choice, season }) => {
    const search = matchLinksOf(refereed, { competition: choice, season })
    const inScope = (season === undefined ? refereed : refereed.filter((match) => match.season === season)).map(
      (match) => ({ ...match, goals: [] }) as unknown as PublicMatch & { season: string },
    )

    for (const { name, played } of dutchRefereesOf(inScope, choice).rows) {
      const link = search.referee(name)

      expect(link?.count).toBe(played)
      expect(shownFor(link!.href)).toBe(played)
    }
  })

  it('leaves out the link of a referee who has no match in the choice', () => {
    expect(matchLinksOf(refereed, { competition: 'cup' }).referee('Pieter Maquette')).toBeUndefined()
    expect(matchLinksOf(refereed, { competition: 'all', season: '2003/04' }).referee('Karin Proefstad')).toBeUndefined()
    expect(matchLinksOf(refereed, { competition: 'all' }).referee('Bestaat Niet')).toBeUndefined()
  })

  it('puts the referee, the season and the competition in the address', () => {
    expect(matchLinksOf(refereed, { competition: 'league', season: '2002/03' }).referee('Karin Proefstad')?.href).toBe(
      '/wedstrijden/zoeken?scheidsrechter=Karin+Proefstad&van=2002%2F03&tot=2002%2F03&competitie=eredivisie&competitie=eerste-divisie',
    )
  })
})
