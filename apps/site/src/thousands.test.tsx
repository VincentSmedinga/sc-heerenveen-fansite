import type { SearchableMatch } from '@fansite/db/match-search'
import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { AllMatch } from './matches'

import { allTimeScorersOf } from './all-time-players'
import { AttendanceRecordsCard, RecordsCard } from './AllSeasonsCards'
import { AllTimeScorersCard } from './AllTimePlayersCards'
import { ClubCountryList } from './app/beheer/clubs/kwaliteit/ClubCountryList'
import { QuizForm } from './app/beheer/fantest/QuizForm'
import { PersonWorkList } from './app/beheer/spelers/kwaliteit/personen/snel/PersonWorkList'
import { ContactForm } from './app/contact/ContactForm'
import { participantsText, QuizResult } from './app/fans/fantest/QuizResult'
import { placeFigure as fjouwerPlace } from './app/fans/fjouwer/PointsCards'
import { countLines } from './app/fans/game-card-data'
import { CrowdCard } from './app/fans/prognose/PointsCards'
import { lastMatchNote } from './app/fans/read-game-cards'
import { validate as validateArticle } from './beheer/article-form'
import { describeClubMerge } from './beheer/club-merge'
import { plural } from './beheer/plural'
import { validateQuiz } from './beheer/quiz-form'
import { previewMatchOf } from './beheer/report-preview-match'
import { DataLine, missingData } from './DataLine'
import { pointsText } from './fans/fjouwer-form'
import { placeText, placeFigure as prognosePlace } from './fans/prediction-ranking'
import { predictionSummary } from './fans/prediction-results'
import { ratingSummary } from './fans/rating-data'
import { matchesText, ratingsLine } from './fans/season-ratings'
import { choosersText } from './FjouwerCrowdCard'
import { GoalsPerLineCard } from './GoalGroupsCards'
import { showWords } from './match-links'
import { matchCount, parseFilters, tallyLine, viewOf } from './match-search'
import { onThisDayOf, questionsOf } from './match-search-start'
import { RatingsTable } from './MatchRatingsCard'
import { supportersText } from './MatchRatingsCard'
import { MatchSearchFilters } from './MatchSearchViews'
import { AttendanceCard, CleanSheetsCard, ExtremesCard, GoalsPerQuarterCard, ScoreCountsView } from './MatchViews'
import { clubAttendanceOf } from './opponents'
import { ClubAttendanceCard, LastWinCard } from './OpponentViews'
import { playerKeyFigures } from './player-key-figures'
import { ReportShortCard } from './PlayersTopCards'
import { crowdProps } from './PredictionCrowdCard'
import { RefereesCard } from './RefereesCard'
import { SearchCard } from './SearchViews'
import { allSeasonsKeyFigures } from './statistics-key-figures'
import { scoreCell } from './table-values'
import { reportPlayer } from './test-report-figures'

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
  neutral: false,
  note: null,
  opponent: 'Testdorp FC',
  penaltiesAgainst: null,
  penaltiesFor: null,
  referee: null,
  refereeCountry: null,
  refereeFamilyName: null,
  refereeGivenName: null,
  round: `Speelronde ${index + 1}`,
  season: '2001/02',
  stadium: null,
  status: 'played',
}))

describe('the figures of the matches', () => {
  it('writes the goals for and against of a table with a point, and sorts them as a number', () => {
    expect(scoreCell(1892, 1817)).toEqual({ breaks: true, sortValue: 75, text: '1.892–1.817' })
    expect(scoreCell(999, 12)).toEqual({ sortValue: 987, text: '999–12' })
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
      referees: [],
      seasons: ['2001/02'],
    }
    const filters = parseFilters({}, world)
    const html = renderToStaticMarkup(
      <MatchSearchFilters
        allClubs={1200}
        allReferees={158}
        filters={filters}
        seasons={world.seasons}
        view={viewOf(many, filters, undefined, world)}
      />,
    )

    expect(html).toContain('<span class="hf-meta hf-checkbox-group-count">1.001</span>')
    expect(html).toContain('Testdorp FC (1.001)')
    expect(html).toContain('Duitsland (1.001)')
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
        matches={many as unknown as PublicMatch[]}
        search={{
          cleanSheets: () => ({ count: 1001, href: '/' }),
          referee: () => undefined,
          score: () => undefined,
          venue: () => undefined,
        }}
        since="2001/02"
      />,
    )

    expect(html).toContain('1.001 keer de nul gehouden in 1.001 wedstrijden')
    expect(html).toContain('Alle 1.001 wedstrijden')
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
    expect(html).toContain('Doelpunten: 1.892 voor, 1.817 tegen.')
    expect(html).toContain('>1.892–1.817<')
    expect(html).toMatch(/hf-donut-chart-total" style="[^"]*">1\.200</u)
  })

  it('writes the goals under the card with the goals per line', () => {
    const html = textOf(
      <GoalsPerLineCard
        competition="all"
        competitions={['Eredivisie']}
        groups={{ counted: 1500, groups: [{ goals: 1500, key: 'aanvaller', name: 'Aanvallers' }], total: 2259 }}
      />,
    )

    expect(html).toContain('Van 759 van de 2.259 doelpunten kennen we de linie van de doelpuntenmaker niet.')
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

    expect(html).toContain('Gemiddeld 20.000 toeschouwers per thuiswedstrijd, over 1.001 wedstrijden.')
  })

  it('writes the goals after the 80th minute', () => {
    const goal = { minute: 85, ours: true, ownGoal: false, penalty: false, stoppageMinutes: null }
    const matches = all(() => ({ goals: [goal] as unknown as PublicMatch['goals'], goalsFor: 1 }))
    const html = textOf(<GoalsPerQuarterCard competition="all" matches={matches} since="2001/02" surface="warm" />)

    expect(html).toContain('Na de 80e minuut: 1.001 voor, 0 tegen')
  })

  it('writes the matches of which we know the scorers, under the list of all seasons', () => {
    const matches = all(() => ({ goalsFor: 1 })) as unknown as Parameters<typeof allTimeScorersOf>[0]
    const html = textOf(
      <AllTimeScorersCard competition="all" matches={matches} scorers={allTimeScorersOf(matches, 'all', new Map())} />,
    )

    expect(html).toContain('Van 1.001 van de 1.001 wedstrijden kennen we de doelpuntenmakers niet.')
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
    expect(
      fjouwerPlace({ counted: 1200, places: new Map([[1, { place: 1001, points: 3 }]]) } as never, 1),
    ).toMatchObject({ figure: '1.001e', note: 'van 1.200 bij deze wedstrijd' })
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

describe('more places that write a count', () => {
  const all = (change: (index: number) => Partial<PublicMatch>) =>
    many.map((match, index) => ({ ...match, goals: [], ...change(index) })) as unknown as PublicMatch[]
  const now = new Date('2026-11-30T12:00:00Z')

  it('writes the crowd of the best-visited match', () => {
    const matches = all(() => ({ attendance: 20000 })) as unknown as AllMatch[]
    const html = textOf(<AttendanceRecordsCard competition="all" matches={matches} since="2001/02" />)

    expect(html).toContain('20.000 , tegen Testdorp FC')
  })

  it('writes the matches of which we know the goals, under the extremes', () => {
    const goal = { minute: 12, ours: true, ownGoal: false, penalty: false, stoppageMinutes: null }
    const matches = all((index) => ({
      goals: (index === 0 ? [goal] : []) as unknown as PublicMatch['goals'],
      goalsFor: 1,
    }))
    const html = textOf(<ExtremesCard competition="all" matches={matches} now={now} />)

    expect(html).toContain('Van 1.000 van de 1.001 wedstrijden kennen we het vroegste en laatste doelpunt niet.')
  })

  it('writes the goals in stoppage time', () => {
    const goal = { minute: 90, ours: false, ownGoal: false, penalty: false, stoppageMinutes: 2 }
    const matches = all(() => ({ goals: [goal] as unknown as PublicMatch['goals'], goalsAgainst: 1 }))
    const html = textOf(<GoalsPerQuarterCard competition="all" matches={matches} since="2001/02" surface="warm" />)

    expect(html).toContain('In blessuretijd: 0 voor, 1.001 tegen')
  })

  it('writes the average, the highest crowd and each crowd of the home matches', () => {
    const matches = all(() => ({ attendance: 20000 }))
    const season = textOf(<AttendanceCard competition="all" matches={matches} season="2001/02" />)
    const club = textOf(
      <ClubAttendanceCard
        attendance={clubAttendanceOf(matches as unknown as Parameters<typeof clubAttendanceOf>[0], 'all')}
        choice="all"
        name="Testdorp FC"
      />,
    )

    for (const html of [season, club]) {
      expect(html).toContain('Gemiddeld 20.000 toeschouwers per thuiswedstrijd. Het meest: 20.000 , ')
      expect(html).not.toContain('20000 toeschouwers')
    }
  })

  it('writes the days since the last win', () => {
    const html = renderToStaticMarkup(
      <LastWinCard
        address="/tegenstanders"
        places={{
          all: [{ days: 1500, lastWin: null, name: 'Testdorp FC', slug: null } as never],
          away: [],
          home: [],
        }}
        query=""
      />,
    )

    expect(html).toContain('>1.500<')
  })

  it('writes the most minutes a player could have played', () => {
    const html = textOf(
      <ReportShortCard
        figure="minutes"
        figures={{
          goalsFor: 0,
          known: 34,
          maxMinutes: 3060,
          played: 34,
          players: [reportPlayer(1, 'Een Proef', { minutes: 3000 })],
          seasonHasReports: true,
        }}
        href="/x"
      />,
    )

    expect(html).toContain('Van het maximum van 3.060 minuten')
  })

  it('writes the winner of the ratings of the fans', () => {
    const winner = { appearanceId: null, average: 8, count: 1200, name: 'Proefman', playerId: 1 }
    const html = textOf(<RatingsTable ratings={{ players: [winner], supporters: 1200, winner }} />)

    expect(html).toContain('Gemiddelde van 1.200 cijfers')
    expect(renderToStaticMarkup(<RatingsTable ratings={{ players: [winner], supporters: 1200, winner }} />)).toContain(
      '>1.200<',
    )
  })

  it('writes how many predicted a score, got it right and got the result', () => {
    const props = crowdProps({
      crowd: {
        after: { average: '2–1', exact: 1001, outcome: 1002 },
        count: 1200,
        spread: { other: 0, outcomes: { draws: 1, losses: 1, wins: 1 }, scores: [] },
      } as unknown as Parameters<typeof crowdProps>[0]['crowd'],
      reveal: true,
    })

    expect(props.figures?.map(({ figure }) => figure)).toEqual(['2–1', '1.001', '1.002'])
    expect(props.figures?.[0]?.note).toBe('van 1.200 voorspellingen')
  })

  it('writes the number of referees', () => {
    const rows = [
      {
        drawn: 1,
        givenName: 'Proef',
        lost: 1,
        name: 'Proef Fluiter',
        played: 3,
        position: 1,
        sortName: 'Fluiter',
        surname: 'Fluiter',
        won: 1,
        years: '2001',
      },
    ]
    const html = textOf(<RefereesCard known={3} played={3} rows={rows} surface="soft" top total={1200} />)

    expect(html).toContain('Alle 1.200 scheidsrechters in')
  })

  it('writes a line about the matches that we know', () => {
    expect(textOf(<DataLine missing={[missingData(199, 1200, 'de doelpunten')]} />)).toContain(
      'Van 1.001 van de 1.200 wedstrijden kennen we de doelpunten niet.',
    )
  })

  it('writes the number of results of a search', () => {
    const html = textOf(
      <SearchCard
        formText="proef"
        results={{ count: 20, hasSquad: false, hits: [], now, text: 'proef', total: 1200 }}
      />,
    )

    expect(html).toContain('1.200 resultaten voor')
  })

  it('writes the figures of a player and of all seasons', () => {
    const seasons = [{ assists: 1002, goals: 1001, played: 1200, season: '2001/02' }]
    const player = playerKeyFigures(seasons as unknown as Parameters<typeof playerKeyFigures>[0], 'aanvaller')

    expect(player.map(({ figure }) => figure)).toEqual(['1', '1.200', '1.001', '1.002'])

    const total = { drawn: 1001, goalsAgainst: 1600, goalsFor: 1700, lost: 1002, played: 3103, won: 1100 }
    const allSeasons = allSeasonsKeyFigures(total as never, 'all', '1993/94', ['Eredivisie'])

    expect(allSeasons.map(({ figure }) => figure)).toEqual(['3.103', '1.100–1.001–1.002', '1.700–1.600'])
  })

  it('writes the matches on the day of today, at home and away', () => {
    const onOneDay = many.map((match, index) => ({ ...match, home: index > 0, matchDate: '2001-11-30' }))
    const now = new Date('2026-11-30T12:00:00Z')

    expect(onThisDayOf(onOneDay, now)?.intro).toContain('1.001 keer speelden we')
    expect(onThisDayOf(onOneDay, now)?.intro).toContain('1.000 keer thuis en één keer uit.')
    expect(
      onThisDayOf(
        many.map((match) => ({ ...match, matchDate: '2001-11-30' })),
        now,
      )?.intro,
    ).toContain('Alle 1.001 thuis.')
  })

  it('writes how often we won, under a question at the start of the search', () => {
    const derbies = many.map((match) => ({ ...match, clubSlug: 'sc-cambuur', goalsFor: 1 }))
    const notes = questionsOf(derbies, '2001/02').map((question) => JSON.stringify(question))

    expect(notes.join()).toContain('1.001 keer gewonnen')
  })
})

describe('more figures of the games of the fans', () => {
  it('writes a place, and how many had points in the last match', () => {
    expect(placeText(1001)).toBe('1.001e')
    expect(lastMatchNote(1200)).toBe('van 1.200 in je laatste wedstrijd')
  })

  it('writes what we keep of a supporter', () => {
    expect(predictionSummary(1001, 1200)).toBe('1.001 voorspellingen, 1.200 punten')
    expect(ratingSummary(1001, 1002)).toBe('1.001 cijfers voor 1.002 wedstrijden')
  })
})

describe('more counts of the admin and of the forms', () => {
  const nothing = () => Promise.resolve({} as never)

  it('writes the clubs without a country', () => {
    const html = textOf(
      <ClubCountryList action={nothing} countries={[]} path="/x" rows={[]} totals={{ europe: 1001, total: 1200 }} />,
    )

    expect(html).toContain('Nog 1.200 clubs zonder land, 1.001 van wedstrijden in Europa.')
  })

  it('writes the persons that are left in the quick list', () => {
    const html = textOf(
      <PersonWorkList
        action={nothing}
        countries={{ others: [], ours: [] }}
        fact="linie"
        paths={{ land: '/x', linie: '/y' }}
        rows={[]}
        totals={{ land: 1001, linie: 1200 }}
      />,
    )

    expect(html).toContain('Zonder linie (1.200)')
    expect(html).toContain('Zonder land (1.001)')
    expect(html).toContain('Nog 1.200 personen zonder linie.')
  })

  it('writes the limits of a quiz and of a contact message', () => {
    const quiz = textOf(
      <QuizForm
        action={nothing}
        initial={{ intro: '', slottekst: '', vragen: [] }}
        maxLengths={{ answer: 100, closingText: 2000, intro: 2500, question: 300 }}
        stage="draft"
      />,
    )

    expect(quiz).toContain('hoogstens 2.000 tekens')
    expect(quiz).toContain('hoogstens 2.500 tekens')
    expect(textOf(<ContactForm />)).toContain('Hoogstens 2.000 tekens.')
  })

  it('writes the length of an address, an author and a text that are too long', () => {
    const errors = validateArticle({
      adres: 'a'.repeat(1003),
      auteur: 'a'.repeat(1004),
      intro: 'Een intro.',
      tekst: JSON.stringify({
        content: [{ content: [{ text: 'a'.repeat(20001), type: 'text' }], type: 'paragraph' }],
        type: 'doc',
      }),
      titel: 'Een titel',
    })

    expect(errors.adres).toContain('nu zijn het er 1.003.')
    expect(errors.auteur).toContain('nu zijn het er 1.004.')
    expect(errors.tekst).toContain('hoogstens 20.000 tekens, nu zijn het er 20.001.')
  })

  it('writes the crowd in the preview of a report', () => {
    const match = { attendance: 20000, home: true, opponent: 'Testdorp FC', status: 'played' }
    const preview = previewMatchOf(
      { ...match, competition: 'Eredivisie', matchDate: '2001-01-01', round: '1' } as never,
      new Date('2026-11-30T12:00:00Z'),
      null,
    )

    expect(preview.facts).toContainEqual({ label: 'Toeschouwers', value: '20.000' })
  })
})
