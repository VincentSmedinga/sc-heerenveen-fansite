import type { SearchableMatch } from '@fansite/db/match-search'
import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { AllMatch } from './matches'

import { allTimeScorersOf } from './all-time-players'
import { AttendanceRecordsCard, RecordsCard } from './AllSeasonsCards'
import { AllTimeScorersCard } from './AllTimePlayersCards'
import { participantsText, QuizResult } from './app/fans/fantest/QuizResult'
import { placeFigure as fjouwerPlace } from './app/fans/fjouwer/PointsCards'
import { countLines } from './app/fans/game-card-data'
import { CrowdCard } from './app/fans/prognose/PointsCards'
import { validate as validateArticle } from './beheer/article-form'
import { describeClubMerge } from './beheer/club-merge'
import { plural } from './beheer/plural'
import { validateQuiz } from './beheer/quiz-form'
import { showWords } from './cijfers-search'
import { pointsText } from './fans/fjouwer-form'
import { placeFigure as prognosePlace } from './fans/prediction-ranking'
import { matchesText, ratingsLine } from './fans/season-ratings'
import { choosersText } from './FjouwerCrowdCard'
import { GoalsPerLineCard } from './GoalGroupsCards'
import { matchCount, parseFilters, tallyLine, viewOf } from './match-search'
import { questionsOf } from './match-search-start'
import { supportersText } from './MatchRatingsCard'
import { MatchSearchFilters } from './MatchSearchViews'
import { CleanSheetsCard, GoalsPerQuarterCard, ScoreCountsView } from './MatchViews'
import { crowdProps } from './PredictionCrowdCard'
import { scoreCell } from './table-values'

// Every count from 1.000 has a point between the thousands, also with four digits, wherever
// the site writes it (#1760). Each test gives a place such a number. Every club, match and
// season is made up.

/** What a visitor reads of some markup. */
const textOf = (element: Parameters<typeof renderToStaticMarkup>[0]) =>
  renderToStaticMarkup(element)
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')

/** 1.001 goalless home matches against one made-up club abroad, one on each day. */
const many: SearchableMatch[] = Array.from({ length: 1001 }, (_, index) => ({
  afterNinetyAgainst: null,
  afterNinetyFor: null,
  clubCountry: 'DE',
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
  id: index + 1,
  kickoffAt: null,
  matchDate: new Date(Date.UTC(2001, 0, 1 + index)).toISOString().slice(0, 10),
  note: null,
  opponent: 'Testdorp FC',
  penaltiesAgainst: null,
  penaltiesFor: null,
  round: `Speelronde ${index + 1}`,
  season: '2001/02',
  stadium: null,
  status: 'played',
}))

describe('the figures of the matches', () => {
  it('writes the goals for and against of a table with a point, and sorts them as a number', () => {
    expect(scoreCell(1892, 1817)).toEqual({ sortValue: 75, text: '1.892–1.817' })
  })

  it('writes the number of matches in a link to the search, and in the line of a tally', () => {
    expect(showWords({ count: 1134, href: '/' }, 'met 0–0')).toBe('Toon de 1.134 wedstrijden met 0–0')
    expect(matchCount(1000)).toBe('1.000 wedstrijden')
    expect(tallyLine({ drawn: 1001, goalsAgainst: 1817, goalsFor: 1892, lost: 1002, won: 1100 })).toBe(
      '1.100 gewonnen · 1.001 gelijk · 1.002 verloren · doelpunten 1.892–1.817',
    )
  })

  it('writes the counts behind the choices of the filters, of a club and of the clubs', () => {
    const world = {
      clubs: [{ name: 'Testdorp FC', slug: 'testdorp-fc' }],
      countries: ['DE'],
      seasons: ['2001/02'],
    }
    const filters = parseFilters({}, world)
    const html = renderToStaticMarkup(
      <MatchSearchFilters
        allClubs={1200}
        filters={filters}
        seasons={world.seasons}
        view={viewOf(many, filters, undefined, world)}
      />,
    )

    expect(html).toContain('<span class="hf-meta hf-checkbox-group-count">1.001</span>')
    expect(html).toContain('Testdorp FC (1.001)')
    expect(html).toContain('1.200 clubs, op naam.')
    expect(html).not.toContain('>1001<')
    // The value of a choice in the form is not a count.
    expect(html).not.toMatch(/value="\d\.\d{3}"/u)
  })

  it('writes the figures of the questions at the start of the search', () => {
    const figures = questionsOf(many, '2001/02').map(({ figure }) => figure)

    expect(figures).toContain('1.001')
  })

  it('writes the times we kept a clean sheet, the matches and the link under the card', () => {
    const html = textOf(
      <CleanSheetsCard
        competition="all"
        count={1}
        matches={many as unknown as PublicMatch[]}
        now={new Date('2026-11-30T12:00:00Z')}
        search={{
          biggestWins: () => undefined,
          cleanSheets: () => ({ count: 1001, href: '/' }),
          score: () => undefined,
          venue: () => undefined,
        }}
        since="2001/02"
      />,
    )

    expect(html).toContain('1.001 keer de nul gehouden in 1.001 wedstrijden')
    expect(html).toContain('Toon de 1.001 wedstrijden')
  })

  it('writes the counts of the scores in the headers, the cells and the ring', () => {
    const html = renderToStaticMarkup(
      <ScoreCountsView
        counts={[{ count: 1200, goalsAgainst: 0, goalsFor: 1, outcome: 'win' }]}
        empty="Geen."
        goals={{ against: 1817, for: 1892 }}
      />,
    )

    expect(html).toContain('Winst 1.200×')
    expect(html).toContain('Winst, 1.200 keer')
    expect(html).toContain('>1.200×<')
    expect(html).toContain('Doelpunten: 1.892 gemaakt, 1.817 tegen.')
    expect(html).toContain('>1.892–1.817<')
    expect(html).toContain('hf-donut-chart-total">1.200<')
  })

  it('writes the goals under the card with the goals per line', () => {
    const html = textOf(
      <GoalsPerLineCard
        competition="all"
        competitions={['Eredivisie']}
        groups={{ counted: 1500, groups: [{ goals: 1500, key: 'aanvaller', name: 'Aanvallers' }], total: 2259 }}
      />,
    )

    expect(html).toContain('1.500 van de 2.259 doelpunten')
    expect(html).toContain('Aanvallers 1.500')
  })
})

describe('the figures of the cards over all seasons', () => {
  const all = (change: (index: number) => Partial<PublicMatch>) =>
    many.map((match, index) => ({ ...match, goals: [], ...change(index) })) as unknown as AllMatch[]

  it('writes the shoot-outs of the records', () => {
    const matches = all(() => ({ goalsAgainst: 1, goalsFor: 1, penaltiesAgainst: 3, penaltiesFor: 4 }))
    const html = textOf(
      <RecordsCard competition="all" matches={matches} now={new Date('2026-11-30T12:00:00Z')} since="2001/02" />,
    )

    expect(html).toContain('1.001 keer, 1.001 gewonnen')
  })

  it('writes the home matches and the average of the crowds', () => {
    const html = textOf(
      <AttendanceRecordsCard competition="all" matches={all(() => ({ attendance: 20000 }))} since="2001/02" />,
    )

    expect(html).toContain('Gemiddeld 20.000 toeschouwers per thuiswedstrijd, in 1.001 wedstrijden')
  })

  it('writes the goals after the 80th minute', () => {
    const goal = { minute: 85, ours: true, ownGoal: false, penalty: false, stoppageMinutes: null }
    const matches = all(() => ({ goals: [goal] as unknown as PublicMatch['goals'], goalsFor: 1 }))
    const html = textOf(<GoalsPerQuarterCard competition="all" matches={matches} since="2001/02" />)

    expect(html).toContain('Na de 80e minuut: 1.001 voor, 0 tegen')
  })

  it('writes the matches of which we know the scorers, under the list of all seasons', () => {
    const matches = all(() => ({ goalsFor: 1 })) as unknown as Parameters<typeof allTimeScorersOf>[0]
    const html = textOf(
      <AllTimeScorersCard competition="all" matches={matches} scorers={allTimeScorersOf(matches, 'all', new Map())} />,
    )

    expect(html).toContain('0 van de 1.001 gespeelde wedstrijden')
  })
})

describe('the figures of the games of the fans', () => {
  it('writes the number of fans, ratings, matches and points', () => {
    expect(choosersText(1200)).toBe('1.200 fans kozen hun vier')
    expect(supportersText(1200)).toBe('1.200 fans gaven cijfers')
    expect(ratingsLine(1200)).toBe('Gemiddelde van 1.200 cijfers')
    expect(matchesText(1200)).toBe('1.200 wedstrijden')
    expect(countLines(1200, 'voorspelde al', 'voorspelden al')).toEqual(['1.200 fans voorspelden al.'])
    expect(participantsText(1200)).toBe('1.200 deelnemers')
    expect(pointsText(1200)).toBe('1.200')
    expect(pointsText(-1200)).toBe('−1.200')
  })

  it('writes how many fans predicted a match', () => {
    const props = crowdProps({
      crowd: { count: 1200 } as Parameters<typeof crowdProps>[0]['crowd'],
      reveal: true,
    })

    expect(props.children).toBe('1.200 fans voorspelden deze wedstrijd.')
  })

  it('writes how many take part beside a place in a ranking', () => {
    expect(prognosePlace({ counted: 1200, matchCount: 1, rows: [] }, 1, 'in de stand').note).toBe(
      'niet in de stand, 1.200 doen mee in de stand',
    )
    expect(fjouwerPlace({ counted: 1200, places: new Map([[1, { place: 2, points: 3 }]]) } as never, 1)?.note).toBe(
      'van 1.200 bij deze wedstrijd',
    )
  })

  it('writes how many took part in a quiz', () => {
    const html = textOf(
      <QuizResult
        quiz={{
          averageTenths: 55,
          month: 1,
          participants: 1200,
          questions: [],
          recent: { allRight: 1100, closingText: '', count: 1200, intro: '' },
          year: 2026,
        }}
      />,
    )

    expect(html).toContain('1.200')
    expect(html).toContain('1.100')
  })

  it('writes how everybody did with a prediction', () => {
    const html = textOf(<CrowdCard figures={{ average: 3.5, count: 3000, exact: 1001, outcome: 2002 }} />)

    expect(html).toContain('1.001 fans hadden de eindstand precies goed.')
    expect(html).toContain('2.002 fans hadden de uitslag goed.')
    expect(html).toContain('van 3.000 voorspellingen')
  })
})

describe('the counts of the admin', () => {
  it('writes a count with its noun', () => {
    expect(plural(1, 'gat', 'gaten')).toBe('1 gat')
    expect(plural(1419, 'gat', 'gaten')).toBe('1.419 gaten')
  })

  it('writes the length of a text that is too long', () => {
    const errors = validateArticle({
      adres: 'testadres',
      auteur: 'de redactie',
      intro: 'a'.repeat(1001),
      tekst: '',
      titel: 'a'.repeat(1002),
    })

    expect(errors.titel).toContain('nu zijn het er 1.002.')
    expect(errors.intro).toContain('nu zijn het er 1.001.')
  })

  it('writes the limit and the length of a text of a quiz that is too long', () => {
    const errors = validateQuiz({ intro: 'a'.repeat(2500), slottekst: '', vragen: [] }, false)

    expect(errors['intro']).toMatch(/nu zijn het er 2\.500\./u)
  })

  it('writes what moved in a merge of two clubs', () => {
    const club = { id: 1, name: 'Testclub', slug: 'testclub', wikidataId: null, wikipediaPage: null }
    const line = describeClubMerge({
      groundsLeft: [],
      groundsMoved: 1,
      itemClubs: 1200,
      kept: club,
      leagueResults: 1400,
      matches: 1100,
      names: [],
      other: { ...club, id: 2 },
      pages: [],
      periodsLeft: false,
      periodsMoved: 0,
      since: undefined,
      standings: 1300,
    } as unknown as Parameters<typeof describeClubMerge>[0])

    expect(line).toContain('Verhuisd: 1.100 wedstrijden')
    expect(line).toContain('1.200 koppen, 1.300 regels van de stand, 1.400 uitslagen')
    // The ids of the clubs are no counts.
    expect(line).toContain('club 1 (')
  })
})
