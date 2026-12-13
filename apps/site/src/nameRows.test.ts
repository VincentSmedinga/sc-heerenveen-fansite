import { type BarChartSliceStep, barChartSliceSteps, readerLetterSpacing } from '@fansite/design-system'
import { describe, expect, it } from 'vitest'

import { coachSlicesOf } from './coachSlices'
import { plotWidths } from './name-plots'
import { nameGap, nameRowsOf, widthOfName } from './nameRows'
import { realCoaches } from './test-coaches'

const now = new Date('2026-12-02T14:00:00Z')
const steps = Object.keys(barChartSliceSteps) as BarChartSliceStep[]

const slices = nameRowsOf(coachSlicesOf(realCoaches, '1990/91', now), 37)

/** Where each name on a step stands in its row, in pixels from the start of the plot. */
const standing = (step: BarChartSliceStep) =>
  slices.flatMap(({ apart, from, name, places }) => {
    const place = places[step]

    if (place === null) {
      return []
    }

    const plot = plotWidths[step]
    const width = widthOfName(name, barChartSliceSteps[step].sizePx, apart === true)
    const start = place.end === true ? plot - width : (from / 37) * plot + 3

    return [{ end: start + width, name, row: place.row, start }]
  })

/** The names on a step that are left out, each with the place where its slice begins. */
const leftOut = (step: BarChartSliceStep) =>
  slices.filter(({ places }) => places[step] === null).map(({ from, name }) => `${name} ${Math.floor(from)}`)

describe('widthOfName', () => {
  it('adds the width of the letters, in the size asked for', () => {
    expect(widthOfName('Jans', 12, false)).toBeCloseTo(widthOfName('Jans', 24, false) / 2, 5)
    expect(widthOfName('Veldman', 12, false)).toBeGreaterThan(widthOfName('Jans', 12, false))
  })

  it('has real widths: a name of 12 pixels is a few dozen pixels wide', () => {
    expect(widthOfName('Van Persie', 12, false)).toBeGreaterThan(50)
    expect(widthOfName('Van Persie', 12, false)).toBeLessThan(80)
  })

  it('reads the table of the italic for an italic name', () => {
    // The letters of the italic are as wide as the roman ones; some signs are not.
    expect(widthOfName('%', 12, true)).not.toBe(widthOfName('%', 12, false))
  })

  it('counts the letter spacing a reader may set (WCAG 1.4.12) after each letter', () => {
    const difference = widthOfName('Veldman', 24, false) - widthOfName('Veldman', 12, false)
    const letters = 'Veldman'.length

    expect(widthOfName('Veldman', 12, false)).toBeCloseTo(difference, 5)
    expect(widthOfName('Veldman', 12, false)).toBeGreaterThan(letters * readerLetterSpacing * 12)
    expect(widthOfName('ii', 12, false) - widthOfName('i', 12, false)).toBeGreaterThan(readerLetterSpacing * 12)
  })

  it('takes the widest letter for a letter that is not in the table', () => {
    expect(widthOfName('中', 12, false)).toBeGreaterThan(widthOfName('i', 12, false))
  })
})

describe('nameRowsOf, with the 18 real periods', () => {
  it('keeps the slices as they are and gives each every step', () => {
    expect(slices).toHaveLength(18)
    expect(slices.map(({ name }) => name)).toEqual(coachSlicesOf(realCoaches, '1990/91', now).map(({ name }) => name))

    for (const { places } of slices) {
      expect(Object.keys(places)).toEqual(steps)
    }
  })

  it('works out the narrowest step for a phone of 320 pixels with text at 200%, about 6rem', () => {
    expect(plotWidths.from0 / 16).toBeGreaterThan(5.8)
    expect(plotWidths.from0 / 16).toBeLessThan(6)
  })

  it('shows more names on a wider chart, up to all 18 in four rows', () => {
    expect(steps.map((step) => [step, standing(step).length])).toEqual([
      ['from0', 6],
      ['from8', 7],
      ['from12', 10],
      ['from18', 12],
      ['from20', 13],
      ['from32', 16],
      ['from56', 18],
    ])
    expect(Math.max(...standing('from56').map(({ row }) => row))).toBeLessThan(barChartSliceSteps.from56.rows)
  })

  it('leaves out names on the chart of a phone of 320 pixels and says which', () => {
    expect(leftOut('from12')).toEqual([
      'De Jonge 19',
      'Everse 19',
      'De Haan 25',
      'Olde Riekerink 28',
      'Tobiassen 31',
      'Van Wonderen 32',
      'Van Persie 34',
      'Brugge 34',
    ])
  })

  it.each(steps)('has no two names that touch on the chart %s, with the letter spacing', (step) => {
    const names = standing(step)

    for (const [index, one] of names.entries()) {
      expect(one.row).toBeLessThan(barChartSliceSteps[step].rows)
      expect(one.start).toBeGreaterThanOrEqual(0)
      expect(one.end).toBeLessThanOrEqual(plotWidths[step] + 0.001)

      for (const other of names.slice(index + 1)) {
        if (one.row === other.row) {
          expect(
            one.end + nameGap <= other.start || other.end + nameGap <= one.start,
            `${one.name} and ${other.name}`,
          ).toBe(true)
        }
      }
    }
  })

  it.each(steps)('gives the current head coach a row on the chart %s, at the right edge', (step) => {
    expect(slices.at(-1)!.places[step]).toEqual({ end: true, row: 0 })
  })

  it('places the current head coach first, then the permanent ones, so an interim name is the one that goes', () => {
    const interim = (name: string, from: number) => ({ apart: true, from, name, to: from + 1 })
    const permanent = (name: string, from: number) => ({ apart: false, from, name, to: from + 1 })
    const crowded = [
      ...Array.from({ length: 4 }, (_, index) => permanent(`Vast ${index}`, index * 0.01)),
      interim('Inval', 0.05),
      permanent('Nu', 0.06),
    ]
    const rows = nameRowsOf(crowded, 37)

    // Five rows: the last slice takes the first, and the older interim name has none.
    expect(rows.at(-1)!.places.from12).toEqual({ row: 0 })
    expect(rows.at(-2)!.places.from12).toBeNull()
    expect(rows.slice(0, 4).map(({ places }) => places.from12?.row)).toEqual([1, 2, 3, 4])
  })

  it('takes the last slice that reaches into the chart for the current head coach', () => {
    const [before, last, outside] = nameRowsOf(
      [
        { apart: false, from: 0, name: 'Eerder', to: 1 },
        { apart: false, from: 0.01, name: 'Laatste', to: 2 },
        { apart: false, from: 40, name: 'Buiten', to: 41 },
      ],
      37,
    )

    expect(last!.places.from56).toEqual({ row: 0 })
    expect(before!.places.from56).toEqual({ row: 1 })
    expect(outside!.places.from56).toBeNull()
  })

  it('leaves out a name that is wider than the plot, also at the right edge', () => {
    const [long] = nameRowsOf([{ apart: false, from: 36, name: 'Een heel lange achternaam', to: 37 }], 37)

    expect(long!.places.from0).toBeNull()
    expect(long!.places.from56).toEqual({ end: true, row: 0 })
  })

  it('puts the interim periods in order of length, the longest first, in the first free row', () => {
    const interim = [
      { apart: true, from: 0, name: 'Lang', to: 10 },
      { apart: true, from: 0, name: 'Kort', to: 1 },
    ]
    const current = { apart: false, from: 30, name: 'Nu', to: 37 }
    const [kort, lang] = nameRowsOf([interim[1]!, interim[0]!, current], 37)

    // Both start at the start of the chart: the longer period takes the first row.
    expect(lang!.places.from56).toEqual({ row: 0 })
    expect(kort!.places.from56).toEqual({ row: 1 })
  })

  it('leaves out a slice that is outside the chart and a name that finds no row', () => {
    const crowded = Array.from({ length: 8 }, (_, index) => ({
      apart: false,
      from: index * 0.01,
      name: `Naam ${index}`,
      to: index * 0.01 + 0.01,
    }))
    const outside = { apart: false, from: 40, name: 'Buiten', to: 41 }
    const rows = nameRowsOf([...crowded, outside], 37)

    expect(Object.values(rows.at(-1)!.places)).toEqual(steps.map(() => null))
    // Only four rows on the widest chart for names that start at the same place.
    expect(rows.slice(0, 8).filter(({ places }) => places.from56 !== null)).toHaveLength(4)
    expect(rows.slice(0, 8).filter(({ places }) => places.from12 !== null)).toHaveLength(5)
  })
})
