import { describe, expect, it } from 'vitest'

import { formatNumber, formatPercent } from './number.ts'

describe('formatNumber', () => {
  it('puts a point between the thousands, from four digits on', () => {
    expect([0, 999, 1000, 1419, 22_590, 1_234_567].map((value) => formatNumber(value))).toEqual([
      '0',
      '999',
      '1.000',
      '1.419',
      '22.590',
      '1.234.567',
    ])
  })

  it('keeps the comma of a number with decimals', () => {
    expect(formatNumber(1.5)).toBe('1,5')
    expect(formatNumber(-1234.5)).toBe('-1.234,5')
  })

  it('writes exactly the number of decimals it is asked for', () => {
    expect(formatNumber(2, 2)).toBe('2,00')
    expect(formatNumber(1.846, 2)).toBe('1,85')
    expect(formatNumber(1000.25, 1)).toBe('1.000,3')
    expect(formatNumber(1999.6, 0)).toBe('2.000')
  })
})

describe('formatPercent', () => {
  it('writes a share as a whole percentage', () => {
    expect(formatPercent(0.4249)).toBe('42%')
    expect(formatPercent(1)).toBe('100%')
  })
})
