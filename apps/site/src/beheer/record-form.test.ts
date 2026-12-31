import { describe, expect, it } from 'vitest'

import { emptyRow, playersOnPitch, type RecordValues, type Row, squadOnRows } from './record-fields'
import { record as baseRecord, goal, squadOf, substitution } from './record-fixtures'
import { checkRecordForm, errorOrder, type RecordMatch } from './record-form'

const squad = squadOf(100)
const match: RecordMatch = {
  afterNinetyAgainst: null,
  afterNinetyFor: null,
  extraTime: false,
  goalsAgainst: 1,
  goalsFor: 2,
  home: true,
  matchDate: '2026-10-31',
  opponent: 'N.E.C.',
  penaltiesAgainst: null,
  penaltiesFor: null,
  status: 'played',
}
const context = { match, squad }
const record = (overrides: Parameters<typeof baseRecord>[1] = {}) => baseRecord(squad, overrides)

const sub = substitution

describe('the score at half-time in the form', () => {
  const typed = (wij: string, zij: string) => ({ ...record(), ruststand: { wij, zij } })

  it('stores a score at half-time that is within the result, home or away', () => {
    expect(checkRecordForm(typed('1', '0'), context).plan?.halfTime).toEqual({ against: 0, for: 1 })
    expect(checkRecordForm(typed('2', '1'), context).plan?.halfTime).toEqual({ against: 1, for: 2 })
  })

  it('stores none when both fields are empty', () => {
    expect(checkRecordForm(typed('', ''), context).plan?.halfTime).toBeNull()
  })

  it('wants both fields or none, at the field that is empty', () => {
    const checked = checkRecordForm(typed('1', ''), context)

    expect(checked.errors['ruststand-zij']).toContain('Vul ook de ruststand van de tegenstander in')
    expect(checked.errors['ruststand-wij']).toBeUndefined()
    expect(checked.plan).toBeUndefined()
  })

  it('wants whole numbers, each with its own error', () => {
    const checked = checkRecordForm(typed('-1', 'x'), context)

    expect(checked.errors['ruststand-wij']).toContain('schrijf een heel getal')
    expect(checked.errors['ruststand-zij']).toContain('schrijf een heel getal')
  })

  it('refuses a score at half-time above the final score, for each side', () => {
    const checked = checkRecordForm(typed('3', '2'), context)

    expect(checked.errors['ruststand-wij']).toContain('hoger dan de eindstand (2)')
    expect(checked.errors['ruststand-zij']).toContain('hoger dan de eindstand (1)')
    expect(checked.plan).toBeUndefined()
  })

  it('counts against the score after 90 minutes when there was extra time', () => {
    const extra = { ...match, afterNinetyAgainst: 1, afterNinetyFor: 1, extraTime: true, goalsFor: 2 }

    expect(checkRecordForm(typed('1', '1'), { match: extra, squad }).errors['ruststand-wij']).toBeUndefined()
    expect(checkRecordForm(typed('2', '0'), { match: extra, squad }).errors['ruststand-wij']).toContain(
      'hoger dan de stand na 90 minuten (1)',
    )
  })

  it('refuses a score at half-time for a match that is not played yet', () => {
    const live = { ...match, goalsAgainst: null, goalsFor: null, status: 'scheduled' as const }

    expect(checkRecordForm(typed('0', '0'), { match: live, squad }).errors['ruststand-wij']).toContain(
      'pas worden ingevuld als de wedstrijd is gespeeld',
    )
  })

  it('puts its fields in the order of the form: after the status, home first, before the opponent', () => {
    const home = errorOrder(record())
    const away = errorOrder(record(), false)

    expect(home.slice(home.indexOf('status'), home.indexOf('tegenstander') + 1)).toEqual([
      'status',
      'ruststand-wij',
      'ruststand-zij',
      'tegenstander',
    ])
    expect(away.slice(away.indexOf('status'), away.indexOf('tegenstander') + 1)).toEqual([
      'status',
      'ruststand-zij',
      'ruststand-wij',
      'tegenstander',
    ])
  })
})

describe('checkRecordForm', () => {
  it('stores a record that is right as it is typed, with the events in the order of the clock', () => {
    const checked = checkRecordForm(
      record({
        wij: {
          kaart: [
            { ...emptyRow('kaart'), minuut: '70', speler: '3' },
            { ...emptyRow('kaart'), minuut: '20', speler: '4' },
          ],
          wissel: [
            sub({ erin: '12', eruit: '11', minuut: '60' }),
            sub({ erin: '13', eruit: '8', extra: '2', minuut: '45' }),
          ],
        },
      }),
      context,
    )

    expect(checked.errors).toEqual({})
    expect(checked.plan?.status).toBe('klaar')
    expect(checked.plan?.appearances).toHaveLength(14)
    expect(checked.plan?.appearances[0]).toMatchObject({
      captain: true,
      ours: true,
      shirtNumber: 1,
      squadId: 100,
      starter: true,
    })
    expect(checked.plan?.appearances[11]).toMatchObject({ starter: false })
    expect(checked.plan?.cards.map((card) => card.minute)).toEqual([20, 70])
    expect(checked.plan?.substitutions.map((substitution) => substitution.minute)).toEqual([45, 60])
    expect(checked.plan?.goals.map((goalOf) => [goalOf.ours, goalOf.name, goalOf.appearance, goalOf.assist])).toEqual([
      [true, 'Speler 9', 8, null],
      [false, 'Sibbing', null, null],
      [true, 'Speler 10', 9, 8],
    ])
  })

  it('leaves out the rows that nobody touched, and keeps the numbers of the rows for the errors', () => {
    const rows = [...record().wij.speler, emptyRow('speler', 14), { ...emptyRow('speler', 15), rugnummer: '77' }]
    const checked = checkRecordForm(record({ wij: { speler: rows } }), context)

    expect(checked.plan).toBeUndefined()
    expect(checked.errors['speler-wij-16-keuze']).toBe(
      'Speler 16 van sc Heerenveen: kies een speler uit de selectie of Andere speler.',
    )
    expect(checked.errors['speler-wij-15-keuze']).toBeUndefined()
  })

  describe('what the form can not make sense of', () => {
    const fails = (values: RecordValues, id: string, message: RegExp) => {
      const checked = checkRecordForm(values, context)

      expect(checked.plan).toBeUndefined()
      expect(checked.errors[id]).toMatch(message)
    }

    it('asks for a name of a player who is not in the squad, and for a number only when it is wrong', () => {
      const rows = [...record().wij.speler]

      rows[13] = { ...emptyRow('speler'), keuze: 'andere', rol: 'bank' }
      fails(record({ wij: { speler: rows } }), 'speler-wij-14-naam', /schrijf de naam/u)

      rows[13] = { ...emptyRow('speler'), keuze: 'andere', naam: 'Nieuw', rol: 'bank', rugnummer: 'x' }
      fails(
        record({ wij: { speler: rows } }),
        'speler-wij-14-rugnummer',
        /leeg, of schrijf een heel getal van 1 tot 99/u,
      )

      rows[13] = { ...emptyRow('speler'), keuze: 'andere', naam: 'Nieuw', rol: 'bank', rugnummer: '0' }
      fails(record({ wij: { speler: rows } }), 'speler-wij-14-rugnummer', /1 tot 99/u)
    })

    it('stores a player without a shirt number as empty, also several in a team', () => {
      const rows = [...record().wij.speler]

      rows[13] = { ...emptyRow('speler'), keuze: 'andere', naam: 'Zonder Een', rol: 'bank' }
      rows[14] = { ...emptyRow('speler'), keuze: 'andere', naam: 'Zonder Twee', rol: 'bank' }

      const opponent = [
        { ...emptyRow('speler'), naam: 'Tegen Een', rol: 'basis' },
        { ...emptyRow('speler'), naam: 'Tegen Twee', rol: 'bank' },
      ]
      const checked = checkRecordForm(record({ wij: { speler: rows }, zij: { speler: opponent } }), context)

      expect(checked.errors).toEqual({})
      expect(
        checked.plan?.appearances.filter((player) => player.shirtNumber === null).map((player) => player.name),
      ).toEqual(['Zonder Een', 'Zonder Twee', 'Tegen Een', 'Tegen Twee'])
    })

    it('still finds a number twice in a team that also has players without one', () => {
      const rows = [...record().wij.speler]

      rows[13] = { ...emptyRow('speler'), keuze: 'andere', naam: 'Zonder Een', rol: 'bank' }
      rows[14] = { ...emptyRow('speler'), keuze: 'andere', naam: 'Dubbel', rol: 'bank', rugnummer: '1' }
      const checked = checkRecordForm(record({ wij: { speler: rows } }), context)

      expect(checked.plan).toBeUndefined()
      expect(checked.errors['speler-wij-15-rugnummer']).toMatch(/Rugnummer 1 staat twee keer/u)
    })

    it('does not take the same player of ours twice, not even by his name', () => {
      const rows = [...record().wij.speler]

      rows[13] = { ...emptyRow('speler'), keuze: 'andere', naam: 'speler 3', rol: 'bank', rugnummer: '40' }
      fails(record({ wij: { speler: rows } }), 'speler-wij-14-naam', /staat al in de gegevens, bij Speler 3/u)
    })

    it('does not take a player of ours in the line-up and on the bench, or twice on the bench', () => {
      const rows = [...record().wij.speler]

      // Number 3 is in the line-up; a place on the bench takes him again.
      rows[13] = { ...rows[2]!, rol: 'bank' }
      fails(record({ wij: { speler: rows } }), 'speler-wij-14-keuze', /Speler 3 staat al in de gegevens, bij Speler 3/u)

      // Number 12 is on the bench; a second place on the bench takes him again.
      rows[13] = { ...rows[11]! }
      fails(
        record({ wij: { speler: rows } }),
        'speler-wij-14-keuze',
        /Speler 12 staat al in de gegevens, bij Speler 12/u,
      )
    })

    it('does not take a player of the opponent in the line-up and on the bench, also by a name in other capitals', () => {
      const opponent = (naam: string, rugnummer: string, rol: string): Row => ({
        ...emptyRow('speler'),
        naam,
        rol,
        rugnummer,
      })

      fails(
        record({ zij: { speler: [opponent('Sibbing', '7', 'basis'), opponent('SIBBING', '8', 'bank')] } }),
        'speler-zij-2-naam',
        /SIBBING staat al in de gegevens, bij Speler 1/u,
      )
    })

    it('asks for a name of a player of the opponent', () => {
      fails(
        record({ zij: { speler: [{ ...emptyRow('speler'), rugnummer: '4' }] } }),
        'speler-zij-1-naam',
        /schrijf de naam/u,
      )
    })

    it('wants a minute from 1 to 120 and added time only after the end of a half', () => {
      fails(
        record({ wij: { wissel: [sub({ erin: '12', eruit: '11', minuut: '0' })] } }),
        'wissel-wij-1-minuut',
        /minuut in, van 1 tot 120/u,
      )
      fails(
        record({ wij: { wissel: [sub({ erin: '12', eruit: '11', minuut: '121' })] } }),
        'wissel-wij-1-minuut',
        /1 tot 120/u,
      )
      fails(
        record({ wij: { wissel: [sub({ erin: '12', eruit: '11', extra: '2', minuut: '60' })] } }),
        'wissel-wij-1-extra',
        /einde van een helft/u,
      )
      fails(
        record({ wij: { wissel: [sub({ erin: '12', eruit: '11', extra: '16', minuut: '45' })] } }),
        'wissel-wij-1-extra',
        /1 tot 15 minuten/u,
      )
    })

    it('stores a goal and a yellow card without a minute as empty, after the events with a minute', () => {
      const checked = checkRecordForm(
        record({
          wij: {
            doelpunt: [
              goal({ minuut: '', speler: 'wij-9' }),
              goal({ assist: 'wij-9', minuut: '77', speler: 'wij-10' }),
            ],
            kaart: [
              { ...emptyRow('kaart'), minuut: '', speler: '3' },
              { ...emptyRow('kaart'), minuut: '20', speler: '4' },
            ],
          },
        }),
        context,
      )

      expect(checked.errors).toEqual({})
      expect(checked.plan?.goals.map((one) => [one.ours, one.minute, one.stoppageMinutes])).toEqual([
        [false, 40, null],
        [true, 77, null],
        [true, null, null],
      ])
      expect(checked.plan?.cards.map((card) => [card.appearance, card.minute])).toEqual([
        [3, 20],
        [2, null],
      ])
    })

    it('wants a minute for a missed penalty', () => {
      fails(
        record({ wij: { strafschop: [{ ...emptyRow('strafschop'), minuut: '', speler: '9' }] } }),
        'strafschop-wij-1-minuut',
        /minuut in, van 1 tot 120/u,
      )
    })

    it('lets the minute of a red card and of a substitution stay empty', () => {
      const values = record({
        wij: {
          kaart: [{ ...emptyRow('kaart'), minuut: '', soort: 'rood', speler: '3' }],
          wissel: [sub({ erin: '12', eruit: '11', minuut: '' })],
        },
      })
      const { errors, plan } = checkRecordForm(values, context)

      expect(errors).toEqual({})
      expect(plan?.cards).toMatchObject([{ kind: 'rood', minute: null }])
      expect(plan?.substitutions).toMatchObject([{ minute: null }])
    })

    it('wants a minute for added time of a goal', () => {
      fails(
        record({ wij: { doelpunt: [goal({ extra: '2', minuut: '', speler: 'wij-9' })] } }),
        'doelpunt-wij-1-extra',
        /Blessuretijd hoort bij een minuut/u,
      )
    })

    it('wants players for a substitution, a card and a penalty, who are in the record', () => {
      fails(
        record({ wij: { wissel: [sub({ erin: '12', minuut: '60' })] } }),
        'wissel-wij-1-eruit',
        /kies een speler uit de lijst/u,
      )
      fails(
        record({ wij: { wissel: [sub({ erin: '12', eruit: '30', minuut: '60' })] } }),
        'wissel-wij-1-eruit',
        /in de opstelling of op de bank/u,
      )
      fails(
        record({ wij: { kaart: [{ ...emptyRow('kaart'), minuut: '20' }] } }),
        'kaart-wij-1-speler',
        /kies een speler uit de lijst/u,
      )
      fails(
        record({ wij: { strafschop: [{ ...emptyRow('strafschop'), minuut: '20' }] } }),
        'strafschop-wij-1-speler',
        /kies een speler uit de lijst/u,
      )
    })

    it('does not give a player the same card twice, since a player has each kind once', () => {
      const cards = [
        { ...emptyRow('kaart'), minuut: '20', speler: '3' },
        { ...emptyRow('kaart'), minuut: '30', speler: '3' },
      ]

      fails(record({ wij: { kaart: cards } }), 'kaart-wij-2-soort', /heeft deze kaart al/u)
    })

    it('asks for the scorer of a goal, as a player or as a name', () => {
      fails(
        record({ zij: { doelpunt: [goal({ minuut: '40' })] } }),
        'doelpunt-zij-1-speler',
        /schrijf zijn naam bij Andere naam/u,
      )
      fails(
        record({ wij: { doelpunt: [goal({ minuut: '12', speler: 'wij-30' })] } }),
        'doelpunt-wij-1-speler',
        /in de opstelling of op de bank/u,
      )
    })

    it('puts the errors of the form of a record in the order of the form', () => {
      const values = record({ wij: { wissel: [sub({ minuut: '0' })] } })

      expect(errorOrder(values).slice(0, 6)).toEqual([
        'gegevens',
        'bron',
        'status',
        'ruststand-wij',
        'ruststand-zij',
        'tegenstander',
      ])
      expect(errorOrder(values).indexOf('wissel-wij-1-eruit')).toBeGreaterThan(
        errorOrder(values).indexOf('speler-wij-14-rol'),
      )
    })

    it('checks the status, the opponent and the source', () => {
      const checked = checkRecordForm({ ...record(), bron: 'x'.repeat(101), status: 'af', tegenstander: '' }, context)

      expect(Object.keys(checked.errors)).toEqual(['status', 'tegenstander', 'bron'])
    })
  })

  describe('what the rules of the record say', () => {
    const says = (values: RecordValues, id: string, message: RegExp) => {
      const checked = checkRecordForm(values, context)

      expect(checked.errors[id]).toMatch(message)

      return checked
    }

    it('tells a line-up that is not eleven, at the list', () => {
      const checked = says(
        record({ wij: { speler: record().wij.speler.slice(0, 10) } }),
        'speler-wij',
        /De opstelling van sc Heerenveen heeft 10 spelers/u,
      )

      // Only the structure of the record must be right to store it, so a record that is
      // `bezig` can be saved like this.
      expect(checked.plan).toBeDefined()
    })

    it('tells a captain who is there twice, at the role of the second', () => {
      const rows = record().wij.speler.map((row, index) => (index === 1 ? { ...row, rol: 'aanvoerder' } : row))
      const checked = says(record({ wij: { speler: rows } }), 'speler-wij-2-rol', /2 aanvoerders/u)

      expect(checked.plan).toBeDefined()
    })

    it('does not store two players of a team with the same shirt number, since the database has it once', () => {
      // Andere speler with the number of a player of the squad, in the row after him.
      const other = { keuze: 'andere', naam: 'Andere Speler', rugnummer: '1' }
      const rows = record().wij.speler.map((row, index) => (index === 1 ? { ...row, ...other } : row))
      const checked = says(record({ wij: { speler: rows } }), 'speler-wij-2-rugnummer', /Rugnummer 1 staat twee keer/u)

      expect(checked.plan).toBeUndefined()
    })

    it('tells a shirt number twice at the list Speler of a player of the squad, whose row has no field (#1996)', () => {
      // Andere speler with the number of a player of the squad, in the row before him.
      const other = { keuze: 'andere', naam: 'Andere Speler', rugnummer: '2' }
      const rows = record().wij.speler.map((row, index) => (index === 0 ? { ...row, ...other } : row))
      const checked = says(record({ wij: { speler: rows } }), 'speler-wij-2-keuze', /Rugnummer 2 staat twee keer/u)

      expect(checked.errors['speler-wij-2-rugnummer']).toBeUndefined()
      expect(checked.plan).toBeUndefined()
    })

    it('tells a substitution of a player who is not on the pitch, at the field of that player', () => {
      says(
        record({ wij: { wissel: [sub({ erin: '13', eruit: '12', minuut: '60' })] } }),
        'wissel-wij-1-eruit',
        /Wissel 1 van sc Heerenveen: Speler 12 gaat eruit in minuut 60, maar staat dan niet op het veld/u,
      )
      says(
        record({ wij: { wissel: [sub({ erin: '2', eruit: '11', minuut: '60' })] } }),
        'wissel-wij-1-erin',
        /Speler 2 komt binnen in minuut 60, maar zat niet op de bank/u,
      )
    })

    it('says the same as the list Eruit about who is on the pitch, also after a red card', () => {
      const red = (soort: string, minuut: string) => ({ ...emptyRow('kaart'), minuut, soort, speler: '11' })
      const cases: [string, RecordValues][] = [
        ['the line-up', record({ wij: { wissel: [sub({ erin: '12', eruit: '5', minuut: '60' })] } })],
        [
          'a player who has left',
          record({
            wij: {
              wissel: [sub({ erin: '12', eruit: '11', minuut: '60' }), sub({ erin: '13', eruit: '11', minuut: '70' })],
            },
          }),
        ],
        [
          'a red card',
          record({ wij: { kaart: [red('rood', '50')], wissel: [sub({ erin: '12', eruit: '11', minuut: '60' })] } }),
        ],
        [
          'a yellow-red card',
          record({
            wij: { kaart: [red('geel-rood', '50')], wissel: [sub({ erin: '12', eruit: '11', minuut: '60' })] },
          }),
        ],
        [
          'a red card after the substitution',
          record({ wij: { kaart: [red('rood', '70')], wissel: [sub({ erin: '12', eruit: '11', minuut: '60' })] } }),
        ],
        [
          'a player from the bench',
          record({
            wij: {
              wissel: [sub({ erin: '12', eruit: '11', minuut: '60' }), sub({ erin: '13', eruit: '12', minuut: '70' })],
            },
          }),
        ],
      ]

      for (const [name, values] of cases) {
        const checked = checkRecordForm(values, context)

        values.wij.wissel.forEach((row, index) => {
          const message = checked.errors[`wissel-wij-${index + 1}-eruit`] ?? ''
          const refused = message.includes('niet op het veld') || message.includes('twee keer eruit')

          expect(playersOnPitch(values, 'wij', index).has(row.eruit ?? ''), `${name}, row ${index + 1}`).toBe(!refused)
        })
      }
    })

    it('says the same as the list Erin about who is on the bench, also after a red card and for one who goes off again', () => {
      const red = (minuut: string) => ({ ...emptyRow('kaart'), minuut, soort: 'rood', speler: '12' })
      const cases: [string, RecordValues][] = [
        ['a player from the bench', record({ wij: { wissel: [sub({ erin: '12', eruit: '5', minuut: '60' })] } })],
        ['a starter', record({ wij: { wissel: [sub({ erin: '2', eruit: '5', minuut: '60' })] } })],
        [
          'a player who comes on twice',
          record({
            wij: {
              wissel: [sub({ erin: '12', eruit: '5', minuut: '60' }), sub({ erin: '12', eruit: '6', minuut: '70' })],
            },
          }),
        ],
        [
          'a red card before',
          record({ wij: { kaart: [red('50')], wissel: [sub({ erin: '12', eruit: '5', minuut: '60' })] } }),
        ],
        [
          'a red card after',
          record({ wij: { kaart: [red('70')], wissel: [sub({ erin: '12', eruit: '5', minuut: '60' })] } }),
        ],
        [
          'a player who came on and goes off again',
          record({
            wij: {
              wissel: [sub({ erin: '12', eruit: '5', minuut: '60' }), sub({ erin: '13', eruit: '12', minuut: '70' })],
            },
          }),
        ],
      ]

      for (const [name, values] of cases) {
        const checked = checkRecordForm(values, context)

        values.wij.wissel.forEach((row, index) => {
          const message = checked.errors[`wissel-wij-${index + 1}-erin`] ?? ''
          const refused = message.includes('niet op de bank') || message.includes('twee keer binnen')
          const listed = squadOnRows(values, 'wij', index).bench.has(row.erin ?? '')

          // What the list offers, the server accepts. The first of two rows with the same
          // player coming on is hidden by the list and not refused: that is the only gap.
          if (listed) {
            expect(refused, `${name}, row ${index + 1}`).toBe(false)
          } else if (!refused) {
            expect(name, `${name}, row ${index + 1}`).toBe('a player who comes on twice')
          }
        })
      }
    })

    it('does not store a player who goes off or comes on twice', () => {
      const twice = [sub({ erin: '12', eruit: '11', minuut: '60' }), sub({ erin: '13', eruit: '11', minuut: '70' })]
      const checked = says(record({ wij: { wissel: twice } }), 'wissel-wij-2-eruit', /gaat twee keer eruit/u)

      expect(checked.plan).toBeUndefined()
    })

    it('tells a card for a player who has left, and a yellow-red card without a yellow one', () => {
      const left = [sub({ erin: '12', eruit: '11', minuut: '60' })]

      says(
        record({ wij: { kaart: [{ ...emptyRow('kaart'), minuut: '70', speler: '11' }], wissel: left } }),
        'kaart-wij-1-speler',
        /krijgt een kaart in minuut 70, maar is dan al van het veld/u,
      )

      says(
        record({ wij: { kaart: [{ ...emptyRow('kaart'), minuut: '30', soort: 'geel-rood', speler: '3' }] } }),
        'kaart-wij-1-soort',
        /geel-rood zonder precies één gele kaart eerder/u,
      )
    })

    it('tells a penalty of a player who is not on the pitch', () => {
      says(
        record({ wij: { strafschop: [{ ...emptyRow('strafschop'), minuut: '20', speler: '12' }] } }),
        'strafschop-wij-1-speler',
        /neemt een strafschop in minuut 20, maar staat dan niet op het veld/u,
      )
    })

    it('tells a goal of ours without a player, and a scorer of the wrong team', () => {
      says(
        record({
          wij: { doelpunt: [goal({ minuut: '12', naam: 'Iemand' }), goal({ minuut: '77', speler: 'wij-10' })] },
        }),
        'doelpunt-wij-1-speler',
        /Het doelpunt in minuut 12 heeft geen speler die scoorde/u,
      )
      says(
        record({
          zij: { doelpunt: [goal({ minuut: '40', speler: 'wij-9' })] },
        }),
        'doelpunt-zij-1-speler',
        /Speler 9 is van sc Heerenveen, maar het doelpunt is van de tegenstander/u,
      )
    })

    it('tells an assist that goes wrong, at the field of the assist', () => {
      says(
        record({
          wij: {
            doelpunt: [
              goal({ assist: 'wij-9', minuut: '12', speler: 'wij-9' }),
              goal({ minuut: '77', speler: 'wij-10' }),
            ],
          },
        }),
        'doelpunt-wij-1-assist',
        /geeft de assist op zijn eigen doelpunt/u,
      )
    })

    it('tells an own goal of a player of the team that gets the goal, at the field of the scorer', () => {
      says(
        record({
          wij: {
            doelpunt: [
              goal({ minuut: '12', soort: 'eigen', speler: 'wij-9' }),
              goal({ minuut: '77', speler: 'wij-10' }),
            ],
          },
        }),
        'doelpunt-wij-1-speler',
        /Speler 9 maakt een eigen doelpunt, maar is van sc Heerenveen, het team dat het doelpunt krijgt/u,
      )
    })

    it('tells an assist from the other team, and an assist from a player who is not on the pitch', () => {
      const opponents = Array.from({ length: 2 }, (_nothing, index) => ({
        ...emptyRow('speler'),
        naam: `Tegenstander ${index + 1}`,
        rugnummer: String(index + 1),
      }))

      says(
        record({
          wij: {
            doelpunt: [
              goal({ assist: 'zij-1', minuut: '12', speler: 'wij-9' }),
              goal({ minuut: '77', speler: 'wij-10' }),
            ],
          },
          zij: { doelpunt: [goal({ minuut: '40', naam: 'Sibbing' })], speler: opponents },
        }),
        'doelpunt-wij-1-assist',
        /Tegenstander 1 geeft een assist aan Speler 9, maar is van het andere team/u,
      )
      says(
        record({
          wij: {
            doelpunt: [
              goal({ assist: 'wij-12', minuut: '12', speler: 'wij-9' }),
              goal({ minuut: '77', speler: 'wij-10' }),
            ],
          },
        }),
        'doelpunt-wij-1-assist',
        /Speler 12 geeft een assist in minuut 12, maar staat dan niet op het veld/u,
      )
    })

    it('does not store a player who comes on twice', () => {
      const twice = [sub({ erin: '12', eruit: '10', minuut: '60' }), sub({ erin: '12', eruit: '11', minuut: '70' })]
      const checked = says(record({ wij: { wissel: twice } }), 'wissel-wij-2-erin', /komt twee keer binnen/u)

      expect(checked.plan).toBeUndefined()
    })

    it('tells goals that do not add up to the score, at the list of goals of sc Heerenveen', () => {
      says(
        record({ wij: { doelpunt: [goal({ minuut: '12', speler: 'wij-9' })] } }),
        'doelpunt-wij',
        /De doelpunten geven 1–1 en de uitslag is 2–1/u,
      )
    })

    it('tells a match that was not played', () => {
      const checked = checkRecordForm(record(), { match: { ...match, status: 'postponed' }, squad })

      expect(checked.errors.gegevens).toBe('Alleen een gespeelde wedstrijd heeft wedstrijdgegevens.')
    })

    it('tells a record of a match that is still being played to stay bezig until the match is over', () => {
      const live = { ...match, goalsAgainst: null, goalsFor: null, status: 'scheduled' as const }
      const klaar = checkRecordForm(record(), { match: live, squad })
      const bezig = checkRecordForm({ ...record(), status: 'bezig' }, { match: live, squad })

      expect(klaar.errors.gegevens).toContain('De wedstrijd is nog niet afgelopen')
      expect(bezig.errors).toEqual({})
      expect(bezig.plan?.status).toBe('bezig')
    })

    it('tells a side of the opponent that is complete but not right, with a line-up of its own', () => {
      const eleven = Array.from({ length: 10 }, (_nothing, index) => ({
        ...emptyRow('speler'),
        naam: `Tegenstander ${index + 1}`,
        rugnummer: String(index + 1),
      }))
      const checked = checkRecordForm({ ...record({ zij: { speler: eleven } }), tegenstander: 'ja' }, context)

      expect(checked.errors['speler-zij']).toMatch(/De opstelling van de tegenstander heeft 10 spelers/u)
      expect(checked.errors['doelpunt-zij-1-speler']).toMatch(/geen speler die scoorde/u)
    })

    it('puts the warnings at the list, and they do not stop a record from being klaar', () => {
      const short = checkRecordForm(record({ wij: { speler: record().wij.speler.slice(0, 13) } }), context)

      expect(short.errors).toEqual({})
      expect(short.warnings['speler-wij']).toEqual([
        expect.stringContaining('De bank van sc Heerenveen heeft 2 spelers'),
      ])
    })

    it('warns about more than five substitutions in regular time', () => {
      const many = Array.from({ length: 6 }, (_nothing, index) =>
        sub({ erin: String(index + 7), eruit: String(index + 6), minuut: String(50 + index) }),
      )
      const checked = checkRecordForm(record({ wij: { wissel: many } }), context)

      expect(checked.warnings['wissel-wij']).toEqual([expect.stringContaining('wisselt 6 keer')])
    })
  })
})

describe('checkRecordForm for the shirt number of a player of the squad (#1996)', () => {
  /** The first player with this text in his field Rugnummer, where the squad gives him 1. */
  const withNumber = (rugnummer: string, values = record()) =>
    record({ wij: { speler: [{ ...values.wij.speler[0]!, rugnummer }, ...values.wij.speler.slice(1)] } })

  it('stores the number of the day for a player of the squad, also when the request sends another', () => {
    for (const sent of ['', '1', '77', 'x', '0']) {
      const checked = checkRecordForm(withNumber(sent), context)

      expect(checked.errors).toEqual({})
      expect(Object.keys(checked.warnings).filter((id) => id.endsWith('-rugnummer'))).toEqual([])
      expect(checked.plan?.appearances[0]).toMatchObject({ shirtNumber: 1, squadId: squad[0]!.id })
    }
  })

  it('gives a stored record with another number the number of the squad on the next save', () => {
    // As the form reads a stored record: the row has the number that was stored.
    const stored = withNumber('9')

    expect(checkRecordForm(stored, context).plan?.appearances[0]).toMatchObject({ shirtNumber: 1 })
  })

  it('stores the typed number, or none, for a player the squad gives no number on the day', () => {
    const noNumber = {
      match,
      squad: squad.map((player, index) => (index === 0 ? { ...player, shirtNumber: null } : player)),
    }

    expect(checkRecordForm(withNumber('77'), noNumber).plan?.appearances[0]).toMatchObject({ shirtNumber: 77 })
    expect(checkRecordForm(withNumber(''), noNumber).plan?.appearances[0]).toMatchObject({ shirtNumber: null })
    expect(checkRecordForm(withNumber('x'), noNumber).errors['speler-wij-1-rugnummer']).toContain(
      'schrijf een heel getal van 1 tot 99',
    )
  })

  it('stores the typed number for Andere speler and for a player of the opponent', () => {
    const base = record()
    const other = { ...emptyRow('speler'), keuze: 'andere', naam: 'Andere Speler', rol: 'bank', rugnummer: '77' }
    const opponent = { ...emptyRow('speler'), naam: 'Tegenstander Een', rol: 'basis', rugnummer: '77' }
    const checked = checkRecordForm(
      { ...base, wij: { ...base.wij, speler: [...base.wij.speler, other] }, zij: { ...base.zij, speler: [opponent] } },
      context,
    )

    expect(checked.errors).toEqual({})
    expect(checked.plan?.appearances).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'Andere Speler', ours: true, shirtNumber: 77 }),
        expect.objectContaining({ name: 'Tegenstander Een', ours: false, shirtNumber: 77 }),
      ]),
    )
  })
})

describe('checkRecordForm for the assist of a goal (#2300)', () => {
  const ourGoal = (fields: Row) => goal({ minuut: '12', speler: 'wij-9', ...fields })
  const check = (fields: Row) => checkRecordForm(record({ wij: { doelpunt: [ourGoal(fields)] } }), context)

  it('wants a choice for a goal of ours, at the field, and stores nothing', () => {
    const checked = check({ assist: '' })

    expect(checked.plan).toBeUndefined()
    expect(checked.errors['doelpunt-wij-1-assist']).toBe(
      'Doelpunt 1 van sc Heerenveen: kies wie de assist gaf, Geen assist of Onbekend.',
    )
  })

  it.each([
    ['Geen assist', 'geen', true],
    ['Onbekend', 'onbekend', false],
  ])('stores %s without an assist', (_name, assist, noAssist) => {
    const checked = check({ assist })

    expect(checked.errors['doelpunt-wij-1-assist']).toBeUndefined()
    expect(checked.plan?.goals.find((found) => found.ours)).toMatchObject({ assist: null, noAssist })
  })

  it.each(['strafschop', 'eigen'])('asks no choice for a goal of the kind %s', (soort) => {
    const scorer = soort === 'eigen' ? { naam: 'Sibbing', speler: '' } : {}
    const checked = check({ assist: '', soort, ...scorer })

    expect(checked.errors['doelpunt-wij-1-assist']).toBeUndefined()
  })

  it.each([
    ['strafschop', {}],
    ['eigen', { naam: 'Sibbing', speler: '' }],
  ])('stores "Geen assist" for a goal of the kind %s, whatever was chosen (#2842)', (soort, scorer) => {
    for (const assist of ['wij-10', 'onbekend', 'wij-99', '']) {
      const checked = check({ assist, soort, ...scorer })

      expect(checked.errors['doelpunt-wij-1-assist']).toBeUndefined()
      expect(checked.plan?.goals.find((found) => found.ours)).toMatchObject({ assist: null, noAssist: true })
    }
  })

  it('asks no choice for a goal of the opponent', () => {
    const checked = checkRecordForm(
      record({ zij: { doelpunt: [goal({ assist: '', minuut: '40', naam: 'Sibbing' })] } }),
      context,
    )

    expect(checked.errors).toEqual({})
  })
})

describe('checkRecordForm for the formations', () => {
  const withFormations = (wij: { eigen?: string; keuze: string }, zij = { eigen: '', keuze: '' }) => ({
    ...record(),
    formatie: { wij: { eigen: '', ...wij }, zij },
  })

  it('has no formation when none is chosen, which a record may do', () => {
    const checked = checkRecordForm(record(), context)

    expect(checked.errors).toEqual({})
    expect(checked.plan?.formations).toEqual({ opponent: null, ours: null })
  })

  it('stores a formation from the list for each team', () => {
    const checked = checkRecordForm(withFormations({ keuze: '4-3-3' }, { eigen: '', keuze: '5-3-2' }), context)

    expect(checked.errors).toEqual({})
    expect(checked.plan?.formations).toEqual({ opponent: '5-3-2', ours: '4-3-3' })
  })

  it('stores a formation of his own that the rule accepts, from the text with the choice Anders', () => {
    const checked = checkRecordForm(withFormations({ eigen: '4-1-2-1-2', keuze: 'anders' }), context)

    expect(checked.errors).toEqual({})
    expect(checked.plan?.formations.ours).toBe('4-1-2-1-2')
  })

  it.each([
    ['4-3-4', 'tellen op tot 11'],
    ['4--3-3', 'één koppelteken'],
    ['4-3-3-', 'één koppelteken'],
    ['4 3 3', 'zonder spaties'],
    ['vier', 'getallen met een koppelteken'],
  ])('refuses the formation of his own %s, at the text field, with the team in the sentence', (eigen, words) => {
    const checked = checkRecordForm(withFormations({ keuze: '4-3-3' }, { eigen, keuze: 'anders' }), context)

    expect(checked.plan).toBeUndefined()
    expect(checked.errors['formatie-zij-eigen']).toContain('Formatie van de tegenstander: ')
    expect(checked.errors['formatie-zij-eigen']).toContain(words)
  })

  it('asks for the formation when Anders is chosen and the text is empty', () => {
    const checked = checkRecordForm(withFormations({ eigen: '', keuze: 'anders' }), context)

    expect(checked.errors['formatie-wij-eigen']).toBe('Formatie van sc Heerenveen: Schrijf de formatie, zoals 4-3-3.')
    expect(checked.plan).toBeUndefined()
  })

  it('only counts the text with the choice Anders: with a formation from the list or none it is left alone', () => {
    const listed = checkRecordForm(withFormations({ eigen: '9-9-9', keuze: '4-3-3' }), context)
    const none = checkRecordForm(withFormations({ eigen: '9-9-9', keuze: '' }), context)

    expect(listed.errors).toEqual({})
    expect(listed.plan?.formations.ours).toBe('4-3-3')
    expect(none.errors).toEqual({})
    expect(none.plan?.formations.ours).toBeNull()
  })

  it('refuses a choice that is not in the list', () => {
    const checked = checkRecordForm(withFormations({ keuze: '4-3-4' }), context)

    expect(checked.errors['formatie-wij']).toBe(
      'Formatie van sc Heerenveen: Kies een formatie uit de lijst, Anders, of niets.',
    )
  })

  it('does not let a record that is bezig have a formation that can not be stored', () => {
    const checked = checkRecordForm(
      { ...withFormations({ eigen: '4-3-4', keuze: 'anders' }), status: 'bezig' },
      context,
    )

    expect(checked.plan).toBeUndefined()
  })

  it('puts the formation fields in the order of the page, before the lists of their team', () => {
    const order = errorOrder(record())

    expect(order.indexOf('formatie-wij')).toBeLessThan(order.indexOf('formatie-wij-eigen'))
    expect(order.indexOf('formatie-wij-eigen')).toBeLessThan(order.indexOf('speler-wij'))
    // Both line-ups stand before the goals, ours first.
    expect(order.indexOf('formatie-zij')).toBeGreaterThan(order.indexOf('speler-wij-1-rol'))
    expect(order.indexOf('speler-zij')).toBeLessThan(order.indexOf('doelpunt-wij'))
  })
})

describe('checkRecordForm for the shoot-out', () => {
  const cup: RecordMatch = {
    ...match,
    extraTime: true,
    goalsAgainst: 2,
    goalsFor: 2,
    penaltiesAgainst: 3,
    penaltiesFor: 4,
  }
  const kick = (fields: Row): Row => ({ ...emptyRow('serie'), ...fields })

  /** The squad has the ids from 100, so the rows of the line-up are 1 to 14. */
  const series = (): RecordValues => {
    const values = record({
      zij: { doelpunt: [goal({ minuut: '40', naam: 'Sibbing' }), goal({ minuut: '100', naam: 'Sibbing' })] },
    })

    values.wij.serie = [
      kick({ speler: '9', uitkomst: 'raak' }),
      kick({ speler: '10', uitkomst: 'raak' }),
      kick({ speler: '8', uitkomst: 'naast' }),
      kick({ speler: '7', uitkomst: 'raak' }),
      kick({ speler: '6', uitkomst: 'raak' }),
    ]
    values.zij.serie = ['raak', 'raak', 'naast', 'gestopt', 'raak'].map((uitkomst) => kick({ uitkomst }))

    return values
  }
  const check = (values: RecordValues, of: RecordMatch = cup) => checkRecordForm(values, { match: of, squad })
  const says = (values: RecordValues, id: string, message: RegExp, of: RecordMatch = cup) => {
    const checked = check(values, of)

    expect(checked.errors[id], id).toMatch(message)

    return checked
  }

  it('stores the kicks with their round, which follows the order of the rows of a team', () => {
    const checked = check(series())

    expect(checked.errors).toEqual({})
    expect(
      checked.plan?.shootout.filter((item) => item.ours).map((item) => [item.round, item.appearance, item.outcome]),
    ).toEqual([
      [1, 8, 'raak'],
      [2, 9, 'raak'],
      [3, 7, 'naast'],
      [4, 6, 'raak'],
      [5, 5, 'raak'],
    ])
    expect(checked.plan?.shootout.filter((item) => !item.ours).map((item) => [item.round, item.appearance])).toEqual([
      [1, null],
      [2, null],
      [3, null],
      [4, null],
      [5, null],
    ])
  })

  it('leaves out the rows nobody touched, so the rounds do not skip, and a match without kicks is right', () => {
    const values = series()

    values.wij.serie = [kick({}), ...values.wij.serie.slice(0, 1), kick({}), ...values.wij.serie.slice(1)]
    values.zij.serie = values.zij.serie.map((row) => row)

    const checked = check(values)

    expect(checked.errors).toEqual({})
    expect(checked.plan?.shootout.filter((item) => item.ours).map((item) => item.round)).toEqual([1, 2, 3, 4, 5])
    expect(
      check({ ...series(), wij: { ...series().wij, serie: [] }, zij: { ...series().zij, serie: [] } }).errors,
    ).toEqual({})
  })

  it('says a series needs the result of the shoot-out of the match, at the list of sc Heerenveen', () => {
    const checked = says(series(), 'serie-wij', /geen uitslag van de serie/u, {
      ...cup,
      penaltiesAgainst: null,
      penaltiesFor: null,
    })

    expect(checked.plan).toBeDefined()
  })

  it('says the kicks that went in must add up to the result, at the list of the team they are wrong for', () => {
    says(series(), 'serie-wij', /sc Heerenveen geven 4 raak en de uitslag van de serie is 5–3/u, {
      ...cup,
      penaltiesFor: 5,
    })

    const checked = says(series(), 'serie-zij', /De schoten van N\.E\.C\.|de tegenstander geven 3 raak/u, {
      ...cup,
      penaltiesAgainst: 2,
    })

    expect(checked.errors['serie-wij']).toBeUndefined()
  })

  it('says the teams may differ by one kick and not more', () => {
    const one = series()

    one.zij.serie.pop()
    expect(check(one, { ...cup, penaltiesAgainst: 2 }).errors).toEqual({})

    const two = series()

    two.zij.serie.splice(3, 2)
    says(two, 'serie-wij', /sc Heerenveen heeft 5 schoten en de tegenstander 3/u, { ...cup, penaltiesAgainst: 2 })
  })

  it('says a player kicks once, at his own kick', () => {
    const values = series()

    values.wij.serie[4] = kick({ speler: '9', uitkomst: 'raak' })

    const checked = says(values, 'serie-wij-5-speler', /Schot 5 van sc Heerenveen: Speler 9 schiet twee keer/u)

    expect(checked.plan).toBeDefined()
  })

  it('says a kick of sc Heerenveen needs a player, and one of the opponent when his side is complete', () => {
    const ours = series()

    ours.wij.serie[1] = kick({ uitkomst: 'raak' })
    says(ours, 'serie-wij-2-speler', /geen speler die schoot/u)

    // A side that is not complete may leave the player out; one that is complete may not.
    expect(check(series()).errors).toEqual({})
    says({ ...series(), tegenstander: 'ja' }, 'serie-zij-1-speler', /geen speler die schoot/u)
  })

  it('says to choose a player of the record, and an outcome', () => {
    const unknown = series()

    unknown.wij.serie[0] = kick({ speler: '30', uitkomst: 'raak' })

    const checked = says(unknown, 'serie-wij-1-speler', /in de opstelling of op de bank/u)

    expect(checked.plan).toBeUndefined()

    const open = series()

    open.zij.serie[2] = kick({ speler: '', uitkomst: '' })
    open.zij.serie[1] = kick({ uitkomst: 'later' })
    says(open, 'serie-zij-2-uitkomst', /kies raak, naast of gestopt/u)
  })

  it('warns about a kicker who was not on the pitch at the end, and still stores the record', () => {
    const values = series()

    values.wij.wissel = [sub({ erin: '12', eruit: '9', minuut: '80' })]

    const checked = check(values)

    expect(checked.errors).toEqual({})
    expect(checked.plan).toBeDefined()
    expect(checked.warnings['serie-wij']).toEqual([
      'Schot 1 van sc Heerenveen: Speler 9 schiet in de strafschoppenserie, maar stond aan het einde van de wedstrijd niet op het veld.',
    ])
  })

  it('refuses more kicks than the database holds for a team', () => {
    const values = series()

    values.zij.serie = Array.from({ length: 51 }, () => kick({ uitkomst: 'naast' }))
    says(values, 'serie-zij-51-speler', /hoogstens 50 schoten per team/u)
  })

  it('puts the lists of the kicks after the missed penalties of their team in the order of the page', () => {
    const order = errorOrder(series())

    expect(order.indexOf('serie-wij')).toBeGreaterThan(order.indexOf('strafschop-wij'))
    expect(order.indexOf('serie-wij-1-uitkomst')).toBeGreaterThan(order.indexOf('serie-wij-1-speler'))
    expect(order.indexOf('serie-wij')).toBeGreaterThan(order.indexOf('strafschop-zij'))
  })
})

describe('the lists of a substitution without a minute', () => {
  it('leave the cards out, so a substitute who was sent off later is still on the bench', () => {
    const values = record({
      wij: {
        kaart: [{ ...emptyRow('kaart'), minuut: '80', soort: 'rood', speler: '12' }],
        wissel: [sub({ erin: '12', eruit: '11', minuut: '' })],
      },
    })

    expect(squadOnRows(values, 'wij', 0).bench.has('12')).toBe(true)
  })
})
