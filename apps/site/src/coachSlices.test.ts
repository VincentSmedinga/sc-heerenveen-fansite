import { describe, expect, it } from 'vitest'

import { coachSlicesOf, placeOnChart, surnameOf } from './coachSlices'
import { realCoaches } from './test-coaches'

/** The afternoon of Wednesday 2 December 2026, in the season 2026/27. */
const now = new Date('2026-12-02T14:00:00Z')

describe('placeOnChart', () => {
  it('puts the start of a season on its place and a moment in it that part of the way further', () => {
    expect(placeOnChart(new Date('1990-07-01T00:00:00Z'), 1990)).toBe(0)
    expect(placeOnChart(new Date('1991-07-01T00:00:00Z'), 1990)).toBe(1)
    // A season runs from 1 July to 30 June: 30 June is its last day, and 1 July starts the
    // next.
    expect(placeOnChart(new Date('1991-06-30T12:00:00Z'), 1990)).toBeCloseTo(0.999, 2)
  })

  it('puts 1 October 1992 a quarter into 1992/93', () => {
    expect(placeOnChart(new Date('1992-10-01T00:00:00Z'), 1990)).toBeCloseTo(2.25, 2)
  })
})

describe('coachSlicesOf, with the 18 real periods', () => {
  const slices = coachSlicesOf(realCoaches, '1990/91', now)

  it('has a slice for each head coach, the oldest first, with the surname as its name', () => {
    expect(slices).toHaveLength(18)
    expect(slices.map(({ name }) => name)).toEqual([
      'Korbach',
      'De Haan',
      'Verbeek',
      'Sollied',
      'De Jonge',
      'Everse',
      'Jans',
      'Van Basten',
      'Lodeweges',
      'De Haan',
      'Streppel',
      'Olde Riekerink',
      'Jansen',
      'Tobiassen',
      'Van Wonderen',
      'Van Persie',
      'Brugge',
      'Veldman',
    ])
  })

  it('has slices that follow each other, without an overlap and without a gap', () => {
    for (const [index, slice] of slices.entries()) {
      expect(slice.to).toBeGreaterThanOrEqual(slice.from)

      if (index > 0) {
        expect(slice.from).toBe(slices[index - 1]!.to)
      }
    }
  })

  it('begins where the first period begins and ends today', () => {
    expect(slices[0]!.from).toBe(0)
    // 2 December 2026 is 154 days into the season 2026/27, which is the 37th place of the
    // chart.
    expect(slices.at(-1)!.to).toBeCloseTo(36 + 154.58 / 365, 2)
  })

  it('has 5 interim periods, which come along as slices of their own', () => {
    expect(slices.filter(({ apart }) => apart).map(({ name }) => name)).toEqual([
      'De Jonge',
      'Everse',
      'De Haan',
      'Tobiassen',
      'Brugge',
    ])
  })

  it('starts the second coach on 1 October 1992, where the first one ended', () => {
    expect(slices[0]!.to).toBeCloseTo(2.252, 3)
    expect(slices[1]!.from).toBe(slices[0]!.to)
  })

  it('closes the gap of days between 3 and 5 February 2010 at the end of the earlier coach', () => {
    // The slice of Jan de Jonge ends at the end of 3 February, and Everse starts there.
    const day = 1 / 365
    const ended = placeOnChart(new Date('2010-02-04T00:00:00Z'), 1990)

    expect(slices[4]!.to).toBeCloseTo(ended, 10)
    expect(slices[5]!.from).toBeCloseTo(ended, 10)
    expect(slices[5]!.from).toBeLessThan(placeOnChart(new Date('2010-02-05T00:00:00Z'), 1990) + day)
  })

  it('lets a coach who served out the season end where the next season begins, and his successor begin there', () => {
    // Jans to 30 June 2012 and Van Basten from July 2012; Streppel to 30 June 2018 and Olde
    // Riekerink from "2018" (#1973).
    expect(slices[6]!.name).toBe('Jans')
    expect(slices[6]!.to).toBeCloseTo(22, 10)
    expect(slices[7]!.from).toBeCloseTo(22, 10)
    expect(slices[10]!.name).toBe('Streppel')
    expect(slices[10]!.to).toBeCloseTo(28, 10)
    expect(slices[11]!.from).toBeCloseTo(28, 10)
  })

  it('does not let a period that began on a month or a year overlap the one before', () => {
    // Lodeweges began "in 2014", but Van Basten had the job until July 2014.
    expect(slices[8]!.from).toBe(slices[7]!.to)
    expect(slices[8]!.from).toBeCloseTo(24, 5)
    // Van Persie began "in 2024", and Van Wonderen left on 30 June 2024.
    expect(slices[15]!.from).toBeCloseTo(34, 5)
  })

  it('gives the head coach of 47 days a slice, which is not empty', () => {
    const brugge = slices[16]!

    expect(brugge.name).toBe('Brugge')
    expect(brugge.to).toBeGreaterThan(brugge.from)
    // From the end of Van Persie on 23 February to the end of 20 March 2025: 25 days.
    expect((brugge.to - brugge.from) * 365).toBeCloseTo(25, 0)
  })

  it('puts a boundary at the start of the next period when the earlier one has no end', () => {
    const open = coachSlicesOf(
      [{ ...realCoaches[0]!, endDate: null, endPrecision: null }, { ...realCoaches[1]! }],
      '1990/91',
      now,
    )

    expect(open[0]!.to).toBeCloseTo(2.252, 3)
  })

  it('is empty without a head coach', () => {
    expect(coachSlicesOf([], '1990/91', now)).toEqual([])
  })

  it('does not let a boundary go back when a period ended before it began', () => {
    const odd = coachSlicesOf(
      [
        { ...realCoaches[0]!, endDate: '1990-01-01', endPrecision: 'day' },
        { ...realCoaches[1]!, startDate: '1992-10-01' },
      ],
      '1990/91',
      now,
    )

    expect(odd[0]!.to).toBeGreaterThanOrEqual(odd[0]!.from)
  })
})

describe('surnameOf', () => {
  it('gives the surname with a capital, with its prefix', () => {
    expect(surnameOf('Foppe de Haan')).toBe('De Haan')
    expect(surnameOf('Robin van Persie')).toBe('Van Persie')
    expect(surnameOf('Jan Olde Riekerink')).toBe('Olde Riekerink')
    expect(surnameOf('Veldman')).toBe('Veldman')
  })
})
