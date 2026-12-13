import { clubSlug, normaliseClubName } from '@fansite/db/clubs'
import { lostLetters } from '@fansite/db/slug-letters'
import { describe, expect, it } from 'vitest'

import { clubFullNames } from './club-names.ts'

describe('the list of full names of clubs', () => {
  it('loses no letter of a name in its address (#1121), so a new letter is noticed', () => {
    for (const { aliases, name } of clubFullNames) {
      expect(lostLetters(name), name).toEqual([])

      for (const alias of aliases) {
        expect(lostLetters(alias), alias).toEqual([])
      }
    }
  })

  it('has each name once, so no spelling belongs to two clubs', () => {
    const keys = clubFullNames.flatMap(({ aliases, name }) => [name, ...aliases].map(normaliseClubName))

    expect(new Set(keys).size).toBe(keys.length)
  })

  it.each([
    ['NAC', 'NAC Breda'],
    ['RKC', 'RKC Waalwijk'],
    ['Cambuur Leeuwarden', 'SC Cambuur'],
    ['FC Den Haag', 'ADO Den Haag'],
    ["Heracles '74", 'Heracles Almelo'],
    ["SC Heracles '74", 'Heracles Almelo'],
    ['RBC', 'RBC Roosendaal'],
    ['TOP', 'TOP Oss'],
    ['BVV Den Bosch', 'FC Den Bosch'],
    ['FC Haarlem', 'Haarlem'],
  ])('keeps %s of the old final rankings with the club the site calls %s (#1964)', (spelling, name) => {
    const rows = clubFullNames.filter((entry) =>
      [entry.name, ...entry.aliases].some((one) => normaliseClubName(one) === normaliseClubName(spelling)),
    )

    expect(rows).toEqual([expect.objectContaining({ aliases: expect.arrayContaining([spelling]), name })])
  })

  it("knows Dordrecht '90 as an older name of FC Dordrecht, and not SVV (#2044)", () => {
    const dordrecht = clubFullNames.filter(({ name }) => name === 'FC Dordrecht')

    expect(dordrecht).toEqual([{ aliases: ["Dordrecht '90"], name: 'FC Dordrecht' }])
    expect(clubFullNames.flatMap(({ aliases, name }) => [name, ...aliases])).not.toContain('SVV')
  })

  it('gives the two clubs that lost a letter the address of their name', () => {
    expect(clubSlug('Lillestrøm SK')).toBe('lillestrom-sk')
    expect(clubSlug('Næstved IF')).toBe('naestved-if')
    expect(clubFullNames.map(({ name }) => name)).toEqual(expect.arrayContaining(['Lillestrøm SK', 'Næstved IF']))
  })
})
