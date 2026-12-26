import type { PublicMatch } from '@fansite/db/queries'

import { describe, expect, it } from 'vitest'

import { competitionQuery, competitionWords, countsFor, parseCompetition } from './competition'
import {
  choiceFor,
  cleanSheetsOf,
  competitionNames,
  competitionOptionsOf,
  extremesOf,
  goalsPerQuarter,
  homeAwayOf,
  leagueResultsOf,
  matchFlowOf,
  scorersCoverage,
  streaksOf,
  topScorersOf,
} from './matches'

/*
 * The choice between all the matches (the Eredivisie and the KNVB Beker) and the Eredivisie
 * alone, for each helper the cards use: with a season that has a cup tie and one that has none.
 */

const goal = (minute: number, extra: Partial<PublicMatch['goals'][number]> = {}): PublicMatch['goals'][number] => ({
  minute,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: null,
  personFamilyNamePrefix: null,
  personGivenName: null,
  personId: null,
  personSlug: null,
  player: 'Proefman',
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
  ...extra,
})

const played = (
  round: string,
  matchDate: string,
  goalsFor: number,
  goalsAgainst: number,
  extra: Partial<PublicMatch> = {},
): PublicMatch => ({
  afterNinetyAgainst: null,
  afterNinetyFor: null,
  attendance: null,
  competition: 'Eredivisie',
  dataSource: 'wikipedia',
  dateText: null,
  extraTime: false,
  goals: [],
  goalsAgainst,
  goalsFor,
  home: true,
  kickoffAt: new Date(`${matchDate}T14:30:00Z`),
  matchDate,
  neutral: false,
  note: null,
  opponent: `Club ${round}`,
  penaltiesAgainst: null,
  penaltiesFor: null,
  referee: null,
  refereeCountry: null,
  refereeFamilyName: null,
  refereeGivenName: null,
  round,
  stadium: null,
  status: 'played',
  ...extra,
})

const cup = (
  round: string,
  matchDate: string,
  goalsFor: number,
  goalsAgainst: number,
  extra: Partial<PublicMatch> = {},
) => played(round, matchDate, goalsFor, goalsAgainst, { competition: 'KNVB Beker', ...extra })

const playoffs = (
  round: string,
  matchDate: string,
  goalsFor: number,
  goalsAgainst: number,
  extra: Partial<PublicMatch> = {},
) => played(round, matchDate, goalsFor, goalsAgainst, { competition: 'Play-offs Conference League', ...extra })

describe('parseCompetition', () => {
  it('gives all the matches without a parameter, and the Eredivisie for eredivisie', () => {
    expect(parseCompetition(undefined)).toBe('all')
    expect(parseCompetition('eredivisie')).toBe('league')
    expect(parseCompetition('beker')).toBe('cup')
    expect(parseCompetition('europa')).toBe('europe')
  })

  it.each([
    '',
    'Eredivisie',
    'EREDIVISIE',
    'alle',
    'alle-wedstrijden',
    'Beker',
    'europe',
    'EUROPA',
    ' eredivisie',
    'eredivisie ',
  ])('gives nothing for %j, so the page is "niet gevonden"', (value) => {
    expect(parseCompetition(value)).toBeUndefined()
  })

  it('counts the Johan Cruijff Schaal for the choice Beker, and says so (#1282)', () => {
    expect(countsFor('Johan Cruijff Schaal', 'cup')).toBe(true)
    expect(countsFor('Johan Cruijff Schaal', 'league')).toBe(false)
    expect(countsFor('Johan Cruijff Schaal', 'europe')).toBe(false)
    expect(competitionWords('cup', [])).toBe('de KNVB Beker en de Johan Cruijff Schaal')
    expect(competitionWords('league', [])).toBe('de Eredivisie')
    expect(competitionWords('league', ['Eerste divisie', 'KNVB Beker'])).toBe('de Eerste divisie')
    expect(competitionWords('league', ['Eerste divisie', 'Eredivisie'])).toBe('de competitie')
    expect(competitionWords('all', ['Eerste divisie'])).toBe('alle competities')
  })

  it('reads play-offs as the choice Play-offs, and europa as Europa', () => {
    expect(parseCompetition('play-offs')).toBe('playoffs')
    expect(parseCompetition('europa')).toBe('europe')
  })

  it.each(['playoffs', 'Play-offs'])('gives nothing for %j, so the page is "niet gevonden"', (value) => {
    expect(parseCompetition(value)).toBeUndefined()
  })

  it('gives nothing for a value given twice, also when both are right', () => {
    expect(parseCompetition(['eredivisie', 'eredivisie'])).toBeUndefined()
    expect(parseCompetition(['eredivisie'])).toBeUndefined()
  })
})

describe('competitionQuery', () => {
  it('is nothing for all the matches, which have no parameter, and the parameter for the Eredivisie', () => {
    expect(competitionQuery('all')).toBe('')
    expect(competitionQuery('league')).toBe('?competitie=eredivisie')
    expect(competitionQuery('playoffs')).toBe('?competitie=play-offs')
  })
})

describe('competitionOptionsOf and competitionNames', () => {
  const league = played('Speelronde 1', '2026-08-01', 1, 0)

  it('offers the cup only for a tie that was played and has a score', () => {
    expect(competitionOptionsOf([league])).toEqual([])
    expect(competitionOptionsOf([league, cup('Tweede ronde', '2026-09-23', 1, 0)])).toEqual(['all', 'league', 'cup'])
    expect(competitionOptionsOf([league, cup('Tweede ronde', '2026-09-23', 1, 0, { status: 'scheduled' })])).toEqual([])
    expect(
      competitionOptionsOf([league, cup('Tweede ronde', '2026-09-23', 1, 0, { goalsAgainst: null, goalsFor: null })]),
    ).toEqual([])
  })

  it('offers Europa for a match of Europe, and the choices in the order of the switch', () => {
    const europa = played('Derde voorronde', '2012-08-02', 4, 0, { competition: 'Europa League' })

    expect(competitionOptionsOf([league, europa])).toEqual(['all', 'league', 'europe'])
    expect(competitionOptionsOf([league, cup('Tweede ronde', '2012-09-23', 1, 0), europa])).toEqual([
      'all',
      'league',
      'cup',
      'europe',
    ])
    expect(
      competitionOptionsOf([
        league,
        cup('Tweede ronde', '2012-09-23', 1, 0),
        playoffs('Halve finale', '2013-05-20', 2, 3),
        europa,
      ]),
    ).toEqual(['all', 'league', 'playoffs', 'cup', 'europe'])
  })

  it('counts the cup for Beker and Europe for Europa, and falls back to all for a value without matches', () => {
    const europa = played('Derde voorronde', '2012-08-02', 4, 0, { competition: 'Europa League' })
    const matches = [league, cup('Tweede ronde', '2012-09-23', 2, 0), europa]

    expect(competitionNames(matches, 'cup')).toBe('de KNVB Beker')
    expect(competitionNames(matches, 'europe')).toBe('de Europa League')
    expect(choiceFor(matches, 'europe')).toBe('europe')
    expect(choiceFor([league, cup('Tweede ronde', '2012-09-23', 2, 0)], 'europe')).toBe('all')
  })

  it('offers Play-offs for a match of the play-offs that was played, and not for one that was not', () => {
    expect(competitionOptionsOf([league, playoffs('Halve finale', '2027-05-20', 2, 3)])).toEqual([
      'all',
      'league',
      'playoffs',
    ])
    expect(
      competitionOptionsOf([league, playoffs('Halve finale', '2027-05-20', 2, 3, { status: 'scheduled' })]),
    ).toEqual([])
  })

  it('names the play-offs, and not the cup, when only the play-offs were played', () => {
    const matches = [league, playoffs('Halve finale', '2027-05-20', 2, 3)]

    expect(competitionNames(matches, 'all')).toBe('de Eredivisie en de play-offs')
    expect(competitionNames(matches, 'league')).toBe('de Eredivisie')
  })

  it('names the Eredivisie, the cup and the play-offs when all three were played', () => {
    const matches = [league, cup('Tweede ronde', '2026-09-23', 1, 0), playoffs('Halve finale', '2027-05-20', 2, 3)]

    expect(competitionNames(matches, 'all')).toBe('de Eredivisie, de KNVB Beker en de play-offs')
    expect(competitionNames(matches, 'league')).toBe('de Eredivisie')
  })

  it('names the play-offs for the Europa League as the play-offs, since a season has the one or the other', () => {
    const matches = [
      league,
      playoffs('Eerste ronde, wedstrijd 1/2', '2013-05-16', 0, 1, { competition: 'Play-offs Europa League' }),
    ]

    expect(competitionOptionsOf(matches)).toContain('playoffs')
    expect(competitionOptionsOf(matches)).not.toContain('europe')
    expect(competitionNames(matches, 'all')).toBe('de Eredivisie en de play-offs')
    expect(competitionNames(matches, 'league')).toBe('de Eredivisie')
    expect(competitionNames(matches, 'playoffs')).toBe('de play-offs')
  })

  it('counts the nacompetitie with the play-offs and with all, and not with the league (#1804)', () => {
    const first = played('Wedstrijd 1', '1992-08-15', 1, 0, { competition: 'Eerste divisie' })
    const decider = playoffs('Groep A, wedstrijd 1/4', '1993-05-27', 3, 1, { competition: 'Nacompetitie' })
    const matches = [first, decider]

    expect(competitionOptionsOf(matches)).toEqual(['all', 'league', 'playoffs'])
    expect(countsFor('Nacompetitie', 'playoffs')).toBe(true)
    expect(countsFor('Nacompetitie', 'all')).toBe(true)
    expect(countsFor('Nacompetitie', 'league')).toBe(false)
    expect(countsFor('Nacompetitie', 'europe')).toBe(false)
    expect(competitionNames(matches, 'all')).toBe('de Eerste divisie en de play-offs')
    expect(competitionNames(matches, 'playoffs')).toBe('de play-offs')
    expect(competitionNames(matches, 'league')).toBe('de Eerste divisie')
  })

  it('offers Beker for a Johan Cruijff Schaal, and names it with the cup (#1282)', () => {
    const schaal = played('Finale', '2013-07-27', 1, 2, { competition: 'Johan Cruijff Schaal' })
    const matches = [league, cup('Tweede ronde', '2012-09-23', 1, 0), schaal]

    expect(competitionOptionsOf([league, schaal])).toEqual(['all', 'league', 'cup'])
    expect(competitionNames(matches, 'cup')).toBe('de KNVB Beker en de Johan Cruijff Schaal')
  })

  it('counts a match of the Europa League that was played, and names it', () => {
    const europa = played('Derde voorronde, wedstrijd 1/2', '2012-08-02', 4, 0, { competition: 'Europa League' })

    expect(competitionOptionsOf([league, europa])).toContain('europe')
    expect(competitionNames([league, europa], 'all')).toBe('de Eredivisie en de Europa League')
    expect(competitionNames([league, europa], 'league')).toBe('de Eredivisie')
  })

  it('names the competitions of the old matches, in the order of the cards', () => {
    const uefa = played('Eerste ronde', '2004-09-16', 2, 0, { competition: 'UEFA Cup' })
    const intertoto = played('Eerste ronde', '1996-06-22', 1, 1, { competition: 'Intertoto Cup' })
    const matches = [league, cup('Tweede ronde', '1995-09-23', 1, 0), uefa, intertoto]

    expect(competitionNames(matches, 'all')).toBe('de Eredivisie, de KNVB Beker, de UEFA Cup en de Intertoto Cup')
    expect(competitionNames(matches, 'league')).toBe('de Eredivisie')
  })

  it('names the Eerste divisie and not the Eredivisie in a season played there', () => {
    const eerste = played('Wedstrijd 1', '1992-08-15', 2, 1, { competition: 'Eerste divisie' })
    const matches = [eerste, cup('Tweede ronde', '1992-09-23', 1, 0)]

    expect(competitionNames(matches, 'all')).toBe('de Eerste divisie en de KNVB Beker')
  })

  it('names the play-offs of the UEFA Cup as the play-offs', () => {
    const matches = [league, playoffs('Halve finale', '2006-05-20', 1, 0, { competition: 'Play-offs UEFA Cup' })]

    expect(competitionNames(matches, 'all')).toBe('de Eredivisie en de play-offs')
  })

  it('counts the Eerste divisie as the league in the seasons played there', () => {
    const eerste = played('Wedstrijd 1', '1992-08-15', 2, 1, { competition: 'Eerste divisie' })

    expect(competitionOptionsOf([eerste, cup('Tweede ronde', '1992-09-23', 1, 0)])).toEqual(['all', 'league', 'cup'])
    expect(competitionOptionsOf([cup('Tweede ronde', '1992-09-23', 1, 0)])).toEqual([])
    expect(competitionNames([eerste], 'league')).toBe('de Eerste divisie')
  })

  it('counts a choice without a match of its competition as all matches', () => {
    const eerste = played('Wedstrijd 1', '1992-08-15', 2, 1, { competition: 'Eerste divisie' })

    // The Eerste divisie is the league in the seasons played there.
    expect(choiceFor([eerste], 'league')).toBe('league')
    expect(choiceFor([eerste], 'cup')).toBe('all')
    expect(choiceFor([eerste], 'all')).toBe('all')
    expect(choiceFor([league, eerste], 'league')).toBe('league')
    // A season that has Eredivisie matches keeps the choice, also before one is played.
    expect(choiceFor([played('Speelronde 2', '2026-08-08', 0, 0, { status: 'scheduled' })], 'league')).toBe('league')
  })

  it('names the cup only when it is counted and was played', () => {
    const matches = [league, cup('Tweede ronde', '2026-09-23', 1, 0)]

    expect(competitionNames(matches, 'all')).toBe('de Eredivisie en de KNVB Beker')
    expect(competitionNames(matches, 'league')).toBe('de Eredivisie')
    expect(competitionNames([league], 'all')).toBe('de Eredivisie')
  })
})

describe('a match of the play-offs in the numbers', () => {
  const season = [played('Speelronde 1', '2026-08-01', 2, 0), played('Speelronde 2', '2026-08-08', 1, 0)]
  const lost = playoffs('Halve finale', '2027-05-20', 2, 3, { goals: [goal(54), goal(77), goal(46, { ours: false })] })
  const matches = [...season, lost]

  it('counts for all the matches, like the cup, and for nothing in the Eredivisie alone', () => {
    expect(streaksOf(matches, 'all').played).toBe(3)
    expect(streaksOf(matches, 'league').played).toBe(2)
    expect(leagueResultsOf(matches)).toEqual(['W', 'W'])
  })

  it('leaves the home and away record of the Eredivisie as it was', () => {
    expect(homeAwayOf(matches, 'league')).toEqual(homeAwayOf(season, 'league'))
  })

  it('leaves the top scorers of the Eredivisie as they were', () => {
    expect(topScorersOf(matches, 'league')).toEqual(topScorersOf(season, 'league'))
  })

  it('has the goals of the match in the top scorers for all the matches', () => {
    expect(topScorersOf(matches, 'all')[0]).toMatchObject({ goals: 2 })
  })
})

describe('streaksOf with the choice', () => {
  const season = [played('Speelronde 1', '2026-08-01', 2, 0), played('Speelronde 2', '2026-08-08', 1, 0)]
  const lost = cup('Tweede ronde', '2026-08-15', 0, 3)
  const longest = (matches: PublicMatch[], choice: 'all' | 'league', label: string) =>
    streaksOf(matches, choice).streaks.find((streak) => streak.label === label)

  it('counts a lost cup tie as the end of a streak for all the matches, and not for the Eredivisie', () => {
    const matches = [...season, lost, played('Speelronde 3', '2026-08-22', 1, 0)]

    expect(longest(matches, 'league', 'Ongeslagen')).toMatchObject({ current: 3, longest: 3 })
    expect(longest(matches, 'all', 'Ongeslagen')).toMatchObject({ current: 1, longest: 2 })
    expect(streaksOf(matches, 'all').played).toBe(4)
    expect(streaksOf(matches, 'league').played).toBe(3)
  })

  it('counts the score after extra time: a win after extra time is a win', () => {
    const matches = [...season, cup('Tweede ronde', '2026-08-15', 2, 1, { extraTime: true })]

    expect(longest(matches, 'all', 'Gewonnen')).toMatchObject({ current: 3, longest: 3 })
  })

  it('follows a shoot-out: a cup tie that is level after extra time is won or lost on penalties', () => {
    const afterShootOut = (penaltiesFor: number, penaltiesAgainst: number) => [
      ...season,
      cup('Tweede ronde', '2026-08-15', 1, 1, { extraTime: true, penaltiesAgainst, penaltiesFor }),
      played('Speelronde 3', '2026-08-22', 1, 0),
    ]
    const lostOnPenalties = afterShootOut(3, 5)
    const wonOnPenalties = afterShootOut(5, 3)

    expect(longest(lostOnPenalties, 'all', 'Ongeslagen')).toMatchObject({ current: 1, longest: 2 })
    expect(longest(lostOnPenalties, 'all', 'Gewonnen')).toMatchObject({ current: 1, longest: 2 })
    expect(longest(lostOnPenalties, 'all', 'Verloren')).toMatchObject({ current: 0, longest: 1 })
    expect(streaksOf(lostOnPenalties, 'all').last.map(({ result }) => result)).toEqual(['W', 'W', 'V', 'W'])
    expect(longest(wonOnPenalties, 'all', 'Ongeslagen')).toMatchObject({ current: 4, longest: 4 })
    expect(longest(wonOnPenalties, 'all', 'Gewonnen')).toMatchObject({ current: 4, longest: 4 })
    expect(longest(wonOnPenalties, 'all', 'Zonder winst')).toMatchObject({ current: 0, longest: 0 })
    expect(streaksOf(wonOnPenalties, 'all').last.map(({ result }) => result)).toEqual(['W', 'W', 'W', 'W'])
  })

  it('counts nothing for a cup tie that is not played or has no score', () => {
    const matches = [
      ...season,
      cup('Tweede ronde', '2026-08-15', 0, 3, { status: 'scheduled' }),
      cup('Derde ronde', '2026-08-16', 0, 3, { goalsAgainst: null, goalsFor: null }),
    ]

    expect(streaksOf(matches, 'all')).toEqual(streaksOf(season, 'all'))
  })

  it('is the same for both choices in a season without a cup tie', () => {
    expect(streaksOf(season, 'all')).toEqual(streaksOf(season, 'league'))
  })

  it('counts the Eredivisie alone when no choice is given, as before', () => {
    expect(streaksOf([...season, lost])).toEqual(streaksOf(season, 'league'))
  })
})

describe('homeAwayOf with the choice', () => {
  const league = [
    played('Speelronde 1', '2026-08-01', 2, 0),
    played('Speelronde 2', '2026-08-08', 0, 1, { home: false }),
  ]
  const beker = cup('Tweede ronde', '2026-09-23', 3, 0, { home: false })

  it('adds the cup tie to the away matches for all the matches, and says the points are not all league points', () => {
    const all = homeAwayOf([...league, beker], 'all')

    expect(all.away).toMatchObject({ goalsFor: 3, lost: 1, played: 2, won: 1 })
    expect(all.total.played).toBe(3)
    expect(all.leagueOnly).toBe(false)
  })

  it('leaves the cup tie out for the Eredivisie, and then all counted matches are league matches', () => {
    const only = homeAwayOf([...league, beker], 'league')

    expect(only.total.played).toBe(2)
    expect(only.leagueOnly).toBe(true)
  })

  it('is league only for all the matches in a season without a cup tie, and with no match at all', () => {
    expect(homeAwayOf(league, 'all').leagueOnly).toBe(true)
    expect(homeAwayOf([], 'all').leagueOnly).toBe(true)
  })

  it('counts the score after extra time and the result of a shoot-out', () => {
    const shootOut = (penaltiesFor: number, penaltiesAgainst: number) =>
      cup('Derde ronde', '2026-10-28', 1, 1, { extraTime: true, penaltiesAgainst, penaltiesFor })

    expect(homeAwayOf([shootOut(4, 3)], 'all').total).toMatchObject({ drawn: 0, goalsFor: 1, lost: 0, won: 1 })
    expect(homeAwayOf([shootOut(3, 4)], 'all').total).toMatchObject({ drawn: 0, goalsFor: 1, lost: 1, won: 0 })
  })
})

describe('extremesOf with the choice', () => {
  const league = [played('Speelronde 1', '2026-08-01', 2, 0)]
  const beker = cup('Tweede ronde', '2026-09-23', 6, 0, { goals: [goal(3), goal(100)] })

  it('finds the biggest win in the cup for all the matches, and in the Eredivisie for that choice', () => {
    expect(extremesOf([...league, beker], 'all').biggestWin?.round).toBe('Tweede ronde')
    expect(extremesOf([...league, beker], 'league').biggestWin?.round).toBe('Speelronde 1')
    expect(extremesOf([...league, beker], 'all').played).toBe(2)
    expect(extremesOf([...league, beker], 'league').played).toBe(1)
  })

  it('takes the earliest goal from the cup but never a goal in extra time', () => {
    const { earliestGoal, latestGoal } = extremesOf([...league, beker], 'all')

    expect(earliestGoal?.goal.minute).toBe(3)
    expect(latestGoal?.goal.minute).toBe(3)
  })
})

describe('goalsPerQuarter with the choice', () => {
  const league = played('Speelronde 1', '2026-08-01', 1, 0, { goals: [goal(10)] })
  const beker = cup('Tweede ronde', '2026-09-23', 3, 1, {
    extraTime: true,
    goals: [goal(20), goal(100), goal(110), goal(30, { ours: false })],
  })

  it('counts the cup tie for all the matches and not for the Eredivisie', () => {
    expect(goalsPerQuarter([league, beker], 'all')).toMatchObject({
      conceded: [0, 1, 0, 0, 0, 0],
      known: 2,
      played: 2,
      scored: [1, 1, 0, 0, 0, 0],
    })
    expect(goalsPerQuarter([league, beker], 'league')).toMatchObject({
      known: 1,
      played: 1,
      scored: [1, 0, 0, 0, 0, 0],
    })
  })

  it('leaves the goals in extra time out and says there was extra time, only when the cup tie counts', () => {
    expect(goalsPerQuarter([league, beker], 'all').extraTime).toBe(true)
    expect(goalsPerQuarter([league, beker], 'league').extraTime).toBe(false)
  })

  it('counts the matches as before when no choice is given', () => {
    expect(goalsPerQuarter([league, beker])).toEqual(goalsPerQuarter([league, beker], 'all'))
  })
})

describe('cleanSheetsOf with the choice', () => {
  const league = [played('Speelronde 1', '2026-08-01', 1, 0), played('Speelronde 2', '2026-08-08', 1, 2)]
  const beker = cup('Tweede ronde', '2026-09-23', 0, 0, { extraTime: true, penaltiesAgainst: 2, penaltiesFor: 4 })

  it('counts the cup tie for all the matches, a 0-0 after extra time being a clean sheet whatever the shoot-out says', () => {
    const all = cleanSheetsOf([...league, beker], 'all')

    expect(all.played).toBe(3)
    expect(all.matches.map((item) => item.round)).toEqual(['Tweede ronde', 'Speelronde 1'])
  })

  it('leaves the cup tie out for the Eredivisie', () => {
    const only = cleanSheetsOf([...league, beker], 'league')

    expect(only.played).toBe(2)
    expect(only.matches.map((item) => item.round)).toEqual(['Speelronde 1'])
  })
})

describe('topScorersOf and scorersCoverage with the choice', () => {
  const league = played('Speelronde 1', '2026-08-01', 1, 0, { goals: [goal(10, { player: 'Proefman' })] })
  const beker = cup('Tweede ronde', '2026-09-23', 3, 0, {
    extraTime: true,
    goals: [goal(20, { player: 'Kopie' }), goal(100, { player: 'Kopie' }), goal(110, { player: 'Proefman' })],
  })
  const goalsOf = (matches: PublicMatch[], choice: 'all' | 'league') =>
    topScorersOf(matches, choice).map(({ goals, player }) => [player, goals])

  it('counts a goal in the cup for all the matches, extra time included', () => {
    expect(goalsOf([league, beker], 'all')).toEqual([
      ['Kopie', 2],
      ['Proefman', 2],
    ])
  })

  it('counts the Eredivisie alone for that choice', () => {
    expect(goalsOf([league, beker], 'league')).toEqual([['Proefman', 1]])
  })

  it('counts the matches the list is based on with the choice', () => {
    const missing = cup('Derde ronde', '2026-10-28', 2, 0)

    expect(scorersCoverage([league, beker, missing], 'all')).toEqual({ known: 2, played: 3 })
    expect(scorersCoverage([league, beker, missing], 'league')).toEqual({ known: 1, played: 1 })
  })
})

describe('the cards that do not follow the choice', () => {
  const league = [
    played('Speelronde 1', '2026-08-01', 2, 0, { goals: [goal(5), goal(50)] }),
    played('Speelronde 2', '2026-08-08', 0, 1, { goals: [goal(30, { ours: false })] }),
  ]
  const beker = cup('Tweede ronde', '2026-09-23', 4, 0, { goals: [goal(5), goal(8), goal(12), goal(70)] })

  it('keeps the season on the Eredivisie', () => {
    expect(leagueResultsOf([...league, beker])).toEqual(leagueResultsOf(league))
  })
})

describe('how the matches go', () => {
  it('counts the matches of the choice', () => {
    const matches = [
      played('Speelronde 1', '2026-08-01', 2, 0, { goals: [goal(5), goal(50)] }),
      cup('Tweede ronde', '2026-09-23', 4, 0, { goals: [goal(5), goal(8), goal(12), goal(70)] }),
    ]

    expect(matchFlowOf(matches)).toMatchObject({ known: 2, played: 2 })
    expect(matchFlowOf(matches, 3, 'league')).toMatchObject({ known: 1, leagueOnly: true, played: 1 })
    expect(matchFlowOf(matches, 3, 'cup')).toMatchObject({ known: 1, leagueOnly: false, played: 1 })
    expect(matchFlowOf(matches)).toMatchObject({ leagueOnly: false })
  })
})
