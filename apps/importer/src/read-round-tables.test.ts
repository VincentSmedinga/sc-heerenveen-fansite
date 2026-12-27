import { programmeResultsSeasons } from '@fansite/db/schema'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import type { ReadResult } from './read-wikipedia.ts'

import { checkGoals, checkMatches, checkResults, checkStandings } from './check-wikipedia.ts'
import { matchClubNames, playedWarning } from './league-results.ts'
import { footballBoxPages } from './read-football-box.ts'
import { cupTableSeasons, readCupTables, readProgrammeResults, readProgrammeTables } from './read-round-tables.ts'
import { readStandings } from './read-wikipedia.ts'
import { footballBoxText } from './test-football-box.ts'

const leagueTitle = 'Eredivisie 2007/08 (mannenvoetbal)'
const cupTitle = 'KNVB Beker 2007/08 (mannen)'

function league(change?: (text: string) => string) {
  const read = readLeaguePage(change)

  if (read.kind === 'error') {
    throw new Error(read.message)
  }

  return read
}

function readLeaguePage(change: (text: string) => string = (text) => text) {
  return readProgrammeTables(change(footballBoxText(leagueTitle)), {
    matches: 34,
    season: '2007/08',
    title: leagueTitle,
  })
}

const leagueError = (change: (text: string) => string) => {
  const read = readLeaguePage(change)

  return read.kind === 'error' ? read.message : null
}

const readCupPage = (change: (text: string) => string = (text) => text) =>
  readCupTables(change(footballBoxText(cupTitle)), { matches: 2, title: cupTitle })

function cup(change?: (text: string) => string) {
  const read = readCupPage(change)

  if (read.kind === 'error') {
    throw new Error(read.message)
  }

  return read.matches
}

const cupError = (change: (text: string) => string) => {
  const read = readCupPage(change)

  return read.kind === 'error' ? read.message : null
}

/** The row of a club in a table worked out from results. */
function tallyOf(results: ReadResult[], club: string) {
  const goals = results
    .filter((result) => result.homeClub === club || result.awayClub === club)
    .map((result) =>
      result.homeClub === club ? [result.homeGoals, result.awayGoals] : [result.awayGoals, result.homeGoals],
    )

  return {
    drawn: goals.filter(([ours, theirs]) => ours === theirs).length,
    goalsAgainst: goals.reduce((sum, [, theirs]) => sum + theirs!, 0),
    goalsFor: goals.reduce((sum, [ours]) => sum + ours!, 0),
    lost: goals.filter(([ours, theirs]) => ours! < theirs!).length,
    played: goals.length,
    won: goals.filter(([ours, theirs]) => ours! > theirs!).length,
  }
}

describe('the programme of the Eredivisie 2007/08', () => {
  const read = league()
  const table = readStandings(footballBoxText(leagueTitle))
  const rows = table.kind === 'read' ? table.rows : []
  const named = matchClubNames(read.results, rows)

  it('has our 34 matches, one in each round, 17 at home', () => {
    expect(read.matches).toHaveLength(34)
    expect(checkMatches(read.matches)).toEqual([])
    expect(new Set(read.matches.map((match) => match.round))).toEqual(
      new Set(Array.from({ length: 34 }, (_, index) => `Speelronde ${index + 1}`)),
    )
  })

  it('reads a match with its day in the right year, the stadium and no field the page lacks', () => {
    expect(read.matches[0]).toMatchObject({
      attendance: null,
      competition: 'Eredivisie',
      goals: null,
      goalsAgainst: 0,
      goalsFor: 0,
      home: true,
      kickoffAt: null,
      matchDate: '2007-08-17',
      opponent: 'Willem II',
      opponentPage: 'Willem II (voetbalclub)',
      referee: null,
      round: 'Speelronde 1',
      stadium: 'Abe Lenstra Stadion',
      status: 'played',
    })
    expect(read.matches.find((match) => match.round === 'Speelronde 34')?.matchDate).toMatch(/^2008-04-/u)
  })

  it('keeps the round of a match that was played later, under its second heading', () => {
    // "Inhaal Eredivisie 2007/08 Ronde 17" stands after round 19.
    const late = read.results.filter((result) => result.round === 17)

    expect(late).toHaveLength(9)
    expect(new Set(late.map((result) => result.playedOn)).size).toBeGreaterThan(1)
    expect(read.results.filter((result) => result.round === 28)).toHaveLength(9)
  })

  it('keeps the stadium of VVV-Venlo with its dashes, and reads the clubs of its match', () => {
    const match = read.matches.find((found) => found.opponent === 'VVV-Venlo' && !found.home)

    expect(match?.stadium).toBe('Seacon Stadion - De Koel -')
  })

  it('has the 306 results, nine in every round with all 18 clubs, under the names of the table', () => {
    expect(rows).toHaveLength(18)
    expect(checkStandings(rows, undefined)).toEqual([])
    expect(read.unread).toEqual([])
    expect(named.results).toHaveLength(306)
    expect(named.strangers).toEqual([])
    expect(playedWarning(named.results, rows, named.strangers)).toBeUndefined()
    expect(checkResults(named.results)).toEqual([])
    for (let round = 1; round <= 34; round++) {
      const clubs = named.results
        .filter((result) => result.round === round)
        .flatMap((result) => [result.homeClub, result.awayClub])

      expect(new Set(clubs).size, `round ${round}`).toBe(18)
      expect(clubs, `round ${round}`).toHaveLength(18)
    }
  })

  it('adds up to the final table, with sc Heerenveen fifth after round 34', () => {
    for (const row of rows) {
      const { drawn, goalsAgainst, goalsFor, lost, played, won } = row

      expect(tallyOf(named.results, row.club), row.club).toEqual({
        drawn,
        goalsAgainst,
        goalsFor,
        lost,
        played,
        won,
      })
    }

    // The order of `placePerRoundOf` of the site: points, goal difference, goals for.
    const order = rows
      .map((row) => tallyOf(named.results, row.club))
      .map((tally, index) => ({ ...tally, club: rows[index]!.club, points: 3 * tally.won + tally.drawn }))
      .sort(
        (a, b) =>
          b.points - a.points || b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) || b.goalsFor - a.goalsFor,
      )

    expect(order.findIndex((tally) => tally.club === 'sc Heerenveen')).toBe(4)
  })

  it('gives an error, with the page, when a row of ours or the page has another shape', () => {
    const first = '[[Abe Lenstra Stadion]]\n|0-0'

    expect(leagueError((text) => text.replace(first, '[[Abe Lenstra Stadion]]\n|'))).toBe(
      `the page '${leagueTitle}': Speelronde 1 (Eredivisie) has no result`,
    )
    expect(leagueError((text) => text.replace('|width=100|[[17 augustus]]', '|width=100|'))).toContain(
      'Speelronde 1 (Eredivisie) has a date we do not know',
    )
    expect(leagueError((text) => text.replace(first, `${first}\n|extra`))).toContain('a row we do not know')
    expect(leagueError((text) => text.replace("'''Eredivisie 2007/08 Ronde 2'''", "'''Ronde 2'''"))).toContain(
      'a heading we do not know',
    )
    expect(leagueError((text) => text.replace('== Programma ==', '== Schema =='))).toContain(
      'has no table under Programma',
    )
    expect(
      leagueError((text) =>
        text.replace('[[sc Heerenveen]] - [[Willem II (voetbalclub)|Willem II]]', '[[PSV]] - [[Willem II]]'),
      ),
    ).toContain('it has 33 matches of sc Heerenveen, not 34')
  })

  // Anyone can write such a line on Wikipedia; a pattern that backtracks would hang here.
  it('refuses a long line of attributes without a closing bar at once', () => {
    const line = `|${'a='.repeat(50_000)}`
    const started = Date.now()

    expect(
      leagueError((text) => text.replace('[[Abe Lenstra Stadion]]\n|0-0', `[[Abe Lenstra Stadion]]\n${line}`)),
    ).toContain('a score we do not know')
    expect(Date.now() - started).toBeLessThan(2000)
  })

  it('leaves out a match of other clubs without a score, and names it', () => {
    const changed = league((text) => text.replace('|4-0\n', '|\n'))

    expect(changed.results).toHaveLength(305)
    expect(changed.unread).toEqual(['Ronde 1: AZ - VVV-Venlo has no day or score we know'])
  })
})

describe('the KNVB Beker 2007/08', () => {
  const matches = cup()

  it('has our two matches and none of Jong sc Heerenveen', () => {
    expect(
      matches.map(({ goalsAgainst, goalsFor, home, matchDate, opponent, round }) => [
        round,
        matchDate,
        opponent,
        home,
        goalsFor,
        goalsAgainst,
      ]),
    ).toEqual([
      ['Tweede ronde', '2007-09-26', 'Argon', false, 3, 0],
      ['Derde ronde', '2007-10-31', 'Ajax', false, 1, 3],
    ])
    expect(matches.every((match) => checkGoals(match) === undefined)).toBe(true)
  })

  it('reads the goals with their minutes, and which club each counts for', () => {
    expect(matches[1]?.goals?.map((goal) => [goal.minute, goal.ours, goal.player, goal.playerPage])).toEqual([
      [8, false, 'John Heitinga', 'John Heitinga'],
      [29, false, 'Hedwiges Maduro', 'Hedwiges Maduro'],
      [67, false, 'Klaas-Jan Huntelaar', 'Klaas-Jan Huntelaar'],
      [72, true, 'Michael Bradley', 'Michael Bradley (voetballer)'],
    ])
  })

  it('reads a penalty, an own goal and added time', () => {
    const [argon] = cup((text) =>
      text
        .replace("16' [[Gerald Sibon]] 0-1", "16' [[Gerald Sibon]] ([[Strafschop|pen]]) 0-1")
        .replace("30' [[Miralem Sulejmani]] 0-2", "45+2' [[Miralem Sulejmani]] (e.d.) 0-2"),
    )

    expect(argon?.goals?.slice(0, 2)).toMatchObject([
      { minute: 16, ownGoal: false, penalty: true },
      { minute: 45, ownGoal: true, penalty: false, stoppageMinutes: 2 },
    ])
  })

  it('keeps the match without scorers, with the problem, when a part of the scorers is unknown', () => {
    const [argon] = cup((text) => text.replace("16' [[Gerald Sibon]] 0-1", '[[Gerald Sibon]]'))

    expect(argon?.goals).toBeNull()
    expect(argon?.goalsProblem).toContain('the scorers have a part we do not know')
  })

  it('does not hang on a long part in the scorers or in the clubs', () => {
    const started = Date.now()
    const spaces = `16' x${' '.repeat(100_000)}x`
    const [argon] = cup((text) => text.replace("16' [[Gerald Sibon]] 0-1", spaces))

    expect(argon?.goalsProblem).toContain('the scorers have a part we do not know')
    expect(
      cup((text) => text.replace('[[SV Argon|Argon]] –', `[[SV Argon|Argon]]${' '.repeat(100_000)}–`)),
    ).toHaveLength(2)
    expect(Date.now() - started).toBeLessThan(2000)
  })

  it('gives an error for a row of ours it does not know, and for another number of matches', () => {
    expect(cupError((text) => text.replace('| 0 – 3 (0 – 2)', '| 0 – 3 n.v. (0 – 2)'))).toContain(
      'a row of ours has no result we know',
    )
    expect(
      cupError((text) => text.replace('| 26 september 2007\n| [[SV Argon', '| september\n| [[SV Argon')),
    ).toContain('has a date we do not know')
    expect(cupError((text) => text.replace("– '''[[sc Heerenveen]]'''", "– '''[[Heerenveen]]'''"))).toContain(
      'a row of ours we do not know',
    )
    expect(cupError((text) => text.replace("– '''[[sc Heerenveen]]'''", "– '''[[PSV]]'''"))).toContain(
      'it has 1 matches of sc Heerenveen, not 2',
    )
  })
})

describe('the KNVB Beker 2010/11', () => {
  const title = 'KNVB Beker 2010/11 (mannen)'
  const page = readFileSync(new URL('./fixtures/wikipedia-cup-tables-2010-11.wiki', import.meta.url), 'utf8')
  const read = (change: (text: string) => string = (text) => text) =>
    readCupTables(change(page), { matches: cupTableSeasons['2010/11'] ?? 0, title })
  const matchesOf = (change?: (text: string) => string) => {
    const found = read(change)

    if (found.kind === 'error') {
      throw new Error(found.message)
    }

    return found.matches
  }

  it('is the one season, apart from 2007/08, whose cup page has no templates', () => {
    expect(cupTableSeasons).toEqual({ '2010/11': 2 })
  })

  it('has our two matches, each with the round of the heading of the third level above it', () => {
    expect(
      matchesOf().map(({ goalsAgainst, goalsFor, home, matchDate, opponent, round }) => [
        round,
        matchDate,
        opponent,
        home,
        goalsFor,
        goalsAgainst,
      ]),
    ).toEqual([
      ['Derde ronde', '2010-09-21', 'FC Emmen', false, 3, 1],
      ['Vierde ronde', '2010-11-09', 'NAC Breda', true, 0, 2],
    ])
  })

  it('reads the goals with their minutes, and which club each counts for', () => {
    const [emmen, nac] = matchesOf()

    expect(emmen?.goals?.map((goal) => [goal.minute, goal.ours, goal.player])).toEqual([
      [69, true, 'Viktor Elm'],
      [82, true, 'Bas Dost'],
      [84, false, 'Tjaronn Chery'],
      [86, true, 'Mika Väyrynen'],
    ])
    expect(nac?.goals?.map((goal) => [goal.minute, goal.ours, goal.player])).toEqual([
      [48, false, 'Matthew Amoah'],
      [53, false, 'Robbert Schilder'],
    ])
  })

  it('gives an error, with the page, for another number of matches or a row it does not know', () => {
    expect(read((text) => text.replace("'''[[sc Heerenveen]]'''", "'''[[FC Utrecht]]'''"))).toEqual({
      kind: 'error',
      message: `the page '${title}': it has 1 matches of sc Heerenveen, not 2`,
    })
    expect(read((text) => text.replace('| 1 – 3 (0 – 0)', '| 1 – 3 n.v. (0 – 0)'))).toMatchObject({
      kind: 'error',
      message: expect.stringContaining(`the page '${title}': a row of ours has no result we know`),
    })
  })
})

describe.each(['2008/09', '2009/10'])('the results of the programme of the Eredivisie %s', (season) => {
  const title = `Eredivisie ${season} (mannenvoetbal)`
  const text = footballBoxText(title)
  const read = (changed: string = text) => readProgrammeResults(changed, { matches: 34, season, title })

  function results(changed?: string) {
    const found = read(changed)

    if (found.kind === 'error') {
      throw new Error(found.message)
    }

    return found
  }

  it('has 306 results, nine in each of 34 rounds, that agree with the table, and no match', () => {
    const found = results()
    const table = readStandings(text)

    if (table.kind === 'error') {
      throw new Error(table.message)
    }

    const named = matchClubNames(found.results, table.rows)
    const perRound = Array.from({ length: 34 }, (_, index) => named.results.filter((r) => r.round === index + 1))

    expect(named.results).toHaveLength(306)
    expect(perRound.map((round) => round.length)).toEqual(Array.from({ length: 34 }, () => 9))
    expect(playedWarning(named.results, table.rows, named.strangers)).toBeUndefined()
    expect(checkResults(named.results)).toEqual([])
    expect(found).toMatchObject({ matches: [], unread: [] })
  })

  it('is read by the import as results alone (#2727)', () => {
    expect(programmeResultsSeasons).toContain(season)
    expect(footballBoxPages(season).filter((page) => page.format === 'programme-results')).toMatchObject([{ title }])
  })
})

describe('the results of the programmes of 2008/09 and 2009/10', () => {
  const title = 'Eredivisie 2009/10 (mannenvoetbal)'
  const read = (change: (text: string) => string = (text) => text) =>
    readProgrammeResults(change(footballBoxText(title)), { matches: 34, season: '2009/10', title })

  function results(change?: (text: string) => string) {
    const found = read(change)

    if (found.kind === 'error') {
      throw new Error(found.message)
    }

    return found
  }

  const between = (found: ReturnType<typeof results>, home: string, away: string) =>
    found.results.filter((result) => result.homeClub === home && result.awayClub === away)

  it('has the stopped match as one result, on the day it was finished', () => {
    expect(between(results(), 'Feyenoord', 'Vitesse')).toEqual([
      { awayClub: 'Vitesse', awayGoals: 1, homeClub: 'Feyenoord', homeGoals: 2, playedOn: '2010-03-31', round: 28 },
    ])
  })

  it('counts a match under Inhaalronde for that round, on the day it was played', () => {
    expect(between(results(), 'FC Groningen', 'sc Heerenveen')).toMatchObject([{ playedOn: '2010-01-20', round: 18 }])
  })

  it('takes a club with a capital S or in bold as ours, and needs no stadium', () => {
    const found = results((text) => text.replace('[[sc Heerenveen]] - [[Roda', "'''[[Sc Heerenveen]]''' - [[Roda"))

    expect(between(found, 'sc Heerenveen', 'Roda JC')).toMatchObject([{ awayGoals: 0, homeGoals: 0, round: 1 }])
    expect(found.results).toHaveLength(306)
  })

  it('leaves out a match without a score or a day, and names it', () => {
    const found = results((text) =>
      text.replace('|3-2\n', '|\n').replace("|[[1 augustus]]\n|'''[[Willem", "|[[augustus]]\n|'''[[Willem"),
    )

    expect(found.results).toHaveLength(304)
    expect(found.unread).toEqual([
      'Ronde 1: Heracles Almelo - AZ has no day or score we know',
      'Ronde 1: Willem II - Vitesse has no day or score we know',
    ])
  })

  it('keeps a club the table does not have as the page writes it, with a warning', () => {
    const found = results((text) => text.replace("'''[[Heracles Almelo]]''' - [[AZ", "'''[[Heracles]]''' - [[AZ"))
    const table = readStandings(footballBoxText(title))

    if (table.kind === 'error') {
      throw new Error(table.message)
    }

    const named = matchClubNames(found.results, table.rows)

    expect(named.strangers).toEqual(['Heracles'])
    expect(playedWarning(named.results, table.rows, named.strangers)).toContain('Heracles')
  })

  it('gives an error, with the page, for a heading or a row it does not know, or a lost part', () => {
    const without = read((text) => text.slice(0, text.lastIndexOf('{{NieuweKolom}}')))
    const heading = read((text) => text.replace("Ronde 1'''", "Ronde een'''"))
    const row = read((text) => text.replace('[[sc Heerenveen]] - [[Roda', 'sc Heerenveen - [[Roda'))

    expect(without).toMatchObject({
      kind: 'error',
      message: expect.stringContaining('matches of sc Heerenveen, not 34'),
    })
    expect(heading).toMatchObject({ kind: 'error', message: expect.stringContaining('a heading we do not know') })
    expect(row).toMatchObject({ kind: 'error', message: expect.stringContaining(`the page '${title}': a row`) })
  })
})
