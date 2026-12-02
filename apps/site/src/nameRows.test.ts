import { barChartSliceSteps } from '@fansite/design-system'
import { describe, expect, it } from 'vitest'

import { coachSlicesOf } from './coachSlices'
import { plotWidths } from './name-plots'
import { nameGap, nameRowsOf, widthOfName } from './nameRows'
import { realCoaches } from './test-coaches'

const now = new Date('2026-12-02T14:00:00Z')
const steps = ['narrow', 'medium', 'wide'] as const

const slices = nameRowsOf(coachSlicesOf(realCoaches, '1990/91', now), 37)

/** Where each name on a step stands in its row, in pixels from the start of the plot. */
const standing = (step: (typeof steps)[number]) =>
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

  it('takes the widest letter for a letter that is not in the table', () => {
    expect(widthOfName('中', 12, false)).toBeGreaterThan(widthOfName('i', 12, false))
  })
})

describe('nameRowsOf, with the 18 real periods', () => {
  it('keeps the slices as they are and gives each the three steps', () => {
    expect(slices).toHaveLength(18)
    expect(slices.map(({ name }) => name)).toEqual(coachSlicesOf(realCoaches, '1990/91', now).map(({ name }) => name))

    for (const { places } of slices) {
      expect(Object.keys(places).toSorted()).toEqual(['medium', 'narrow', 'wide'])
    }
  })

  it('shows all 18 names on the wide chart, in four rows', () => {
    const names = standing('wide')

    expect(names).toHaveLength(18)
    expect(Math.max(...names.map(({ row }) => row))).toBeLessThan(barChartSliceSteps.wide.rows)
  })

  it('leaves out names on the chart of a phone and says which', () => {
    expect(
      slices.filter(({ places }) => places.narrow === null).map(({ from, name }) => `${name} ${Math.floor(from)}`),
    ).toEqual(['De Haan 25', 'Tobiassen 31', 'Van Wonderen 32', 'Van Persie 34', 'Brugge 34'])
  })

  it.each(steps)('has no two names that touch on the %s chart', (step) => {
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

  it('has fewer names on a smaller chart', () => {
    expect(standing('narrow').length).toBeLessThanOrEqual(standing('medium').length)
    expect(standing('medium').length).toBeLessThanOrEqual(standing('wide').length)
  })

  it('places the permanent coaches first, so an interim name is the one that goes', () => {
    const left = slices.filter(({ places }) => places.narrow === null)

    // The permanent coaches that stay out are the ones with no room, and the interim ones go
    // before them wherever there is a choice.
    expect(left.filter(({ apart }) => apart !== true).map(({ name }) => name)).toEqual(['Van Wonderen', 'Van Persie'])
    expect(slices.find(({ name }) => name === 'De Jonge')?.places.narrow).not.toBeNull()
  })

  it('puts a name that would pass the right edge at the edge', () => {
    const veldman = slices.at(-1)!

    expect(veldman.places.narrow).toEqual({ end: true, row: 0 })
    expect(veldman.places.wide).toEqual({ row: 2 })
  })

  it('puts the interim periods in order of length, the longest first, in the first free row', () => {
    const interim = [
      { apart: true, from: 0, name: 'Lang', to: 10 },
      { apart: true, from: 0, name: 'Kort', to: 1 },
    ]
    const [kort, lang] = nameRowsOf([interim[1]!, interim[0]!], 37)

    // Both start at the start of the chart: the longer period takes the first row.
    expect(lang!.places.wide).toEqual({ row: 0 })
    expect(kort!.places.wide).toEqual({ row: 1 })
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

    expect(rows.at(-1)!.places).toEqual({ medium: null, narrow: null, wide: null })
    // Only four rows on the wide chart for names that start at the same place.
    expect(rows.slice(0, 8).filter(({ places }) => places.wide !== null)).toHaveLength(4)
    expect(rows.slice(0, 8).filter(({ places }) => places.narrow !== null)).toHaveLength(5)
  })
})
