import { describe, expect, it } from 'vitest'

import { labelGap, pointAt, scaleFloor, scalesOf, slicePath, slicesOf, spreadAngles } from './geometry'

describe('slicesOf', () => {
  it('gives each value a slice as wide as its share of 360 degrees, from the top and clockwise', () => {
    expect(slicesOf([1, 1, 2])).toEqual([
      { end: 90, index: 0, middle: 45, start: 0, value: 1 },
      { end: 180, index: 1, middle: 135, start: 90, value: 1 },
      { end: 360, index: 2, middle: 270, start: 180, value: 2 },
    ])
  })

  it('gives no slice to a value of zero, and the others keep their index', () => {
    expect(slicesOf([0, 3, 0, 1]).map(({ end, index, start }) => ({ end, index, start }))).toEqual([
      { end: 270, index: 1, start: 0 },
      { end: 360, index: 3, start: 270 },
    ])
  })

  it('gives no slice without a value above zero', () => {
    expect(slicesOf([])).toEqual([])
    expect(slicesOf([0, 0, 0])).toEqual([])
  })
})

describe('pointAt', () => {
  it('measures the angle clockwise from the top', () => {
    const top = pointAt(0, 10)
    const right = pointAt(90, 10)

    expect(top.x).toBeCloseTo(120)
    expect(top.y).toBeCloseTo(110)
    expect(right.x).toBeCloseTo(130)
    expect(right.y).toBeCloseTo(120)
  })
})

describe('slicePath', () => {
  it('is an outline of an arc outside, a line, an arc inside and back', () => {
    expect(slicePath({ end: 90, start: 0 })).toMatch(
      /^M [\d. ]+ A 82 82 0 0 1 [\d. ]+ L [\d. ]+ A 52 52 0 0 0 [\d. ]+ Z$/u,
    )
  })

  it('uses the large arc for a slice of more than half the ring', () => {
    expect(slicePath({ end: 270, start: 0 })).toMatch(/A 82 82 0 1 1 .* A 52 52 0 1 0/u)
  })

  it('has two rings for a slice that fills the ring', () => {
    expect(slicePath({ end: 360, start: 0 }).match(/M /gu)).toHaveLength(2)
  })
})

describe('labelGap', () => {
  it('is 24 degrees while the values fit that way, and else a little less than an even share', () => {
    expect(labelGap(0)).toBe(24)
    expect(labelGap(6)).toBe(24)
    expect(labelGap(18)).toBe(19)
  })
})

describe('spreadAngles', () => {
  it('leaves angles that are far enough apart where they are', () => {
    expect(spreadAngles([10, 100, 200, 300], 40)).toEqual([10, 100, 200, 300])
  })

  it('moves two angles that are too close apart, each by half of what is missing', () => {
    expect(spreadAngles([100, 110], 40)).toEqual([85, 125])
  })

  it('spreads a row of close angles, keeping their order', () => {
    const spread = spreadAngles([100, 105, 110, 115], 40)

    for (const [index, angle] of spread.entries()) {
      if (index > 0) {
        expect(angle - spread[index - 1]!).toBeGreaterThanOrEqual(39.99)
      }
    }
  })

  it('counts the distance from the last angle to the first around the circle', () => {
    const spread = spreadAngles([5, 100, 350], 40)

    expect(spread[0]! + 360 - spread[2]!).toBeGreaterThanOrEqual(39.99)
    expect(spread[1]).toBe(100)
  })

  it('gives angles back as they were when they can not all fit', () => {
    expect(spreadAngles([1, 2, 3], 130)).toEqual([1, 2, 3])
  })

  it('does not change the list it is given', () => {
    const angles = [100, 110]

    spreadAngles(angles, 40)

    expect(angles).toEqual([100, 110])
  })

  it('takes one angle or none as they are', () => {
    expect(spreadAngles([], 40)).toEqual([])
    expect(spreadAngles([10], 40)).toEqual([10])
  })
})

describe('scalesOf', () => {
  it('gives the largest total the full size and the others a diameter by the root of their share', () => {
    expect(scalesOf([100, 50])).toEqual([1, Math.sqrt(0.5)])
    expect(scalesOf([100, 50])[1]).toBeCloseTo(0.707, 3)
    expect(scalesOf([4, 9])[0]).toBeCloseTo(2 / 3, 10)
  })

  it('gives equal totals equal rings', () => {
    expect(scalesOf([12, 12])).toEqual([1, 1])
  })

  it('never goes under half the largest ring, for a much smaller total or for none', () => {
    expect(scalesOf([100, 10])).toEqual([1, scaleFloor])
    expect(scalesOf([100, 0])).toEqual([1, 0.5])
    expect(scalesOf([0, 100])).toEqual([0.5, 1])
    expect(scalesOf([100, -5])).toEqual([1, 0.5])
  })

  it('gives every ring the same size when no ring has a total', () => {
    expect(scalesOf([0, 0])).toEqual([1, 1])
    expect(scalesOf([])).toEqual([])
  })

  it('scales more than two rings against the largest', () => {
    expect(scalesOf([16, 4, 16])).toEqual([1, 0.5, 1])
  })
})
