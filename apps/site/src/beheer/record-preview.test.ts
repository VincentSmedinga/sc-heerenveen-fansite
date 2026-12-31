import { describe, expect, it } from 'vitest'

import { buildMatchPage } from '#src/match-page'

import { emptyRow, emptySide, noFormation, type RecordSquadPlayer, type RecordValues, type Row } from './record-fields'
import { changedRowOf, previewDataOf, type RecordPreviewMatch } from './record-preview'

const squad: RecordSquadPlayer[] = Array.from({ length: 14 }, (_, index) => ({
  id: index + 1,
  name: `Speler ${index + 1}`,
  searchTerm: `Speler ${index + 1}`,
  shirtNumber: index + 1,
}))
const match: RecordPreviewMatch = {
  afterNinety: null,
  extraTime: false,
  facts: [{ label: 'Competitie', value: 'Eredivisie' }],
  home: true,
  opponent: 'Testdorp FC',
  penalties: null,
}
const player = (fields: Row): Row => ({ ...emptyRow('speler'), ...fields })
const event = (kind: 'doelpunt' | 'kaart' | 'strafschop' | 'wissel', fields: Row): Row => ({
  ...emptyRow(kind),
  ...fields,
})

/** Eleven of ours in the line-up and two on the bench, and three of the opponent. */
const values = (
  overrides: Partial<RecordValues['wij']> = {},
  zij: Partial<RecordValues['zij']> = {},
): RecordValues => ({
  bron: '',
  formatie: { wij: { eigen: '', keuze: '4-3-3' }, zij: noFormation() },
  ruststand: { wij: '', zij: '' },
  status: 'bezig',
  tegenstander: 'ja',
  wij: {
    ...emptySide(),
    speler: squad
      .slice(0, 13)
      .map((one, index) => player({ keuze: String(one.id), rol: index > 10 ? 'bank' : 'basis' })),
    ...overrides,
  },
  zij: {
    ...emptySide(),
    speler: [
      player({ naam: 'Dirk Proefland', rol: 'basis', rugnummer: '1' }),
      player({ naam: 'Frank Dummydijk', rol: 'basis', rugnummer: '9' }),
      player({ naam: 'Ronald Proefveld', rol: 'bank', rugnummer: '12' }),
    ],
    ...zij,
  },
})
const dataOf = (...args: [RecordValues, Parameters<typeof previewDataOf>[3]?]) =>
  previewDataOf(args[0], match, squad, args[1])

describe('the players in the preview', () => {
  it('are the rows that are finished, in the order of the form, ours by the squad and theirs by their name', () => {
    const data = dataOf(values())

    expect(data.players.filter((one) => one.ours).map((one) => one.shirtNumber)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13,
    ])
    expect(data.players.find((one) => !one.ours)?.name).toEqual({ givenName: 'Dirk Proefland', surname: '' })
    expect(data.players.find((one) => one.shirtNumber === 12 && !one.ours)?.starter).toBe(false)
  })

  it('leave out a row that is not finished: no name, no shirt number or no role', () => {
    const data = dataOf(
      values({ speler: [player({ keuze: '' }), player({ keuze: '2', rol: 'basis' }), player({ keuze: 'andere' })] }),
    )

    expect(data.players.filter((one) => one.ours).map((one) => one.shirtNumber)).toEqual([2])
  })

  it('keep a player without a shirt number, also several in a team, and leave out a number that is wrong', () => {
    const data = dataOf(
      values(
        {},
        {
          speler: [
            player({ naam: 'Een', rol: 'basis' }),
            player({ naam: 'Twee', rol: 'basis' }),
            player({ naam: 'Drie', rol: 'basis', rugnummer: '0' }),
            player({ naam: 'Vier', rol: 'bank', rugnummer: 'x' }),
          ],
        },
      ),
    )

    expect(data.players.filter((one) => !one.ours).map((one) => [one.name.givenName, one.shirtNumber])).toEqual([
      ['Een', null],
      ['Twee', null],
    ])
    expect(buildMatchPage(data).pitch.opponent?.players.map((one) => one.shirtNumber)).toEqual([null, null])
  })

  it('give a player of the squad his own number when the field is empty, and none when the squad has none', () => {
    const data = dataOf(values({ speler: [player({ keuze: '3', rol: 'basis' })] }))
    const nobody = previewDataOf(values({ speler: [player({ keuze: '3', rol: 'basis' })] }), match, [
      { id: 3, name: 'Speler 3', searchTerm: 'Speler 3', shirtNumber: null },
    ])

    expect(data.players.filter((one) => one.ours).map((one) => one.shirtNumber)).toEqual([3])
    expect(nobody.players.filter((one) => one.ours).map((one) => one.shirtNumber)).toEqual([null])
  })

  it('give a player of the squad with a number that number, whatever his row holds, as a save does (#1996)', () => {
    const data = dataOf(values({ speler: [player({ keuze: '3', rol: 'basis', rugnummer: '30' })] }))
    const nobody = previewDataOf(values({ speler: [player({ keuze: '3', rol: 'basis', rugnummer: '30' })] }), match, [
      { id: 3, name: 'Speler 3', searchTerm: 'Speler 3', shirtNumber: null },
    ])

    expect(data.players.filter((one) => one.ours).map((one) => one.shirtNumber)).toEqual([3])
    expect(nobody.players.filter((one) => one.ours).map((one) => one.shirtNumber)).toEqual([30])
  })

  it('keep the order the form has, also when it is not the order of the shirt numbers', () => {
    const reversed = values({ speler: values().wij.speler.slice(0, 11).toReversed() })

    expect(buildMatchPage(dataOf(reversed)).pitch.ours.players.map((one) => one.shirtNumber)).toEqual([
      11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1,
    ])
  })

  it('leave out a second player with the same shirt number in a team, so the pitch has one disc for each', () => {
    const data = dataOf(
      values({}, { speler: [player({ naam: 'Een', rugnummer: '7' }), player({ naam: 'Twee', rugnummer: '7' })] }),
    )

    expect(data.players.filter((one) => !one.ours)).toHaveLength(1)
  })
})

describe('the bench in the preview', () => {
  it('has the players on the bench who did not come on, as the page has them', () => {
    const { bench } = buildMatchPage(dataOf(values()))

    // The form of the test has no substitution, so numbers 12 and 13 stay on the bench.
    expect(bench.ours.map((one) => one.shirtNumber)).toEqual([12, 13])
  })
})

describe('the events in the preview', () => {
  const finished = values({
    doelpunt: [event('doelpunt', { minuut: '12', soort: 'gewoon', speler: 'wij-9' })],
    kaart: [event('kaart', { minuut: '30', soort: 'geel', speler: '4' })],
    strafschop: [event('strafschop', { minuut: '55', soort: 'strafschop-gemist', speler: '9' })],
    wissel: [event('wissel', { erin: '12', eruit: '10', minuut: '60' })],
  })

  it('follow the rows that are finished: a goal, a card, a missed penalty and a substitution', () => {
    const data = dataOf(finished)

    expect(data.goals).toHaveLength(1)
    expect(data.cards).toHaveLength(1)
    expect(data.incidents).toHaveLength(1)
    expect(data.substitutions).toEqual([{ inId: 12, minute: 60, outId: 10, stoppageMinutes: null }])
  })

  it('leave out a row that is not finished: a goal without a scorer, a card without a player or a substitution without a player', () => {
    const data = dataOf(
      values({
        doelpunt: [event('doelpunt', { minuut: '12', soort: 'gewoon', speler: '' })],
        kaart: [event('kaart', { minuut: '30', soort: 'geel', speler: '' })],
        wissel: [event('wissel', { erin: '12', eruit: '', minuut: '60' })],
      }),
    )

    expect([data.goals.length, data.cards.length, data.substitutions.length]).toEqual([0, 0, 0])
  })

  it('keep a goal and a yellow card without a minute, with an empty minute', () => {
    const data = dataOf(
      values({
        doelpunt: [event('doelpunt', { minuut: '', soort: 'gewoon', speler: 'wij-9' })],
        kaart: [event('kaart', { minuut: '', soort: 'geel', speler: '3' })],
      }),
    )

    expect(data.goals).toMatchObject([{ minute: null, playerId: 9, stoppageMinutes: null }])
    expect(data.cards).toMatchObject([{ kind: 'geel', minute: null, playerId: 3, stoppageMinutes: null }])
  })

  it('leave out a goal with added time and no minute, and a penalty without one', () => {
    const data = dataOf(
      values({
        doelpunt: [event('doelpunt', { extra: '2', minuut: '', soort: 'gewoon', speler: 'wij-9' })],
        strafschop: [event('strafschop', { minuut: '', soort: 'strafschop-gemist', speler: '9' })],
      }),
    )

    expect([data.goals.length, data.incidents.length]).toEqual([0, 0])
  })

  it('keep a red card and a substitution without a minute, with an empty minute', () => {
    const data = dataOf(
      values({
        kaart: [event('kaart', { minuut: '', soort: 'rood', speler: '3' })],
        wissel: [event('wissel', { erin: '12', eruit: '10', minuut: '' })],
      }),
    )

    expect(data.cards).toMatchObject([{ kind: 'rood', minute: null, playerId: 3 }])
    expect(data.substitutions).toEqual([{ inId: 12, minute: null, outId: 10, stoppageMinutes: null }])
  })

  it('leave out a minute that is not a number of 1 to 120, and added time that is not right', () => {
    const goal = (fields: Row) =>
      values({ doelpunt: [event('doelpunt', { soort: 'gewoon', speler: 'wij-9', ...fields })] })

    expect(dataOf(goal({ minuut: '0' })).goals).toHaveLength(0)
    expect(dataOf(goal({ minuut: '121' })).goals).toHaveLength(0)
    expect(dataOf(goal({ minuut: 'x' })).goals).toHaveLength(0)
    expect(dataOf(goal({ extra: '0', minuut: '45' })).goals).toHaveLength(0)
    expect(dataOf(goal({ extra: '2', minuut: '45' })).goals[0]).toMatchObject({ minute: 45, stoppageMinutes: 2 })
  })

  it('count the score from the goals of both teams, an own goal for the team that gets it', () => {
    const data = dataOf(
      values(
        { doelpunt: [event('doelpunt', { minuut: '12', soort: 'gewoon', speler: 'wij-9' })] },
        {
          doelpunt: [
            event('doelpunt', { minuut: '40', soort: 'strafschop', speler: 'zij-2' }),
            event('doelpunt', { minuut: '78', soort: 'eigen', speler: 'wij-3' }),
          ],
        },
      ),
    )

    expect([data.goalsFor, data.goalsAgainst]).toEqual([1, 2])
    expect(data.goals.find((goal) => goal.ownGoal)).toMatchObject({ ours: false, playerId: 3 })
  })

  it('show a scorer who is only written by name, in the course of the match and not on the pitch', () => {
    const data = dataOf(
      values({ doelpunt: [event('doelpunt', { minuut: '12', naam: 'Gast Scoorder', soort: 'gewoon', speler: '' })] }),
    )
    const built = buildMatchPage(data)

    expect(built.scorersFor.map((scorer) => scorer.player)).toEqual(['Gast Scoorder'])
    expect(built.pitch.ours.players.map((one) => one.shirtNumber)).not.toContain(0)
  })

  it('give a goal an assist that is in the record', () => {
    const data = dataOf(
      values({
        doelpunt: [event('doelpunt', { assist: 'wij-10', minuut: '12', soort: 'gewoon', speler: 'wij-9' })],
      }),
    )

    expect(data.goals[0]?.assistId).toBe(10)
  })
})

describe('the frame in the preview', () => {
  const finished = values({
    doelpunt: [
      event('doelpunt', { minuut: '12', soort: 'gewoon', speler: 'wij-9' }),
      event('doelpunt', { minuut: '58', soort: 'gewoon', speler: 'wij-11' }),
    ],
    kaart: [event('kaart', { minuut: '30', soort: 'geel', speler: '4' })],
  })

  it('is on the event of the row that was changed, and on no other', () => {
    const data = dataOf(finished, { kind: 'doelpunt', number: 2, side: 'wij' })

    expect(data.goals.map((goal) => goal.highlighted === true)).toEqual([false, true])
    expect(data.cards[0]?.highlighted).toBeUndefined()
  })

  it('is on nothing when the changed row is not in the preview yet', () => {
    const data = dataOf(finished, { kind: 'doelpunt', number: 5, side: 'wij' })

    expect(data.goals.some((goal) => goal.highlighted === true)).toBe(false)
  })

  it('is read from the name of a field of an event, and from no other field', () => {
    expect(changedRowOf('doelpunt-wij-2-minuut')).toEqual({ kind: 'doelpunt', number: 2, side: 'wij' })
    expect(changedRowOf('wissel-zij-10-erin')).toEqual({ kind: 'wissel', number: 10, side: 'zij' })
    expect(changedRowOf('speler-wij-2-keuze')).toBeUndefined()
    expect(changedRowOf('bron')).toBeUndefined()
  })
})

describe('the formations and the rest of the match in the preview', () => {
  it('are one of the list, or his own when it is right, and none otherwise', () => {
    const own = values()

    own.formatie = { wij: { eigen: '4-1-2-1-2', keuze: 'anders' }, zij: { eigen: 'onzin', keuze: 'anders' } }

    expect(dataOf(own).formations).toEqual({ opponent: null, ours: '4-1-2-1-2' })
    expect(dataOf(values()).formations).toEqual({ opponent: null, ours: '4-3-3' })
  })

  it('have the opponent only when his side is complete', () => {
    const open = values()

    open.tegenstander = 'nee'

    expect(dataOf(open).opponentComplete).toBe(false)
    expect(dataOf(values()).opponentComplete).toBe(true)
  })

  it('take the extra time, the score after 90 minutes and the shoot-out from the match, not from the form', () => {
    const data = previewDataOf(
      values(),
      { ...match, afterNinety: { against: 1, for: 1 }, extraTime: true, penalties: { against: 3, for: 4 } },
      squad,
    )

    expect(data).toMatchObject({
      afterNinety: { against: 1, for: 1 },
      extraTime: true,
      facts: match.facts,
      kicks: [],
      penalties: { against: 3, for: 4 },
    })
  })
})

describe('the shoot-out in the preview', () => {
  const kick = (fields: Row): Row => ({ ...emptyRow('serie'), ...fields })
  const cup = { ...match, extraTime: true, penalties: { against: 3, for: 4 } }
  const withKicks = () =>
    values(
      {
        serie: [
          kick({ speler: '9', uitkomst: 'raak' }),
          kick({}),
          kick({ speler: '10', uitkomst: 'naast' }),
          kick({ speler: '99', uitkomst: 'gestopt' }),
        ],
      },
      { serie: [kick({ speler: '2', uitkomst: 'raak' }), kick({ uitkomst: 'gestopt' })] },
    )

  it('has a kick for each row with an outcome, with the round of its team and its player', () => {
    const data = previewDataOf(withKicks(), cup, squad)
    const nameOf = (id: null | number) => {
      const name = data.players.find((one) => one.id === id)?.name

      return name === undefined ? null : name.surname || name.givenName
    }

    expect(data.kicks.map((one) => [one.round, one.ours, nameOf(one.playerId), one.result])).toEqual([
      [1, true, 'Speler 9', 'raak'],
      [2, true, 'Speler 10', 'naast'],
      [3, true, null, 'gestopt'],
      [1, false, 'Frank Dummydijk', 'raak'],
      [2, false, null, 'gestopt'],
    ])
  })

  it('shows the rounds in the card of the page, before the form is saved', () => {
    const built = buildMatchPage(previewDataOf(withKicks(), cup, squad))

    expect(built.series).toHaveLength(3)
    expect(built.series[0]).toMatchObject({ ours: { result: 'scored' }, theirs: { result: 'scored' } })
    expect(built.series[1]).toMatchObject({ ours: { result: 'missed' }, theirs: { result: 'saved' } })
  })

  it('has no kicks for a form without any, and leaves out a row without an outcome', () => {
    expect(previewDataOf(values(), cup, squad).kicks).toEqual([])
    expect(previewDataOf(values({ serie: [kick({ speler: '9' })] }), cup, squad).kicks).toEqual([])
  })
})

describe('a match that is still being played', () => {
  it('takes its phase from the match, and has the stand counted from the goals in the form', () => {
    const goals = [
      event('doelpunt', { minuut: '12', speler: 'wij-9' }),
      event('doelpunt', { minuut: '30', speler: 'wij-10' }),
    ]
    const data = previewDataOf(values({ doelpunt: goals }), { ...match, phase: 'live' }, squad)

    expect(data.phase).toBe('live')
    expect([data.goalsFor, data.goalsAgainst]).toEqual([2, 0])
    expect(previewDataOf(values(), match, squad).phase).toBeUndefined()
  })
})

describe('the quotes of forum members in the preview', () => {
  const quotes = {
    quotes: [{ screenName: 'Testlid', text: 'Een verzonnen citaat.', url: 'https://forum.heerenveen.org/d/1/p1' }],
    thread: null,
  }

  it('come from the match, as it has them, and are not in the data without them', () => {
    expect(previewDataOf(values(), { ...match, quotes }, squad).quotes).toEqual(quotes)
    expect(previewDataOf(values(), match, squad).quotes).toBeUndefined()
  })
})
