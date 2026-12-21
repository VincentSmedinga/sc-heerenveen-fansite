import { describe, expect, it } from 'vitest'

import {
  chosenOf,
  closingText,
  counterText,
  deadlineTag,
  errorMessage,
  gradeField,
  halfAloneMessage,
  halfField,
  nextDayText,
  ownGradeText,
  parseRatings,
  playerLine,
  summaryTitle,
} from './rating'

const players = [
  { appearanceId: 11, name: 'Luca Oyen' },
  { appearanceId: 12, name: 'Pim Keeper' },
  { appearanceId: 13, name: 'Rik Verdediger' },
]

/** The two fields of one player: the whole grade and, with `half`, "+½" on. */
const entry = (grade: unknown, half: unknown = null) => ({ grade, half })

describe('the grades of the form', () => {
  it('reads a whole grade from 3 to 9 for every player, with a half when "+½" is on (issue 1956)', () => {
    const result = parseRatings(
      new Map([
        [11, entry('3')],
        [12, entry(' 7 ', '1')],
        [13, entry('9', '1')],
      ]),
      players,
    )

    expect(result.errors).toBeUndefined()
    expect(result.grades).toEqual(
      new Map([
        [11, 3],
        [12, 7.5],
        [13, 9.5],
      ]),
    )
    expect(result.values).toEqual({
      11: { grade: '3', half: false },
      12: { grade: '7', half: true },
      13: { grade: '9', half: true },
    })
  })

  it('allows a 3 for everybody, without a warning', () => {
    const result = parseRatings(new Map(players.map((player) => [player.appearanceId, entry('3')])), players)

    expect(result.errors).toBeUndefined()
  })

  it('makes a gap of a player without a grade, and keeps the grades of the others', () => {
    const result = parseRatings(
      new Map([
        [11, entry('6', '1')],
        [13, entry('8')],
      ]),
      players,
    )

    expect(result.grades).toBeUndefined()
    expect(result.errors).toEqual({
      12: { field: 'Geef Pim Keeper een cijfer.', summary: 'Geef Pim Keeper een cijfer.' },
    })
    expect(result.values).toEqual({ 11: { grade: '6', half: true }, 13: { grade: '8', half: false } })
  })

  it('makes a gap of "+½" without a whole grade, with its own words, and keeps the "+½"', () => {
    const result = parseRatings(
      new Map([
        [11, entry(null, '1')],
        [12, entry('5')],
        [13, entry('5')],
      ]),
      players,
    )

    expect(result.errors).toEqual({ 11: halfAloneMessage('Luca Oyen') })
    expect(halfAloneMessage('Luca Oyen')).toEqual({
      field: 'Kies ook een heel cijfer voor Luca Oyen. Alleen +½ is geen cijfer.',
      summary: 'Kies ook een heel cijfer voor Luca Oyen.',
    })
    expect(result.values[11]).toEqual({ half: true })
  })

  it.each(['0', '1', '2', '10', '11', '5.5', '7.5', '-1', 'tien', '', '1e1', '07'])(
    'counts the whole grade %j as a gap',
    (grade) => {
      const result = parseRatings(
        new Map([
          [11, entry(grade)],
          [12, entry('5')],
          [13, entry('5')],
        ]),
        players,
      )

      expect(result.errors).toEqual({ 11: errorMessage('Luca Oyen') })
    },
  )

  it.each(['0', '2', 'on', '½', '0.5', ''])('counts the half %j as a gap, also with a whole grade', (half) => {
    const result = parseRatings(
      new Map([
        [11, entry('7', half)],
        [12, entry('5')],
        [13, entry('5')],
      ]),
      players,
    )

    expect(result.errors).toEqual({ 11: errorMessage('Luca Oyen') })
  })

  it('counts anything but text as a gap', () => {
    const result = parseRatings(new Map([[11, entry(new Blob([]))]]), [players[0]!])

    expect(result.errors).toEqual({ 11: errorMessage('Luca Oyen') })
    expect(parseRatings(new Map([[11, entry('7', new Blob([]))]]), [players[0]!]).errors).toEqual({
      11: errorMessage('Luca Oyen'),
    })
  })
})

describe('the grade of a supporter in words and in the form', () => {
  it('writes a half with the sign ½', () => {
    expect(ownGradeText(7)).toBe('7')
    expect(ownGradeText(7.5)).toBe('7½')
    expect(ownGradeText(3)).toBe('3')
    expect(ownGradeText(9.5)).toBe('9½')
  })

  it('splits a stored grade into the whole grade and "+½" for the form', () => {
    expect(chosenOf(7)).toEqual({ grade: '7', half: false })
    expect(chosenOf(9.5)).toEqual({ grade: '9', half: true })
  })
})

describe('the words of the page', () => {
  it('counts the cijfers in the title of the summary', () => {
    expect(summaryTitle(1)).toBe('Nog 1 cijfer')
    expect(summaryTitle(2)).toBe('Nog 2 cijfers')
  })

  it('writes the counter and the name of the field', () => {
    expect(counterText(9, 15)).toBe('Nog 9 van 15 te gaan')
    expect(gradeField(11)).toBe('cijfer-11')
    expect(halfField(11)).toBe('half-11')
  })

  it('gives the line under a player: position, minutes, and goal or assist', () => {
    expect(playerLine({ assist: false, goal: false, minutes: 90, position: 'doelman' })).toBe('Keeper · 90 min')
    expect(playerLine({ assist: true, goal: true, minutes: 63, position: 'aanvaller' })).toBe(
      'Aanvaller · 63 min · doelpunt · assist',
    )
    expect(playerLine({ assist: false, goal: false, minutes: 35, position: null })).toBe('35 min')
  })

  it('writes the moment the window closes in Dutch time, with "om" before the time', () => {
    expect(closingText(new Date('2026-11-26T19:00:00Z'))).toBe('donderdag 26 november om 20:00')
    expect(closingText(new Date('2026-07-02T18:00:00Z'))).toBe('donderdag 2 juli om 20:00')
  })

  it('writes the tag of an open window as the Foarsizzing does', () => {
    const now = new Date('2026-11-22T12:00:00Z')

    expect(deadlineTag(new Date('2026-11-26T19:00:00Z'), now)).toBe('Open tot donderdag 20:00')
  })

  it('names the day of the next match', () => {
    expect(nextDayText({ kickoffAt: new Date('2026-11-28T19:45:00Z'), matchDate: '2026-11-28' })).toBe(
      'zaterdag 28 november',
    )
    expect(nextDayText({ kickoffAt: null, matchDate: '2026-11-28' })).toBe('zaterdag 28 november')
  })

  it('reads the grade of the head coach with those of the players, and makes a gap of him like one of a player', () => {
    const entries = new Map(players.map((player) => [player.appearanceId, entry('5')]))
    const given = parseRatings(entries, players, { ...entry(' 8 ', '1'), name: 'Robin Veldman' })

    expect(given.errors).toBeUndefined()
    expect(given.coachGrade).toBe(8.5)
    expect(given.coachValue).toEqual({ grade: '8', half: true })

    const missing = parseRatings(entries, players, { ...entry(null), name: 'Robin Veldman' })

    expect(missing.grades).toBeUndefined()
    expect(missing.coachError).toEqual(errorMessage('Robin Veldman'))
    expect(missing.values).toEqual({
      11: { grade: '5', half: false },
      12: { grade: '5', half: false },
      13: { grade: '5', half: false },
    })

    const halfAlone = parseRatings(entries, players, { ...entry(null, '1'), name: 'Robin Veldman' })

    expect(halfAlone.coachError).toEqual(halfAloneMessage('Robin Veldman'))
    expect(halfAlone.coachValue).toEqual({ half: true })

    for (const grade of ['0', '10', '11', '5.5', 'tien']) {
      expect(parseRatings(entries, players, { ...entry(grade), name: 'Robin Veldman' }).coachError).toBeDefined()
    }
  })

  it('keeps the grade of the coach when a player has a gap, and asks nothing of a match without a coach', () => {
    const gap = parseRatings(new Map([[11, entry('5')]]), players, { ...entry('9'), name: 'Robin Veldman' })

    expect(gap.errors).toBeDefined()
    expect(gap.coachValue).toEqual({ grade: '9', half: false })
    expect(gap.coachError).toBeUndefined()
    expect(parseRatings(new Map(players.map((p) => [p.appearanceId, entry('5')])), players).coachGrade).toBe(undefined)
  })
})
