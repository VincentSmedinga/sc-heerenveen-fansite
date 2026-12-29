import { describe, expect, it } from 'vitest'

import { readOldSiteData } from './old-site-file.ts'
import {
  applyRecapCorrections,
  readRecapCorrections,
  type RecapCorrection,
  recapCorrectionsFileSchema,
} from './old-site-recap-corrections.ts'
import { excludedRecaps } from './old-site-recaps-export.ts'

const recap = { firstHalf: 'De bal word getrapt. De bal word gevangen.', matchCode: 'psv.thuis' }
const correction = (fields: Partial<RecapCorrection>): RecapCorrection => ({
  from: 'trapt. De bal word',
  matchCode: 'psv.thuis',
  part: 'firstHalf',
  season: '0102',
  to: 'trapt. De bal wordt',
  ...fields,
})

describe('the corrections of the written reports', () => {
  it('corrects the text where the correction fits', () => {
    const { recaps, unfit } = applyRecapCorrections([recap], [correction({})])

    expect(recaps).toEqual([{ ...recap, firstHalf: 'De bal word getrapt. De bal wordt gevangen.' }])
    expect(unfit).toEqual([])
    expect(recap.firstHalf).toBe('De bal word getrapt. De bal word gevangen.')
  })

  it('corrects every occurrence when the count says how often', () => {
    const { recaps, unfit } = applyRecapCorrections(
      [recap],
      [correction({ count: 2, from: 'bal word', to: 'bal wordt' })],
    )

    expect(recaps[0]?.firstHalf).toBe('De bal wordt getrapt. De bal wordt gevangen.')
    expect(unfit).toEqual([])
  })

  it.each([
    ['its text is gone', { from: 'een kopbal' }],
    ['its text is there twice', { from: 'bal word', to: 'bal wordt' }],
    ['the part is not there', { part: 'summary' as const }],
    ['the match is not there', { matchCode: 'ajax.uit' }],
  ])('names a correction that does not fit because %s, and changes nothing', (_reason, fields) => {
    const { recaps, unfit } = applyRecapCorrections([recap], [correction(fields)])

    expect(recaps).toEqual([recap])
    expect(unfit).toEqual([correction(fields)])
  })

  it('refuses a correction that changes nothing', () => {
    const file = { corrections: [{ from: 'a', matchCode: 'psv.thuis', part: 'summary', to: 'a' }], season: '0102' }

    expect(() => recapCorrectionsFileSchema.parse(file)).toThrow('A correction changes something.')
  })
})

describe('the committed corrections', () => {
  it('are in the texts of the files that the import reads', async () => {
    const { recaps } = await readOldSiteData()
    const corrections = await readRecapCorrections()
    const missing = corrections.filter(
      (one) =>
        !recaps
          .find((found) => found.season === one.season && found.matchCode === one.matchCode)
          ?.[one.part]?.includes(one.to),
    )

    expect(corrections.length).toBeGreaterThan(0)
    expect(missing).toEqual([])
  })

  it('leave the nine matches that are not taken over alone', async () => {
    const corrections = await readRecapCorrections()

    expect(corrections.filter((one) => excludedRecaps.has(`${one.season}/${one.matchCode}`))).toEqual([])
  })

  it('leave no text that writes the club with capitals', async () => {
    const { recaps } = await readOldSiteData()
    const wrong = /\bS\.?[Cc]\.? ?Heerenveen/u

    expect(
      recaps.flatMap(({ matchCode, season, ...parts }) =>
        Object.values(parts)
          .filter((text) => wrong.test(text ?? ''))
          .map(() => `${season} ${matchCode}`),
      ),
    ).toEqual([])
  })
})
