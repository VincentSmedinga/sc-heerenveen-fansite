import type { PublicStaff } from '@fansite/db/queries'

import { describe, expect, it } from 'vitest'

import { coachPeriod, staffGroups } from './staff-groups'

const coach = (
  name: string,
  startDate: string,
  endDate: null | string,
  { interim = false, precision = 'day' as PublicStaff['startPrecision'] } = {},
): PublicStaff => ({
  endDate,
  endPrecision: endDate === null ? null : precision,
  interim,
  name,
  startDate,
  startPrecision: precision,
  wikipediaPage: null,
})

const member = (functionId: number, name: string, singular: string, plural: string) => ({
  functionId,
  name,
  plural,
  singular,
  source: 'redactie' as const,
})

describe('coachPeriod', () => {
  it.each([
    ['left in the season', coach('A', '2020-07-01', '2027-03-14'), 'tot 14 mrt'],
    ['came in the season', coach('A', '2027-03-15', null), 'vanaf 15 mrt'],
    ['did both', coach('A', '2026-09-01', '2027-02-03', { interim: true }), '1 sep tot 3 feb, interim'],
    ['came as interim', coach('A', '2027-03-15', null, { interim: true }), 'vanaf 15 mrt, interim'],
    ['knows the month', coach('A', '2020-07-01', '2026-10-01', { precision: 'month' }), 'tot okt'],
    ['knows the year', coach('A', '2027-01-01', null, { precision: 'year' }), undefined],
    ['served the whole season', coach('A', '2020-07-01', '2027-06-30'), undefined],
  ])('says for one who %s: %s', (_, one, text) => {
    expect(coachPeriod(one, '2026/27')).toBe(text)
  })
})

describe('staffGroups', () => {
  it('puts the head coaches first and then the functions in the order of the rows', () => {
    const groups = staffGroups(
      [coach('Henk de Vries', '2020-07-01', '2027-03-14'), coach('Piet Jansen', '2027-03-15', null)],
      [
        member(2, 'Anna Bos', 'Assistent-trainer', 'Assistent-trainers'),
        member(2, 'Bert Kok', 'Assistent-trainer', 'Assistent-trainers'),
        member(1, 'Cor Mol', 'Verzorger', 'Verzorgers'),
      ],
      '2026/27',
    )

    expect(groups.map((group) => [group.label, group.people.map((person) => person.surname)])).toEqual([
      ['Hoofdtrainers', ['de Vries', 'Jansen']],
      ['Assistent-trainers', ['Bos', 'Kok']],
      ['Verzorger', ['Mol']],
    ])
    expect(groups[0]!.people.map((person) => person.period)).toEqual(['tot 14 mrt', 'vanaf 15 mrt'])
  })

  it('gives an only head coach the name alone, in the singular', () => {
    const groups = staffGroups([coach('Henk de Vries', '2027-03-15', null, { interim: true })], [], '2026/27')

    expect(groups).toEqual([
      expect.objectContaining({ label: 'Hoofdtrainer', people: [expect.objectContaining({ period: undefined })] }),
    ])
  })

  it('is empty without a head coach and staff', () => {
    expect(staffGroups([], [], '2026/27')).toEqual([])
  })
})
