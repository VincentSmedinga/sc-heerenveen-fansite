import { describe, expect, it } from 'vitest'

import { readerLetterSpacing, textWidth } from './text-width'

describe('textWidth', () => {
  it('counts a digit as wide as every other digit, and a dot and a slash narrower', () => {
    expect(textWidth('11', 0)).toBeCloseTo(textWidth('88', 0))
    expect(textWidth('1.000', 0)).toBeLessThan(textWidth('10000', 0))
    expect(textWidth('93/94', 0)).toBeLessThan(textWidth('93994', 0))
  })

  it('adds the letter spacing a reader may set to every character that takes room', () => {
    expect(textWidth('2000') - textWidth('2000', 0)).toBeCloseTo(4 * readerLetterSpacing)
    // A word joiner takes no room, so it gets no letter spacing either.
    expect(textWidth('1–⁠15') - textWidth('1–⁠15', 0)).toBeCloseTo(4 * readerLetterSpacing)
  })

  it('has no width for no text', () => {
    expect(textWidth('')).toBe(0)
  })
})
