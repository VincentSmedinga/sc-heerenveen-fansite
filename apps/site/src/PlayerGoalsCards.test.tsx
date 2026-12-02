import type { ReactElement } from 'react'

import { describe, expect, it } from 'vitest'

import { PlayerRecordsCard } from './AllTimePlayersCards'
import { penaltiesSentence } from './PlayerGoalsCards'

// The sentence of the card Strafschoppen keeps a zero as a number and puts one goal in words.

describe('penaltiesSentence', () => {
  it('says how many goals were a penalty, with the share', () => {
    expect(penaltiesSentence(3, 65)).toBe('3 van de 65 doelpunten was een strafschop (5%)')
    expect(penaltiesSentence(129, 2123)).toBe('129 van de 2.123 doelpunten was een strafschop (6%)')
  })

  it('keeps a zero as a number', () => {
    expect(penaltiesSentence(0, 65)).toBe('0 van de 65 doelpunten was een strafschop (0%)')
  })

  it('says "minder dan 1" for a share that rounds to nothing, so a penalty never looks like none', () => {
    expect(penaltiesSentence(1, 2123)).toBe('1 van de 2.123 doelpunten was een strafschop (minder dan 1%)')
  })

  it('puts a season with one goal in words', () => {
    expect(penaltiesSentence(1, 1)).toBe('Ons enige doelpunt was een strafschop')
    expect(penaltiesSentence(0, 1)).toBe('Ons enige doelpunt was geen strafschop')
  })
})

describe('PlayerRecordsCard', () => {
  const card = (seasonOnImage?: string) =>
    PlayerRecordsCard({ matches: [], records: {}, reportHrefs: new Map(), seasonOnImage }) as ReactElement<{
      shareable?: { season?: string }
    }>

  it('puts the season of a season that is over on the image, and none for the current season', () => {
    expect(card('2025/26').props.shareable?.season).toBe('2025/26')
    expect(card().props.shareable?.season).toBeUndefined()
  })
})
