import { describe, expect, it } from 'vitest'

import { axisLabels, axisLabelsFitFrom, axisLabelWidths, barLabelsFitFrom, sideNumbersRoom } from './axis'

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
    // Seven years, five places apart, of 34 places: all seven from 26rem, four from 12rem.
    expect(axisLabelWidths(years(7, 5), 34)).toEqual([0, 26, 12, 26, 0, 26, 12])
  })

  it('shows them all from a wider chart when they are closer together', () => {
    // Five places of 38: all seven from 32rem, and every fourth already from 8rem.
    expect(axisLabelWidths(years(7, 5), 38)).toEqual([0, 32, 12, 32, 8, 32, 12])
  })

  it('has no width for a year that never has room, and always shows the first', () => {
    const widths = axisLabelWidths(years(11, 5), 120)

    expect(widths[0]).toBe(0)
    expect(widths.filter((_, index) => index % 2 === 1)).toEqual([null, null, null, null, null])
  })

  it('goes by the smallest distance between two numbers, as the seasons of a chart differ', () => {
    // The second and third year are one place apart, the others far.
    const labels = [0.5, 20, 21, 38].map((at) => ({ at, text: '2000' }))

    expect(axisLabelWidths(labels, 40)).toEqual([0, null, 8, null])
  })

  it('needs more room for a longer text', () => {
    const labels = [0.5, 5.5].map((at) => ({ at, text: '2000' }))

    expect(axisLabelWidths(labels, 20)).toEqual([0, 15])
    expect(
      axisLabelWidths(
        labels.map((label) => ({ ...label, text: '2000/01' })),
        20,
      ),
    ).toEqual([0, 20])
  })

  it('has nothing without numbers, and keeps one number at every width', () => {
    expect(axisLabelWidths([], 10)).toEqual([])
    expect(axisLabelWidths([{ at: 0.5, text: '1990' }], 100)).toEqual([0])
  })

  it('needs more room when the first and the last number stay inside the plot', () => {
    const labels = [0.5, 2.5].map((at) => ({ at, text: '2000/01' }))

    expect(axisLabelWidths(labels, 3)).toEqual([0, 8])
    expect(
      axisLabelWidths(
        [
          { ...labels[0]!, edge: 'first' },
          { ...labels[1]!, edge: 'last' },
        ],
        3,
      ),
    ).toEqual([0, 12])
  })

  it('shows numbers on a wide chart that have no room on a chart of 26rem', () => {
    expect(axisLabelWidths(years(7, 5), 50)).toEqual([0, 40, 18, 40, 8, 40, 18])
  })
})

describe('axisLabelsFitFrom', () => {
  /** A year every five places, from the middle of the first. */
  const years = (count: number) =>
    Array.from({ length: count }, (_, index) => ({ at: index * 5 + 0.5, text: String(1990 + index * 5) }))

  it('gives the narrowest width at which all numbers have room, from the width asked for', () => {
    expect(axisLabelsFitFrom(years(7), 34)).toBe(26)
    expect(axisLabelsFitFrom(years(7), 34, 32)).toBe(32)
  })

  it('has no width when they have no room on the widest chart', () => {
    expect(axisLabelsFitFrom(years(11), 400)).toBeNull()
  })
})

describe('barLabelsFitFrom', () => {
  it('shows the texts above single bars from the width that has room for the widest', () => {
    expect(barLabelsFitFrom(['7', '14'], 6, 'single')).toBe(12)
    expect(barLabelsFitFrom(['100'], 40, 'single')).toBeNull()
  })

  it('needs room for two texts side by side above a pair', () => {
    expect(barLabelsFitFrom(['459', '425'], 5, 'pair')).toBe(20)
  })

  it('never shows a text above a pair that is wider than two bars', () => {
    expect(barLabelsFitFrom(['12345', '1'], 5, 'pair')).toBeNull()
  })
})

describe('the room of the numbers at the side', () => {
  it('leaves fewer optional numbers where they take a part of a narrow chart', () => {
    const labels = Array.from({ length: 7 }, (_, index) => ({ at: index * 5 + 0.5, text: String(1990 + index * 5) }))

    expect(axisLabelWidths(labels, 34, sideNumbersRoom)[0]).toBe(0)
    axisLabelWidths(labels, 34, sideNumbersRoom).forEach((width, index) => {
      const without = axisLabelWidths(labels, 34)[index]!

      expect(width === null || width >= without).toBe(true)
    })
  })
})
