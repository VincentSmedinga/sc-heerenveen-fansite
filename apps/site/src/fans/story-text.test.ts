import { describe, expect, it } from 'vitest'

import { cleanStory, storyError } from './story-text'

describe('cleanStory', () => {
  it('makes one paragraph of the text, without control or direction characters', () => {
    expect(cleanStory('  Eerste regel\r\n\r\nen\tde\u0000 tweede\u202E.  ')).toBe('Eerste regel en de tweede.')
  })
})

describe('storyError', () => {
  it('asks for a story when there is nothing to read', () => {
    expect(storyError('')).toBe('Vul je verhaal in.')
    expect(storyError('\u200B\u200B')).toBe('Vul je verhaal in.')
  })

  it('takes 320 characters, an emoji being one, and says how many are over', () => {
    expect(storyError('a'.repeat(320))).toBeUndefined()
    expect(storyError('⚽'.repeat(319) + '🎉')).toBeUndefined()
    expect(storyError('a'.repeat(321))).toBe('Je verhaal is 1 teken te lang.')
    expect(storyError('a'.repeat(332))).toBe('Je verhaal is 12 tekens te lang.')
  })
})
