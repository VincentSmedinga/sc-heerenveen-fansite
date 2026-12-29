import { describe, expect, it } from 'vitest'

import type { RecordFigures } from './record-figures'

import { seasonFigureTable } from './player-season-figures'
import { figuresData, noRecords, onlyCardFigures, recordPlayer } from './test-record-figures'

const value = (figure: unknown) => (figure as { value?: number }).value
const rowOf = (figures: RecordFigures, id: number, season: RecordFigures = figures) =>
  seasonFigureTable(figures, season).rows.find((row) => row.id === id)!

/** Ten goals of the season and `assists` of them with an assist, over 10 of 10 matches. */
const season = (assists: number, known = 10, played = 10): RecordFigures => ({
  ...figuresData,
  known,
  played,
  players: [recordPlayer(1, 'Jan Aal', { assists, goals: 10, minutes: 900, personFamilyName: 'Aal' })],
})

describe('the figures per player', () => {
  it('gives the fifteen figures of a player, in the order of the table', () => {
    const table = seasonFigureTable(figuresData, figuresData)
    const oyen = table.rows.find((row) => row.id === 1)!

    expect(Object.keys(oyen.figures)).toHaveLength(15)
    expect(table.rows.map((row) => row.id)).toEqual([1, 5, 2, 3, 4])
    expect(
      Object.fromEntries(Object.entries(oyen.figures).map(([key, figure]) => [key, value(figure) ?? figure])),
    ).toMatchObject({
      assists: 2,
      goals: 5,
      matches: 12,
      minutes: 930,
      redCards: 0,
      starts: 10,
      substitutedOff: 4,
      substituteGoals: 0,
      substitutions: 2,
      wholeMatches: 6,
      yellowCards: 3,
    })
    expect(oyen.givenName).toBe('Luca')
    expect(oyen.surname).toBe('Oyen')
  })

  it('counts a yellow-red card as a yellow and a red card', () => {
    const vos = rowOf(figuresData, 2)

    expect(value(vos.figures.yellowCards)).toBe(2)
    expect(value(vos.figures.redCards)).toBe(2)
  })

  it('gives a substitute his goals, and a player of the bench zeros', () => {
    const bank = rowOf(figuresData, 3)
    const reserve = rowOf(figuresData, 4)

    expect(value(bank.figures.substitutions)).toBe(6)
    expect(value(bank.figures.substituteGoals)).toBe(2)
    expect(value(reserve.figures.matches)).toBe(0)
    expect(value(reserve.figures.minutes)).toBe(0)
    expect(reserve.figures.playingTimeShare).toMatchObject({ status: 'value', text: '0,0%' })
  })

  it('gives the share of the playing time as the cards do, 100% for every minute', () => {
    const full = { ...figuresData, maxMinutes: 930 }

    expect(rowOf(figuresData, 1).figures.playingTimeShare).toMatchObject({ text: '86,1%' })
    expect(rowOf(full, 1).figures.playingTimeShare).toMatchObject({ text: '100%' })
    expect(seasonFigureTable({ ...figuresData, maxMinutes: 0 }, figuresData).rows[0]?.figures.playingTimeShare).toEqual(
      {
        status: 'unknown',
      },
    )
  })

  it('has the clean sheets for a goalkeeper only', () => {
    expect(value(rowOf(figuresData, 5).figures.cleanSheets)).toBe(4)
    expect(value(rowOf(figuresData, 4).figures.cleanSheets)).toBe(0)
    expect(rowOf(figuresData, 1).figures.cleanSheets).toEqual({ status: 'no-keeper' })
  })

  it('has no rows for a season without records', () => {
    expect(seasonFigureTable(noRecords, noRecords).rows).toEqual([])
  })
})

describe('the column Totaal', () => {
  it('is goals plus assists when the assists are complete, with exactly 70 per cent enough', () => {
    const table = seasonFigureTable(season(7), season(7))

    expect(table.columns.goalInvolvement).toEqual({ available: true })
    expect(value(table.rows[0]?.figures.goalInvolvement)).toBe(17)
  })

  it('is missing as a whole just under 70 per cent, with the reason', () => {
    const table = seasonFigureTable(season(6), season(6))

    expect(table.columns.goalInvolvement).toEqual({ available: false, reason: 'de assists zijn niet compleet' })
    expect(table.rows[0]?.figures.goalInvolvement).toEqual({ status: 'unknown' })
  })

  it('follows the whole season and not the chosen competition', () => {
    const league = { ...season(0), players: [recordPlayer(1, 'Jan Aal', { assists: 1, goals: 2, minutes: 90 })] }
    const table = seasonFigureTable(league, season(7))

    expect(table.columns.goalInvolvement).toEqual({ available: true })
    // His 10 goals and 7 assists of the season, not the 2 and 1 of the choice.
    expect(value(table.rows[0]?.figures.goalInvolvement)).toBe(17)
    expect(value(table.rows[0]?.figures.goals)).toBe(2)
    expect(seasonFigureTable(season(7), season(0)).columns.goalInvolvement.available).toBe(false)
  })
})

describe('the column Assists (#2609)', () => {
  const choice = {
    ...season(0),
    players: [recordPlayer(1, 'Jan Aal', { minutes: 90 }), recordPlayer(2, 'Piet Boom', { assists: 2, minutes: 80 })],
  }
  const assists = (whole: RecordFigures) => seasonFigureTable(choice, whole).rows.map((row) => row.figures.assists)

  it('has a nought when the assists of the whole season are known well enough', () => {
    expect(assists(season(7))).toEqual([
      { status: 'value', value: 0 },
      { status: 'value', value: 2 },
    ])
  })

  it('does not know a nought under the limit, and keeps a known number', () => {
    expect(assists(season(6))).toEqual([{ status: 'unknown' }, { status: 'value', value: 2 }])
  })
})

describe('the column Minuten per doelpunt', () => {
  const players = [
    recordPlayer(1, 'Jan Drie', { goals: 3, minutes: 1000, personFamilyName: 'Drie' }),
    recordPlayer(2, 'Jan Twee', { goals: 2, minutes: 500, personFamilyName: 'Twee' }),
    recordPlayer(3, 'Jan Nul', { goals: 0, minutes: 500, personFamilyName: 'Nul' }),
  ]
  const covered = { ...figuresData, known: 5, played: 10, players }

  it('rounds minutes divided by goals to whole minutes, from 3 goals', () => {
    const table = seasonFigureTable(covered, covered)

    expect(table.columns.minutesPerGoal).toEqual({ available: true })
    expect(table.rows.find((row) => row.id === 1)?.figures.minutesPerGoal).toEqual({ status: 'value', value: 333 })
    expect(table.rows.find((row) => row.id === 2)?.figures.minutesPerGoal).toEqual({ status: 'unknown' })
    expect(table.rows.find((row) => row.id === 3)?.figures.minutesPerGoal).toEqual({ status: 'unknown' })
  })

  it('is missing as a whole when the records cover just under half of the matches', () => {
    const thin = { ...covered, known: 4 }
    const table = seasonFigureTable(thin, thin)

    expect(table.columns.minutesPerGoal).toEqual({
      available: false,
      reason: 'de wedstrijdgegevens dekken minder dan de helft van de wedstrijden',
    })
    expect(table.rows.find((row) => row.id === 1)?.figures.minutesPerGoal).toEqual({ status: 'unknown' })
  })
})

describe('a player with only cards of matches without a record (#2730)', () => {
  it('has his cards and no other figure', () => {
    const { figures } = rowOf(onlyCardFigures, 9)

    expect(value(figures.yellowCards)).toBe(2)
    expect(value(figures.redCards)).toBe(0)
    expect(figures.minutes).toEqual({ status: 'unknown' })
    expect(figures.matches).toEqual({ status: 'unknown' })
    expect(figures.goals).toEqual({ status: 'unknown' })
    expect(figures.cleanSheets).toEqual({ status: 'no-keeper' })
  })
})
