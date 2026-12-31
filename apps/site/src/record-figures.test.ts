import { describe, expect, it } from 'vitest'

import {
  assistsKnownEnough,
  figureRows,
  goalkeeperRows,
  hasGoalInvolvement,
  involvementMinGoals,
  knownMinutesOf,
  minutesPerGoalOf,
  minutesPerGoalSentence,
  partlyKnownAssists,
  playingTimeShare,
  rankedPlaces,
  substituteGoalsSentence,
  unknownMinutesNote,
  wholeMinutesPerGoal,
  withRowMatches,
} from './record-figures'
import { recordPlayer, recordPlayers } from './test-record-figures'

describe('the minutes per goal', () => {
  it('divides the minutes by the goals in whole minutes, from one goal on', () => {
    expect(wholeMinutesPerGoal({ goals: 4, minutes: 347 })).toBe(87)
    expect(wholeMinutesPerGoal({ goals: 1, minutes: 90 })).toBe(90)
    expect(wholeMinutesPerGoal({ goals: 0, minutes: 900 })).toBeUndefined()
    expect(wholeMinutesPerGoal({ goals: 2, minutes: 0 })).toBeUndefined()
    // A goal of a match whose minutes nobody knows doesn't count against the other minutes.
    expect(wholeMinutesPerGoal({ goals: 3, goalsInUnknownMinutes: 1, minutes: 180 })).toBe(90)
  })

  it('starts at 3 goals for the table of all the players', () => {
    expect(minutesPerGoalOf({ goals: 2, minutes: 100 })).toBeUndefined()
    expect(minutesPerGoalOf({ goals: 3, minutes: 100 })).toBe(33)
  })

  it('wants the 3 goals in the matches whose minutes we know', () => {
    expect(minutesPerGoalOf({ goals: 3, goalsInUnknownMinutes: 2, minutes: 90 })).toBeUndefined()
  })

  describe('minutesPerGoalSentence', () => {
    const player = (id: number, family: string, goals: number, minutes: number) =>
      recordPlayer(id, `Jan ${family}`, { goals, minutes, personFamilyName: family, personGivenName: 'Jan' })
    const players = [player(1, 'Aal', 20, 900), player(2, 'Bok', 35, 900)]

    it('says which goals and matches it counts, out of all of them', () => {
      expect(minutesPerGoalSentence({ known: 33, played: 45, players }, 82)).toBe(
        'Minuten per doelpunt telt 55 van de 82 doelpunten, uit 33 van de 45 wedstrijden.',
      )
    })

    it('says nothing when every match has a record and no goal is missing', () => {
      expect(minutesPerGoalSentence({ known: 31, played: 31, players }, 55)).toBeUndefined()
    })

    it('says that a match is missing from the minutes', () => {
      const unknown = players.map((one) => ({ ...one, unknownMinutes: [7] }))

      expect(minutesPerGoalSentence({ known: 31, played: 31, players: unknown }, 55)).toBe(
        'Van 1 wedstrijd kennen we niet alle minuten. Die tellen niet mee.',
      )
    })

    it('leaves a goal of a match whose minutes we do not know out of the goals it counts', () => {
      const one = { ...players[0]!, goalsInUnknownMinutes: 1, unknownMinutes: [7] }

      expect(minutesPerGoalSentence({ known: 31, played: 31, players: [one, players[1]!] }, 55)).toBe(
        'Minuten per doelpunt telt 54 van de 55 doelpunten, uit 31 van de 31 wedstrijden. Van 1 wedstrijd kennen we niet alle minuten. Die tellen niet mee.',
      )
    })

    it('says it when every match has a record but a goal is still missing', () => {
      expect(minutesPerGoalSentence({ known: 31, played: 31, players }, 60)).toBe(
        'Minuten per doelpunt telt 55 van de 60 doelpunten, uit 31 van de 31 wedstrijden.',
      )
    })
  })
})

describe('the goals and the assists together', () => {
  const player = (id: number, family: string, goals: number, assists: number, penalties = 0) =>
    recordPlayer(id, `Jan ${family}`, {
      assists,
      goals,
      matches: 10,
      penalties,
      personFamilyName: family,
      personGivenName: 'Jan',
    })
  const rows = (players: Parameters<typeof rankedPlaces>[0]) =>
    rankedPlaces(players, 'goalInvolvement', false).rows.map((row) => ({
      goals: row.goals,
      place: row.position,
      second: row.second,
      surnames: row.players.map((one) => one.surname),
      third: row.third,
    }))

  it('counts the goals and the assists of a player, once each, and leaves out a player with neither', () => {
    expect(rows([player(1, 'Alleendoel', 3, 0), player(2, 'Alleenassist', 0, 2), player(3, 'Niets', 0, 0)])).toEqual([
      { goals: 3, place: 1, second: 0, surnames: ['Alleendoel'], third: 3 },
      { goals: 0, place: 2, second: 2, surnames: ['Alleenassist'], third: 2 },
    ])
    expect(rankedPlaces([player(3, 'Niets', 0, 0)], 'goalInvolvement', false).total).toBe(0)
  })

  it('puts the player with the most goals first at the same total, then the surname', () => {
    expect(
      rows([player(1, 'Aal', 1, 4), player(2, 'Bok', 3, 2), player(3, 'Cel', 1, 4), player(4, 'Dom', 5, 0)]),
    ).toEqual([
      { goals: 5, place: 1, second: 0, surnames: ['Dom'], third: 5 },
      { goals: 3, place: 2, second: 2, surnames: ['Bok'], third: 5 },
      { goals: 1, place: 3, second: 4, surnames: ['Aal', 'Cel'], third: 5 },
    ])
  })

  it('lets only players with the same goals and the same assists share a place, and skips the next', () => {
    const ranked = rows([
      player(1, 'Aal', 2, 2),
      player(2, 'Bok', 2, 2),
      player(3, 'Cel', 1, 3),
      player(4, 'Dom', 1, 1),
    ])

    expect(ranked.map((row) => [row.place, row.surnames])).toEqual([
      [1, ['Aal', 'Bok']],
      [3, ['Cel']],
      [4, ['Dom']],
    ])
  })

  it('does not count an own goal, which the figures of the records leave out of the goals', () => {
    // `goals` is "scored without own goals" in `PlayerRecordStats`, so a player's total is only
    // what he scored and gave.
    expect(rows([player(1, 'Aal', 1, 1)])).toEqual([{ goals: 1, place: 1, second: 1, surnames: ['Aal'], third: 2 }])
  })

  it('knows no assists or total without a line-up: the place of the goals and a row of their own (#2847)', () => {
    const withoutLineUp = (id: number, family: string) =>
      recordPlayer(id, `Jan ${family}`, { goals: 2, matches: 0, personFamilyName: family, personGivenName: 'Jan' })

    expect(
      rows([player(1, 'Aal', 2, 0), withoutLineUp(2, 'Bok'), player(3, 'Cel', 2, 0), player(4, 'Dom', 1, 1)]),
    ).toEqual([
      { goals: 2, place: 1, second: 0, surnames: ['Aal', 'Cel'], third: 2 },
      { goals: 2, place: 1, second: undefined, surnames: ['Bok'], third: undefined },
      { goals: 1, place: 4, second: 1, surnames: ['Dom'], third: 2 },
    ])
  })

  describe('hasGoalInvolvement', () => {
    /** A season with `goals` goals of our players, `assists` of them with an assist. */
    const season = (goals: number, assists: number, known = 20, played = 38) => ({
      known,
      played,
      players: [player(1, 'Aal', goals, 0), player(2, 'Bok', 0, assists)],
    })

    it('needs at least 70% of the goals with an assist: just under does not, exactly 70% does', () => {
      expect(hasGoalInvolvement(season(30, 20))).toBe(false)
      expect(hasGoalInvolvement(season(30, 21))).toBe(true)
      expect(hasGoalInvolvement(season(30, 30))).toBe(true)
    })

    it('leaves the penalties out of the goals, since a penalty never has an assist (#2299)', () => {
      /** A season with `goals` goals of our players, `penalties` of them penalties. */
      const withPenalties = (goals: number, penalties: number, assists: number) => ({
        known: 20,
        played: 38,
        players: [player(1, 'Aal', goals, 0, penalties), player(2, 'Bok', 0, assists)],
      })

      // 30 goals with 6 penalties leave 24 that can have an assist: 17 is 70.8%, 16 is 66.7%.
      expect(hasGoalInvolvement(withPenalties(30, 6, 16))).toBe(false)
      expect(hasGoalInvolvement(withPenalties(30, 6, 17))).toBe(true)
      // The same 17 assists with the penalties in the base are 56.7% and do not pass.
      expect(hasGoalInvolvement(withPenalties(30, 0, 17))).toBe(false)
      // Exactly 70%: 14 of 20.
      expect(hasGoalInvolvement(withPenalties(24, 4, 14))).toBe(true)
      expect(hasGoalInvolvement(withPenalties(24, 4, 13))).toBe(false)
    })

    it('leaves a goal with "Geen assist" out of the 70%, but not out of the ten goals (#2300)', () => {
      /** `goals` goals of which `without` are marked "Geen assist", and `assists` assists. */
      const withoutAssist = (goals: number, without: number, assists: number) => ({
        known: 20,
        played: 38,
        players: [{ ...player(1, 'Aal', goals, 0), goalsWithoutAssist: without }, player(2, 'Bok', 0, assists)],
      })

      // 24 goals can have an assist: 17 is 70.8%, 16 is 66.7%.
      expect(hasGoalInvolvement(withoutAssist(30, 6, 17))).toBe(true)
      expect(hasGoalInvolvement(withoutAssist(30, 6, 16))).toBe(false)
      // Ten goals, of which only five can have an assist.
      expect(hasGoalInvolvement(withoutAssist(10, 5, 4))).toBe(true)
      expect(hasGoalInvolvement(withoutAssist(9, 5, 4))).toBe(false)
    })

    it('needs at least ten goals without penalties: nine does not, ten does (#2299)', () => {
      const withPenalties = (goals: number, penalties: number) => ({
        known: 20,
        played: 38,
        players: [player(1, 'Aal', goals, 0, penalties), player(2, 'Bok', 0, goals)],
      })

      expect(hasGoalInvolvement(withPenalties(12, 3))).toBe(false)
      expect(hasGoalInvolvement(withPenalties(13, 3))).toBe(true)
    })

    it('needs at least ten goals of our players: just under does not, exactly ten does', () => {
      expect(involvementMinGoals).toBe(10)
      expect(hasGoalInvolvement(season(9, 9))).toBe(false)
      expect(hasGoalInvolvement(season(10, 7))).toBe(true)
    })

    it('needs the records to cover the season: under half of the played matches is not enough', () => {
      expect(hasGoalInvolvement(season(30, 30, 18, 38))).toBe(false)
      expect(hasGoalInvolvement(season(30, 30, 19, 38))).toBe(true)
      expect(hasGoalInvolvement(season(30, 30, 0, 0))).toBe(false)
    })
  })
})

describe('rankedPlaces', () => {
  it('gives each player of a top five of assists a row of their own, and keeps one row for a place in the short list (#2722)', () => {
    const player = (id: number, family: string) =>
      recordPlayer(id, `Test ${family}`, { assists: 2, personFamilyName: family, personGivenName: 'Test' })
    const players = [player(1, 'Aal'), player(2, 'Bok')]
    const rows = (top: boolean) =>
      rankedPlaces(players, 'assists', top).rows.map((row) => [row.position, row.players.length])

    expect(rows(true)).toEqual([
      [1, 1],
      [1, 1],
    ])
    expect(rows(false)).toEqual([[1, 2]])
  })

  it('ranks the substitutes who scored, the most first, and leaves out the players who did not', () => {
    const { rows, total } = rankedPlaces(recordPlayers, 'substituteGoals', false)

    expect(total).toBe(1)
    expect(rows).toEqual([expect.objectContaining({ goals: 2, position: 1 })])
    expect(rows[0]?.players.map((player) => player.surname)).toEqual(['Bank'])
  })

  it('gives each substitute who scored a row of their own, also on a shared place, so that each row opens', () => {
    const player = (id: number, given: string, family: string, substituteGoals: number) =>
      recordPlayer(id, `${given} ${family}`, { personFamilyName: family, personGivenName: given, substituteGoals })
    const { rows } = rankedPlaces(
      [player(1, 'Tom', 'Aal', 1), player(2, 'Bas', 'Bok', 1), player(3, 'Jan', 'Cel', 2)],
      'substituteGoals',
      true,
    )

    expect(rows.map((row) => [row.position, row.goals, row.players.map(({ surname }) => surname)])).toEqual([
      [1, 2, ['Cel']],
      [2, 1, ['Aal']],
      [2, 1, ['Bok']],
    ])
  })

  it('puts the matches under each substitute, with the name of the list for a screen reader', () => {
    const { rows } = rankedPlaces(recordPlayers, 'substituteGoals', true)
    const [row] = withRowMatches(
      rows,
      (playerId) => [
        {
          date: '2026-08-01',
          dateText: '1 aug 2026',
          goals: [],
          goalsAgainst: 0,
          goalsFor: 2,
          home: true,
          id: playerId,
          opponent: 'Testclub',
        },
      ],
      { did: 'als invaller scoorde' },
    )

    expect(row!.players[0].matchesCaption).toBe('De wedstrijden waarin Jan Bank als invaller scoorde')
    expect(row!.players[0].matches).toEqual([expect.objectContaining({ id: 3 })])
  })

  it('says in the sentence over the card how many of our goals the substitutes scored', () => {
    const scorer = (id: number, substituteGoals: number) => recordPlayer(id, `Speler ${id}`, { substituteGoals })
    const sentence = (goalsFor: number, ...goals: number[]) =>
      substituteGoalsSentence({ goalsFor, players: goals.map((count, index) => scorer(index, count)) })

    expect(sentence(45, 3, 0, 8)).toBe('Invallers maakten 11 van de 45 doelpunten.')
    expect(sentence(45, 1)).toBe('Invallers maakten 1 van de 45 doelpunten.')
    expect(sentence(1, 1)).toBe('Invallers maakten het enige doelpunt.')
  })

  it('ranks the whole matches, the times a player went off and the times he came on, each from the most down', () => {
    const places = (figure: 'substituted' | 'substitutedOff' | 'wholeMatches') =>
      rankedPlaces(recordPlayers, figure, false).rows.map((row) => [
        row.position,
        row.goals,
        row.players.map((player) => player.surname),
      ])

    // Mees and Vos share the first place, so Oyen is third.
    expect(places('wholeMatches')).toEqual([
      [1, 9, ['Mees', 'Vos']],
      [3, 6, ['Oyen']],
    ])
    expect(places('substitutedOff')).toEqual([
      [1, 4, ['Oyen']],
      [2, 1, ['Mees']],
    ])
    // The times he came on are `substitutions` of the player.
    expect(places('substituted')).toEqual([
      [1, 6, ['Bank']],
      [2, 2, ['Oyen']],
    ])
  })

  it('ranks the cards on the yellow and the red together, and splits a shared place by its yellow and red', () => {
    const player = (id: number, given: string, family: string, values: Parameters<typeof recordPlayer>[2]) =>
      recordPlayer(id, `${given} ${family}`, { personFamilyName: family, personGivenName: given, ...values })
    const { rows, total } = rankedPlaces(
      [
        player(1, 'Tom', 'Aal', { yellowCards: 3 }),
        player(2, 'Bas', 'Bok', { redCards: 1, yellowCards: 2 }),
        player(3, 'Cor', 'Dam', { redCards: 1 }),
        player(4, 'Dirk', 'Eik', { yellowCards: 1 }),
        player(5, 'Evert', 'Fok', { redCards: 1 }),
        player(6, 'Frits', 'Gans', { assists: 2 }),
      ],
      'cards',
      true,
    )

    expect(total).toBe(5)
    expect(rows.map((row) => [row.position, row.goals, row.second, row.players.map((one) => one.surname)])).toEqual([
      // Aal (only yellow) and Bok (two yellow cards and a red one) share the first place with
      // three cards each, but not their split, so each has a row.
      [1, 3, 0, ['Aal']],
      [1, 2, 1, ['Bok']],
      // Dam and Fok (only red) share a row; Eik has the same total with a yellow card.
      [3, 0, 1, ['Dam', 'Fok']],
      [3, 1, 0, ['Eik']],
    ])
  })

  it('puts players with the same figure on one place, as one row, in the order of their names, and the next place after them', () => {
    const { rows, total } = rankedPlaces(recordPlayers, 'assists', false)

    expect(total).toBe(3)
    expect(rows).toMatchObject([
      {
        goals: 4,
        players: [
          { givenName: 'Jan', surname: 'Bank' },
          { givenName: 'Sander', surname: 'Vos' },
        ],
        position: 1,
      },
      { goals: 2, players: [{ givenName: 'Luca', surname: 'Oyen' }], position: 3 },
    ])
  })

  it('leaves out a player with none of the figure, for the assists of a player who never gave one and for a player of the bench', () => {
    const names = rankedPlaces(recordPlayers, 'assists', false).rows.flatMap((row) => row.players.map((p) => p.surname))

    expect(names).not.toContain('Mees')
    expect(names).not.toContain('Reserve')
    expect(rankedPlaces(recordPlayers, 'minutes', false).total).toBe(4)
  })

  it('orders the minutes from the most down, and equal minutes by name', () => {
    const { rows } = rankedPlaces(recordPlayers, 'minutes', false)

    expect(rows.map((row) => [row.position, row.goals, row.players.map((player) => player.surname)])).toEqual([
      [1, 930, ['Oyen']],
      [2, 900, ['Mees', 'Vos']],
      [4, 120, ['Bank']],
    ])
  })

  it('cuts the list as every top five, leaves a group on the edge of five out, and says how many there are', () => {
    const many = Array.from({ length: 9 }, (_nothing, index) =>
      recordPlayer(index + 1, `Speler ${index + 1}`, { assists: index < 2 ? 3 : index < 7 ? 2 : 1 }),
    )
    const top = rankedPlaces(many, 'assists', true)

    // Two with 3 (place 1), five with 2 (place 3), two with 1 (place 8): the third place holds
    // five players, too many to name, so they are left to a sentence.
    // A top five of assists has a row for each player, which opens (#2722).
    expect(top.rows.map((row) => row.position)).toEqual([1, 1])
    expect(top.left.map((row) => row.position)).toEqual([3, 3, 3, 3, 3])
    expect(top.total).toBe(9)
    expect(rankedPlaces(many, 'assists', false).rows).toHaveLength(3)
  })

  it('shows the parts of a person, and the whole name in the given name when no name was kept', () => {
    const { rows } = rankedPlaces([recordPlayer(9, 'Zonder Persoon', { assists: 1 })], 'assists', false)

    expect(rows[0]?.players[0]).toEqual({ givenName: 'Zonder Persoon', id: 9, surname: '' })
    expect(rankedPlaces(recordPlayers, 'minutes', false).rows[0]?.players[0]).toEqual({
      givenName: 'Luca',
      id: 1,
      surname: 'Oyen',
    })
  })

  it('gives nothing without players', () => {
    expect(rankedPlaces([], 'minutes', true)).toEqual({ left: [], rows: [], total: 0 })
  })
})

describe('playingTimeShare', () => {
  it('writes 100% for every minute, and one decimal with a comma for less (#1998)', () => {
    expect(playingTimeShare(3060, 3060)).toBe('100%')
    expect(playingTimeShare(2677.5, 3060)).toBe('87,5%')
    expect(playingTimeShare(1530, 3060)).toBe('50,0%')
    expect(playingTimeShare(1, 3060)).toBe('0,0%')
  })

  it('keeps a share that rounds up to 100 below it', () => {
    expect(playingTimeShare(3059, 3060)).toBe('99,9%')
  })
})

describe('figureRows', () => {
  it('gives a row for every player who played, the most minutes first and then by name', () => {
    expect(figureRows(recordPlayers, true).map((row) => row.surname)).toEqual(['Oyen', 'Mees', 'Vos', 'Bank'])
  })

  it('has the figures of the table, and counts a yellow-red card as a yellow and a red card', () => {
    const rows = figureRows(recordPlayers, true)

    expect(rows.find((row) => row.surname === 'Oyen')).toMatchObject({
      assists: 2,
      goals: 5,
      minutes: 930,
      red: 0,
      started: 10,
      substituted: 2,
      substitutedOff: 4,
      yellow: 3,
    })
    // Vos has one yellow card, one yellow-red card and one red card.
    expect(rows.find((row) => row.surname === 'Vos')).toMatchObject({ red: 2, yellow: 2 })
    // Reserve stayed on the bench: the sentence under the table names them.
    expect(rows.find((row) => row.surname === 'Reserve')).toBeUndefined()
  })
})

describe('goalkeeperRows', () => {
  it('has every goalkeeper who played, not one on the bench, the most minutes first and then by family name, with a link where he has a page', () => {
    const keeper = (id: number, given: string, family: string, values: Parameters<typeof recordPlayer>[2]) =>
      recordPlayer(id, `${given} ${family}`, {
        personFamilyName: family,
        personGivenName: given,
        personLine: 'doelman',
        ...values,
      })
    const rows = goalkeeperRows([
      keeper(1, 'Tom', 'Wouda', { matches: 1, minutes: 90 }),
      keeper(2, 'Bas', 'Aal', { cleanSheets: 6, matches: 15, minutes: 1350, personSlug: 'bas-aal' }),
      keeper(3, 'Cor', 'Bok', {}),
      keeper(4, 'Dirk', 'Eik', { matches: 1, minutes: 90 }),
      // A field player with a clean sheet is no goalkeeper, nor is a player without a line.
      recordPlayer(5, 'Evert Fok', { cleanSheets: 3, matches: 5, minutes: 450, personLine: 'verdediger' }),
      recordPlayer(6, 'Frits Gans', { cleanSheets: 2, matches: 3, minutes: 270 }),
    ])

    expect(rows.map((row) => [row.surname, row.matches, row.minutes, row.cleanSheets, row.href])).toEqual([
      ['Aal', 15, 1350, 6, '/spelers/bas-aal'],
      ['Eik', 1, 90, 0, undefined],
      ['Wouda', 1, 90, 0, undefined],
    ])
    // The column of the names sorts on the family name, as the rows stand.
    expect(rows.map((row) => row.sortName)).toEqual(['Aal', 'Eik', 'Wouda'])
  })
})

describe('the limit of the assists of a season (#2609)', () => {
  const counts = { anyAssist: true, assisted: 7, goals: 10, known: 5, played: 10 }

  it('is enough at exactly 70 per cent with half of the matches, and not just under it', () => {
    expect(assistsKnownEnough(counts)).toBe(true)
    expect(assistsKnownEnough({ ...counts, assisted: 69, goals: 100 })).toBe(false)
    expect(assistsKnownEnough({ ...counts, known: 4 })).toBe(false)
    expect(assistsKnownEnough({ ...counts, anyAssist: false, assisted: 0, goals: 0 })).toBe(false)
  })

  const of = (assists: number, goalsWithoutAssist = 0) => ({
    known: 10,
    played: 10,
    players: [recordPlayer(1, 'Jan Aal', { assists, goals: 50, goalsWithoutAssist, penalties: 2 })],
  })

  it('says in one sentence what we know under the limit, over the goals that can have an assist', () => {
    expect(partlyKnownAssists(of(6))).toBe('Van de 48 doelpunten zonder strafschop kennen we er bij 6 de assist.')
    expect(partlyKnownAssists(of(6, 8), { over: '2023/24', wholeOfChoice: true })).toBe(
      'Van de 40 doelpunten die een assist kunnen hebben in 2023/24, alle competities samen, kennen we er bij 6 de assist.',
    )
  })

  it('names the matches with a record when those are under half of the season', () => {
    expect(partlyKnownAssists({ ...of(48), known: 2 })).toBe(
      'Van de 48 doelpunten zonder strafschop in de 2 wedstrijden met wedstrijdgegevens kennen we er bij 48 de assist.',
    )
  })

  it('has no sentence above the limit, and none when we know no assist at all', () => {
    expect(partlyKnownAssists(of(34))).toBeUndefined()
    expect(partlyKnownAssists(of(0))).toBeUndefined()
  })

  it('leaves a nought of assists out of the squad table when the season misses some', () => {
    expect(figureRows(recordPlayers, false).map((row) => row.assists)).toEqual([2, undefined, 4, 4])
  })
})

describe('figureRows with the goals of every match (#2834)', () => {
  const played = recordPlayer(1, 'Jan Speler', { goals: 1, matches: 1, minutes: 90, starts: 1 })
  const scorer = recordPlayer(2, 'Piet Scorer')
  const carded = recordPlayer(3, 'Klaas Kaart', { yellowCards: 1 })
  const bench = recordPlayer(4, 'Henk Bank')
  const everyGoal = new Map([
    [1, 2],
    [2, 1],
  ])
  const rows = figureRows([played, scorer, carded, bench], true, everyGoal)

  it('has a row for who has a goal or a card without a match, and none for the bench', () => {
    expect(rows.map((row) => row.id)).toEqual([1, 3, 2])
    expect(rows.map((row) => row.goals)).toEqual([2, 0, 1])
  })

  it('leaves the minutes, line-ups, substitutions and assists of those out', () => {
    for (const row of rows.slice(1)) {
      expect([row.minutes, row.started, row.substituted, row.substitutedOff, row.assists]).toEqual(
        Array(5).fill(undefined),
      )
    }
  })
})

describe('unknownMinutesNote', () => {
  it('says how many matches are missing, each match once', () => {
    expect(unknownMinutesNote([{ unknownMinutes: [] }])).toBeUndefined()
    expect(unknownMinutesNote([{ unknownMinutes: [1] }, { unknownMinutes: [1] }])).toBe(
      'Van 1 wedstrijd kennen we niet alle minuten. Die tellen niet mee.',
    )
    expect(unknownMinutesNote([{ unknownMinutes: [1] }, { unknownMinutes: [2] }])).toContain('Van 2 wedstrijden')
  })
})

describe('a player whose minutes we know of no match', () => {
  const unknown = recordPlayer(1, 'Jan Aal', {
    matches: 2,
    minutes: 0,
    personLine: 'doelman',
    unknownMinutes: [3, 4],
  })

  it('has no minutes, not nought', () => {
    expect(knownMinutesOf(unknown)).toBeUndefined()
    expect(goalkeeperRows([unknown])[0]?.minutes).toBeUndefined()
    expect(figureRows([unknown], true)[0]?.minutes).toBeUndefined()
  })

  it('keeps the minutes of the other matches', () => {
    expect(knownMinutesOf({ matches: 3, minutes: 90, unknownMinutes: [3, 4] })).toBe(90)
  })
})
