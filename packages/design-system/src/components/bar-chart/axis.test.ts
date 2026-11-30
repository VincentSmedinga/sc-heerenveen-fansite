import { describe, expect, it } from 'vitest'

import { axisLabels, axisLabelWidths } from './axis'

/** The numbers (counted from 1) a narrow and a wide chart show. */
const numbersOf = (slots: number) => {
  const labels = axisLabels(slots)

  return {
    narrow: labels.filter((label) => label.narrow).map((label) => label.slot + 1),
    wide: labels.map((label) => label.slot + 1),
  }
}

describe('axisLabels', () => {
  it('shows 1, 10, 20 and 30 on a narrow chart of a season, and 1, 5, 10 to 30 and 34 on a wide one', () => {
    expect(numbersOf(34)).toEqual({
      narrow: [1, 10, 20, 30],
      wide: [1, 5, 10, 15, 20, 25, 30, 34],
    })
  })

  it('leaves out the last number when it would touch the one before it', () => {
    expect(numbersOf(32).wide).toEqual([1, 5, 10, 15, 20, 25, 30])
    expect(numbersOf(33).wide).toEqual([1, 5, 10, 15, 20, 25, 30, 33])
  })

  it('has no number twice', () => {
    expect(numbersOf(35).wide).toEqual([1, 5, 10, 15, 20, 25, 30, 35])
  })

  it('counts from the place the numbers start at, without the number one step after it and without the last', () => {
    const from = axisLabels(37, 3)

    expect(from.filter((label) => label.narrow).map((label) => label.slot)).toEqual([3, 23, 33])
    expect(from.map((label) => label.slot)).toEqual([3, 13, 18, 23, 28, 33])
  })

  it('has no number before the place the numbers start at, and none past the end', () => {
    expect(axisLabels(5, 4)).toEqual([{ narrow: true, slot: 4 }])
    expect(axisLabels(4, 4)).toEqual([])
  })

  it('numbers a short chart too, and an empty one not at all', () => {
    expect(numbersOf(1)).toEqual({ narrow: [1], wide: [1] })
    expect(numbersOf(12)).toEqual({ narrow: [1, 10], wide: [1, 5, 10] })
    expect(axisLabels(0)).toEqual([])
  })
})

describe('axisLabelWidths', () => {
  /** A year every `step` places, from the middle of the first. */
  const years = (count: number, step: number) =>
    Array.from({ length: count }, (_, index) => ({ at: index * step + 0.5, text: String(1990 + index * 5) }))

  it('shows every year at every width when they all have room on the narrowest chart', () => {
    expect(axisLabelWidths(years(2, 10), 12)).toEqual([0, 0])
  })

  it('leaves out every second year, and then every second of those, on narrower charts', () => {
    // Seven years, five places apart, of 34 places: all seven from 24rem, four from 12rem.
    expect(axisLabelWidths(years(7, 5), 34)).toEqual([0, 24, 12, 24, 0, 24, 12])
  })

  it('shows them all from a wider chart when they are closer together', () => {
    // Five places of 38: all seven need the widest of the widths.
    expect(axisLabelWidths(years(7, 5), 38)).toEqual([0, 26, 12, 26, 0, 26, 12])
  })

  it('has no width for a year that never has room, and always shows the first', () => {
    const widths = axisLabelWidths(years(11, 5), 60)

    expect(widths[0]).toBe(0)
    expect(widths.filter((_, index) => index % 2 === 1)).toEqual([null, null, null, null, null])
  })

  it('goes by the smallest distance between two numbers, as the seasons of a chart differ', () => {
    // The second and third year are three places apart, the others far.
    const labels = [0.5, 20, 23, 38].map((at) => ({ at, text: '2000' }))

    expect(axisLabelWidths(labels, 40)).toEqual([0, null, 0, null])
  })

  it('needs more room for a longer text', () => {
    const labels = [0.5, 5.5].map((at) => ({ at, text: '2000' }))

    expect(axisLabelWidths(labels, 20)).toEqual([0, 12])
    expect(
      axisLabelWidths(
        labels.map((label) => ({ ...label, text: '2000/01' })),
        20,
      ),
    ).toEqual([0, 18])
  })

  it('has nothing without numbers, and keeps one number at every width', () => {
    expect(axisLabelWidths([], 10)).toEqual([])
    expect(axisLabelWidths([{ at: 0.5, text: '1990' }], 100)).toEqual([0])
  })
})
