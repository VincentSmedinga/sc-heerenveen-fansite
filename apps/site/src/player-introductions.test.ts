import { describe, expect, it } from 'vitest'

import {
  introductionOf,
  introductionOfPerson,
  introductionsSchema,
  playerIntroductions,
  wordsOf,
} from './player-introductions'

const words = (count: number) => Array.from({ length: count }, () => 'woord').join(' ')
const entry = { factsHash: 'a'.repeat(64), summary: 'Een zin over sc Heerenveen.', text: words(50) }

describe('player-introductions.json', () => {
  it('holds only whole introductions', () => {
    expect(introductionsSchema.safeParse(playerIntroductions).error?.issues ?? []).toEqual([])
  })

  it.each([
    ['an unknown field', { ...entry, approved: true }],
    ['a missing field', { factsHash: entry.factsHash, text: entry.text }],
    ['a line break in the text', { ...entry, text: `${words(20)}\n${words(20)}` }],
    ['a line break in the summary', { ...entry, summary: 'Een\u2028zin.' }],
    ['34 words', { ...entry, text: words(34) }],
    ['111 words', { ...entry, text: words(111) }],
    ['a summary of 156 characters', { ...entry, summary: 'a'.repeat(156) }],
    ['a hash that is none', { ...entry, factsHash: 'abc' }],
  ])('refuses %s', (_name, value) => {
    expect(introductionsSchema.safeParse({ 'piet-test': value }).success).toBe(false)
  })

  it.each([
    ['35 words', { ...entry, text: words(35) }],
    ['110 words and a summary of 155 characters', { ...entry, summary: 'a'.repeat(155), text: words(110) }],
  ])('takes %s', (_name, value) => {
    expect(introductionsSchema.safeParse({ 'piet-test': value }).success).toBe(true)
  })

  it('refuses a key that is no address of a player', () => {
    expect(introductionsSchema.safeParse({ 'Piet Test': entry }).success).toBe(false)
  })

  it('counts a dash on its own as no word', () => {
    expect(wordsOf('Wij wonnen – met 3–1.')).toHaveLength(4)
  })
})

describe('introductionOfPerson', () => {
  const introductions = { 'piet-test': entry }
  const dbWith = (...slugs: string[]) =>
    ({
      select: () => ({ from: () => ({ where: async () => slugs.map((slug) => ({ slug })) }) }),
    }) as unknown as Parameters<typeof introductionOfPerson>[0]

  it('finds the text under the slug of now', async () => {
    await expect(introductionOfPerson(dbWith(), 1, 'piet-test', introductions)).resolves.toBe(entry)
  })

  it('keeps the text of a player who got a new address', async () => {
    await expect(introductionOfPerson(dbWith('piet-nieuw', 'piet-test'), 1, 'piet-nieuw', introductions)).resolves.toBe(
      entry,
    )
  })

  it('gives nothing for a player without a text', async () => {
    await expect(introductionOfPerson(dbWith('jan'), 1, 'jan', introductions)).resolves.toBeUndefined()
    expect(introductionOf(['constructor'], introductions)).toBeUndefined()
  })
})
