import { describe, expect, it } from 'vitest'

import { type BarChartSlice, barChartSliceSteps, drawnSlices, isRowOf } from './slices'

const places = {
  from0: null,
  from8: null,
  from12: null,
  from18: null,
  from20: null,
  from32: null,
  from56: null,
}
const slice = (from: number, to: number, apart?: boolean): BarChartSlice => ({
  ...(apart === undefined ? {} : { apart }),
  from,
  name: 'Naam',
  places,
  to,
})

describe('drawnSlices', () => {
  it('turns places into percent of the plot, with two decimals', () => {
    expect(drawnSlices([slice(2.253, 14)], 37)).toEqual([{ from: 6.09, index: 0, tint: 0, to: 37.84 }])
  })

  it('cuts a slice at the ends of the chart and leaves out one that does not reach into it', () => {
    expect(drawnSlices([slice(-2, 3), slice(9, 12), slice(10, 14), slice(10, 10), slice(6, 4)], 10)).toEqual([
      { from: 0, index: 0, tint: 0, to: 30 },
      { from: 90, index: 1, tint: 1, to: 100 },
    ])
  })

  it('keeps the index of the slice in the list the page gave, also where one before it is left out', () => {
    expect(drawnSlices([slice(20, 30), slice(1, 2)], 10).map((drawn) => drawn.index)).toEqual([1])
  })

  it('changes the tint from one slice to the next, and a slice apart does not count', () => {
    expect(
      drawnSlices([slice(0, 1), slice(1, 2), slice(2, 3, true), slice(3, 4), slice(4, 5)], 10).map(
        (drawn) => drawn.tint,
      ),
    ).toEqual([0, 1, 0, 0, 1])
  })

  it('has no slices for a chart without places', () => {
    expect(drawnSlices([slice(0, 1)], 0)).toEqual([])
  })
})

describe('isRowOf', () => {
  it('names each step after the width it starts at', () => {
    for (const [step, { fromRem }] of Object.entries(barChartSliceSteps)) {
      expect(step).toBe(`from${fromRem}`)
    }
  })

  it('accepts the rows a step has room for, counted from 0, and no other', () => {
    expect(barChartSliceSteps.from0.rows).toBe(5)
    expect(barChartSliceSteps.from56.rows).toBe(4)
    expect(isRowOf('from0', { row: 4 })).toBe(true)
    expect(isRowOf('from0', { row: 5 })).toBe(false)
    expect(isRowOf('from56', { row: 3 })).toBe(true)
    expect(isRowOf('from56', { row: 4 })).toBe(false)
    expect(isRowOf('from56', { row: -1 })).toBe(false)
    expect(isRowOf('from56', { row: 1.5 })).toBe(false)
    expect(isRowOf('from56', null)).toBe(false)
  })
})
