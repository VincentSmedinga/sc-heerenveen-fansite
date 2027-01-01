import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { adminUsers, matchAppearances, matches, matchRecords, persons, players } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { submitPerson } from '#src/app/beheer/personen/actions'
import { createAccount } from '#src/beheer/accounts'
import { letterFromSlug, letterTablePath, readPersonGaps } from '#src/beheer/person-table'
import { legendsOf } from '#src/test-legend'

import LetterPage, { metadata as letterMetadata } from './[letter]/page'
import PersonQualityPage, { metadata } from './page'

const { requireRole } = vi.hoisted(() => ({ requireRole: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({ requireRole }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
}))

let database: TestDatabase
const ids: Record<string, number> = {}

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

/** Made-up persons: two under B with gaps, one under B without, and one with one name. */
const made = [
  {
    key: 'berg',
    person: {
      country: 'NL',
      familyName: 'Berg',
      familyNamePrefix: 'van den',
      givenName: 'Pieter',
      name: 'Pieter van den Berg',
    },
    seasons: ['2004/05', '2005/06', '2006/07'],
  },
  {
    key: 'bos',
    person: {
      birthDate: '1980-01-01',
      birthDatePrecision: 'year' as const,
      country: 'NL',
      familyName: 'Bos',
      givenName: 'Tom',
      line: 'doelman' as const,
      name: 'Tom Bos',
      wikipediaPage: 'Tom Bos (voetballer)',
    },
    seasons: ['2001/02'],
  },
  {
    key: 'bakker',
    person: { familyName: 'Bakker', givenName: 'Jan', line: 'aanvaller' as const, name: 'Jan Bakker' },
    seasons: ['1991/92', '1992/93'],
  },
  { key: 'dinho', person: { familyName: 'Dinho', name: 'Dinho' }, seasons: ['1999/00'] },
]

beforeEach(async () => {
  requireRole.mockReset()
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM persons')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')

  const userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0

  requireRole.mockResolvedValue({ email: 'sanne@example.org', role: 'editor', userId })

  for (const { key, person, seasons } of made) {
    const [{ insertId }] = await database.db.insert(persons).values(person)

    ids[key] = insertId
    await database.db.insert(players).values(
      seasons.map((season) => ({
        personId: insertId,
        searchTerm: person.familyName,
        season,
        sourceName: person.name,
      })),
    )
  }

  // A person who never stood in our squad does not count.
  await database.db.insert(persons).values({ familyName: 'Buiten', name: 'Karel Buiten' })
})

const overview = async () => renderToStaticMarkup(await PersonQualityPage()).replaceAll('<!-- -->', '')
const letterPage = async (letter: string, searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(
    await LetterPage({ params: Promise.resolve({ letter }), searchParams: Promise.resolve(searchParams) }),
  ).replaceAll('<!-- -->', '')

/** The links of the card Andere lijsten: the address and the words. */
const linksOf = (html: string) =>
  [...html.matchAll(/<strong[^>]*><a href="([^"]+)">([^<]+)<\/a><\/strong>/gu)].map(([, href, text]) => [href, text])

/** The row of a letter or a person in a table, from its row header to the end of the row. */
const rowOf = (html: string, header: string) =>
  new RegExp(`<tr><th scope="row">(?:<a [^>]*>)?${header}.*?</tr>`, 'u').exec(html)?.[0] ?? ''

/** The signs of a row, in the order of the columns, with an empty string for an empty cell. */
const signsOf = (row: string) =>
  [...row.matchAll(/<td[^>]*>(.*?)<\/td>/gu)].map(
    ([, cell]) => /class="hf-data-table-mark">([^<]*?) ?</u.exec(cell ?? '')?.[1] ?? '',
  )

describe('the gaps of the persons', () => {
  it('puts a person under the letter of his family name without the prefix, and leaves out who never played', async () => {
    const rows = await readPersonGaps(database.db, new Date('2026-11-12T12:00:00Z'))

    expect(rows.map(({ letter, name, years }) => [letter, name, years])).toEqual([
      ['B', 'Bakker, Jan', '1991–1993'],
      ['B', 'Berg, Pieter van den', '2004–2007'],
      ['B', 'Bos, Tom', '2001/02'],
      ['D', 'Dinho', '1999/00'],
    ])
    expect(rows.map((row) => Object.keys(row.gaps))).toEqual([
      ['wikipedia', 'geboren', 'land'],
      ['wikipedia', 'geboren', 'linie'],
      [],
      ['naam', 'wikipedia', 'geboren', 'land', 'linie'],
    ])
  })

  it('reads a letter from an address and makes the address of a letter', () => {
    expect(letterFromSlug('b')).toBe('B')
    expect(letterFromSlug('overig')).toBe('#')
    expect(letterFromSlug('B')).toBeUndefined()
    expect(letterFromSlug('bb')).toBeUndefined()
    expect(letterTablePath('B', 'land')).toBe('/beheer/spelers/kwaliteit/personen/b?kolom=land')
    expect(letterTablePath('#')).toBe('/beheer/spelers/kwaliteit/personen/overig')
  })
})

describe('the overview of the persons (#1165)', () => {
  it('is for an editor only, and stays out of search engines', async () => {
    await overview()

    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')
    expect(metadata.robots).toEqual({ follow: false, index: false })
    expect(letterMetadata.robots).toEqual({ follow: false, index: false })
  })

  it('has no switch to the matches, and the other lists beside the table, in three groups (#2415)', async () => {
    const html = await overview()

    expect(html).not.toContain('Welke gegevens')
    expect(html).not.toContain('aria-current="page"')
    // The way back to the list of lists, which the switch of #1304 left without.
    expect(html).toContain('href="/beheer/gegevens"')
    expect(legendsOf(html)).toEqual(['N Naam, P Wikipedia, B Geboren, L Land, I Linie, ?: ontbreekt, Leeg: compleet'])
    // The order of the source is that of the phone: the lists before the table.
    expect(html.indexOf('Andere lijsten')).toBeLessThan(html.indexOf('Per letter'))
    expect([...html.matchAll(/<h3[^>]*>([^<]+)<\/h3>/gu)].map(([, heading]) => heading)).toEqual([
      'Aanvullen',
      'Nakijken',
      'Bekijken',
    ])
    expect(linksOf(html)).toEqual([
      ['/beheer/spelers/kwaliteit/personen/snel', 'Linie en land'],
      ['/beheer/spelers/kwaliteit/rugnummers', 'Rugnummers die ontbreken'],
      ['/beheer/spelers/kwaliteit/leeftijd', 'Leeftijd die niet kan'],
      ['/beheer/spelers/kwaliteit/namen', 'Namen die op elkaar lijken'],
      ['/beheer/spelers/kwaliteit/schrijfwijzen', 'Schrijfwijzen om na te kijken'],
      ['/beheer/spelers/kwaliteit/niet-beschikbaar', 'Niet beschikbaar'],
      ['/beheer/spelers/kwaliteit/plaatsen', 'Vaste plaatsen in een 4-3-3'],
    ])
    expect(html).not.toContain('Linie en land snel aanvullen')
  })

  it('counts the persons of a letter with a gap in each column, each a link to the letter with that column', async () => {
    const html = await overview()
    const row = rowOf(html, 'B')

    expect(row).toContain('<span class="hf-meta hf-data-table-secondary">3 personen</span>')
    expect(signsOf(row)).toEqual(['', '2', '2', '1', '1'])
    expect(row).toContain(
      '<a href="/beheer/spelers/kwaliteit/personen/b?kolom=wikipedia" class="hf-data-table-mark">2 <span class="hf-visually-hidden">personen missen het gegeven Wikipedia bij de letter B</span></a>',
    )
    expect(html).toContain('Nog 11 ontbrekende gegevens bij 3 personen van de 4.')
  })

  it('writes the number of persons from 1.000 with a point (#1760)', async () => {
    await database.db
      .insert(persons)
      .values(Array.from({ length: 1000 }, (_, index) => ({ familyName: `Proef${index}`, name: `Jan Proef${index}` })))
    const added = await database.db.select().from(persons)

    await database.db
      .insert(players)
      .values(
        added
          .filter(({ name }) => name?.startsWith('Jan Proef'))
          .map(({ id }) => ({ personId: id, searchTerm: 'Proef', season: '2001/02', sourceName: `Proef ${id}` })),
      )

    expect(await overview()).toMatch(/Nog \d\.\d{3} ontbrekende gegevens bij 1\.00\d personen van de 1\.004\./)
  })

  it('says a letter without gaps is complete', async () => {
    await database.pool.query(
      "UPDATE persons SET given_name = 'Dino', wikipedia_page = 'Dinho', birth_date = '1980-01-01', country = 'BR', line = 'aanvaller' WHERE family_name = 'Dinho'",
    )

    const row = rowOf(await overview(), 'D')

    expect(row).toContain('1 persoon, alles compleet')
    expect(signsOf(row)).toEqual(['', '', '', '', ''])
  })
})

describe('what waits in the other lists (#2415)', () => {
  const linesOf = (html: string) =>
    [...html.matchAll(/<li[^>]*>.*?<p class="hf-meta">(.*?)<\/p><\/li>/gu)].map(([, line]) => line)

  it('says so for each list when nothing waits, and keeps the links', async () => {
    await database.pool.query('DELETE FROM players')
    await database.pool.query('DELETE FROM persons')

    const html = await overview()

    expect(linesOf(html)).toEqual([
      'Iedereen heeft een linie en een land',
      'In deze seizoenen ontbreekt geen nummer',
      'Alle leeftijden kunnen kloppen',
      'Niets na te kijken, wel de lijst van Wikipedia',
      'Niets na te kijken',
      'Niets gemarkeerd',
      'Waar spelers meestal stonden in hun rij',
    ])
    expect(linksOf(html)).toHaveLength(7)
  })

  it('counts what the lists count', async () => {
    // Two players with a number and one without in a season, and a second profile of Dinho,
    // both under one Wikipedia title apart from a capital: one group in both lists of names.
    const [{ insertId: twin }] = await database.db
      .insert(persons)
      .values({ familyName: 'Dinho', name: 'Dinho', wikipediaPage: 'Dinho' })
    await database.db.update(persons).set({ wikipediaPage: 'dinho' }).where(eq(persons.id, ids['dinho']!))
    await database.db.insert(players).values([
      { personId: twin, searchTerm: 'Dinho', season: '2010/11', shirtNumber: 8, sourceName: 'Dinho' },
      { personId: ids['bos'], searchTerm: 'Bos', season: '2010/11', shirtNumber: 1, sourceName: 'Tom Bos' },
      { personId: ids['berg'], searchTerm: 'Berg', season: '2010/11', sourceName: 'Pieter van den Berg' },
    ])
    await database.pool.query('DELETE FROM unavailable_marks')
    await database.pool.query(
      "INSERT INTO unavailable_marks (subject, subject_id, field, checked_on) VALUES ('person', ?, 'geboren', '2026-03-02')",
      [ids['berg']],
    )

    expect(linesOf(await overview())).toEqual([
      // Berg and Dinho have no line, Bakker and Dinho no country, and so do the second Dinho
      // and Karel Buiten.
      '4 zonder linie, 4 zonder land',
      '1 nummer ontbreekt in 1 seizoen',
      'Alle leeftijden kunnen kloppen',
      '1 groep namen, en de lijst van Wikipedia',
      'Niets na te kijken',
      '1 ontbrekend gegeven dat niemand kan vullen',
      'Waar spelers meestal stonden in hun rij',
    ])
  })

  it('names only the line or the country when the other is complete, and writes more than one', async () => {
    await database.db.update(persons).set({ line: 'doelman' })
    await database.pool.query('DELETE FROM unavailable_marks')
    await database.pool.query(
      "INSERT INTO unavailable_marks (subject, subject_id, field, checked_on) VALUES ('person', ?, 'geboren', '2026-03-02'), ('person', ?, 'wikipedia', '2026-03-02')",
      [ids['berg'], ids['berg']],
    )

    const lines = linesOf(await overview())

    expect(lines[0]).toBe('3 zonder land')
    expect(lines[5]).toBe('2 ontbrekende gegevens die niemand kan vullen')
  })

  /** A match of the opponent in which persons of ours played at an impossible age. */
  const addImpossibleAges = async (count: number) => {
    const [values] = await withClubs(database.db, [
      {
        competition: 'Eredivisie',
        goalsAgainst: 0,
        goalsFor: 0,
        home: true,
        kickoffAt: new Date('2001-09-01T12:00:00Z'),
        matchDate: '2001-09-01',
        opponent: 'SV Proefdorp',
        round: 'Speelronde 1',
        season: '2001/02',
        status: 'played',
      },
    ])
    const [match] = await database.db.insert(matches).values(values!).$returningId()

    await database.db.insert(matchRecords).values({ matchId: match!.id, status: 'klaar' })

    for (let place = 1; place <= count; place++) {
      const [{ insertId }] = await database.db
        .insert(persons)
        .values({ birthDate: '1999-01-01', familyName: `Jong${place}`, name: `Jan Jong${place}` })

      await database.db
        .insert(matchAppearances)
        .values({ matchId: match!.id, ours: false, personId: insertId, place, sourceName: 'Jong', starter: true })
    }
  }

  it('counts the names that can be kept as a spelling (#2399)', async () => {
    await addImpossibleAges(1)
    await database.db.update(matchAppearances).set({ sourceName: 'Jantje Jong1' })

    expect(linesOf(await overview())[4]).toBe('1 naam om te bewaren')
  })

  it('writes one link at an impossible age', async () => {
    await addImpossibleAges(1)

    expect(linesOf(await overview())[2]).toBe('1 koppeling om na te kijken')
  })

  it('writes more links, numbers, seasons and groups of names', async () => {
    await addImpossibleAges(2)

    // Two seasons with two numbers known and one missing each.
    await database.db.insert(players).values(
      ['2010/11', '2011/12'].flatMap((season) =>
        [7, 8, null].map((shirtNumber, index) => ({
          searchTerm: `Proef${index}`,
          season,
          shirtNumber,
          sourceName: `Proef ${index}`,
        })),
      ),
    )
    await database.db
      .insert(persons)
      .values(['Kees Twee', 'Kees Twee', 'Piet Twee', 'Piet Twee'].map((name) => ({ familyName: 'Twee', name })))

    const lines = linesOf(await overview())

    expect(lines[1]).toBe('2 nummers ontbreken in 2 seizoenen')
    expect(lines[2]).toBe('2 koppelingen om na te kijken')
    expect(lines[3]).toBe('2 groepen namen, en de lijst van Wikipedia')
  })

  it('asks the database as many times for many rows as for few', async () => {
    const pool = database.pool.pool
    const getConnection = pool.getConnection.bind(pool)
    let queries = 0

    pool.getConnection = (callback) => {
      queries += 1
      getConnection(callback)
    }

    try {
      await overview()

      const few = queries

      for (let index = 0; index < 30; index++) {
        const [{ insertId }] = await database.db
          .insert(persons)
          .values({ birthDate: '2015-01-01', familyName: 'Proef', name: `Proef ${index}` })

        await database.db
          .insert(players)
          .values({ personId: insertId, searchTerm: 'Proef', season: '2001/02', sourceName: `Proef ${index}` })
      }
      queries = 0
      await overview()

      expect(few).toBeGreaterThan(0)
      expect(queries).toBe(few)
    } finally {
      pool.getConnection = getConnection
    }
  })
})

describe('the table of a letter (#1165)', () => {
  it('has a row for each person with a gap, on family name, with a sign that leads to the part of the person', async () => {
    const html = await letterPage('b')
    const row = rowOf(html, 'Berg, Pieter van den')

    expect([...html.matchAll(/<tr><th scope="row">/gu)]).toHaveLength(2)
    expect(html.indexOf('Bakker, Jan')).toBeLessThan(html.indexOf('Berg, Pieter van den'))
    expect(html).not.toContain('Bos, Tom')
    expect(row).toContain('<span class="hf-meta hf-data-table-secondary">2004–2007</span>')
    expect(signsOf(row)).toEqual(['', '?', '?', '', '?'])
    expect(row).toContain(
      `href="/beheer/personen/${ids['berg']}/naam?terug=%2Fbeheer%2Fspelers%2Fkwaliteit%2Fpersonen%2Fb&amp;kolom=wikipedia" class="hf-data-table-mark">? <span class="hf-visually-hidden">Wikipedia-pagina ontbreekt bij Berg, Pieter van den</span>`,
    )
    expect(row).toContain(`href="/beheer/personen/${ids['berg']}/leven?`)
    expect(row).toContain(`href="/beheer/personen/${ids['berg']}/linie?`)
  })

  it('has every letter, the current one bold with aria-current, and a letter without persons as text', async () => {
    const html = await letterPage('b')

    expect(html).toMatch(
      /<a [^>]*aria-current="page"[^>]*href="\/beheer\/spelers\/kwaliteit\/personen\/b"[^>]*><strong[^>]*>B<\/strong><\/a>/u,
    )
    expect(html).toContain('<a href="/beheer/spelers/kwaliteit/personen/d">D</a>')
    expect(html).toMatch(/<\/a> C <a /u)
  })

  it('has the two other lists in one row under the letters, and no other links to them (#2425)', async () => {
    const html = await letterPage('b')
    const row =
      /<p [^>]*><a href="\/beheer\/spelers\/kwaliteit\/personen\/snel">Linie en land<\/a><a href="\/beheer\/spelers\/kwaliteit\/namen">Namen die op elkaar lijken<\/a><\/p>/u

    expect(html).toMatch(row)
    expect(html.search(row)).toBeLessThan(html.indexOf('<table'))
    expect(html.match(/href="\/beheer\/spelers\/kwaliteit\/(?:personen\/snel|namen)"/gu)).toHaveLength(2)
  })

  it('keeps only the persons with a gap in one column, and links to all columns', async () => {
    const html = await letterPage('b', { kolom: 'land' })

    expect([...html.matchAll(/<tr><th scope="row">/gu)]).toHaveLength(1)
    expect(html).toContain('Bakker, Jan')
    expect(html).toContain('<a href="/beheer/spelers/kwaliteit/personen/b">Alle kolommen</a>')
    expect(html).toContain('1 van de 3 personen mist het gegeven Land.')
    expect(html).toContain('1 persoon met ontbrekende gegevens')
    expect(html).toContain('Personen bij B die het gegeven Land missen, op achternaam')
  })

  it('says when a letter or a column is complete', async () => {
    expect(await letterPage('a')).toContain('Alles compleet.')
    expect(await letterPage('b', { gedaan: 'kolom-compleet', kolom: 'naam' })).toContain(
      'Er is geen andere persoon bij B die dit gegeven mist.',
    )
  })

  it.each(['bb', 'B', '1', 'snel'])('is not found for %s', async (letter) => {
    await expect(letterPage(letter)).rejects.toThrow('not found')
  })
})

describe('Opslaan en volgende on a part of a person (#1165)', () => {
  const form = (values: Record<string, string>) => {
    const data = new FormData()

    for (const [name, value] of Object.entries(values)) {
      data.set(name, value)
    }

    return data
  }
  const empty = { errors: {}, values: {} } as never
  const back = '/beheer/spelers/kwaliteit/personen/b?kolom=wikipedia'

  it('goes on to the next person of the letter with a gap in the column', async () => {
    await expect(
      submitPerson(
        ids['bakker'] ?? 0,
        'naam',
        back,
        'wikipedia',
        empty,
        form({ achternaam: 'Bakker', knop: 'volgende', reden: 'Clubblad', voornaam: 'Jan', wikipedia: 'Jan Bakker' }),
      ),
    ).rejects.toThrow(
      `redirect to /beheer/personen/${ids['berg']}/naam?gedaan=volgende-opgeslagen&terug=%2Fbeheer%2Fspelers%2Fkwaliteit%2Fpersonen%2Fb%3Fkolom%3Dwikipedia&kolom=wikipedia`,
    )
  })

  it('goes back to the letter when no other person has a gap in the column', async () => {
    await expect(
      submitPerson(
        ids['bakker'] ?? 0,
        'land',
        back,
        'land',
        empty,
        form({ knop: 'volgende', land: 'NL', reden: 'Clubblad' }),
      ),
    ).rejects.toThrow('redirect to /beheer/spelers/kwaliteit/personen/b?gedaan=kolom-compleet')
  })

  it('saves and stays without the button, or with a column of another part', async () => {
    await expect(
      submitPerson(
        ids['bakker'] ?? 0,
        'land',
        back,
        'land',
        empty,
        form({ knop: 'opslaan', land: 'NL', reden: 'Clubblad' }),
      ),
    ).rejects.toThrow(`redirect to /beheer/personen/${ids['bakker']}/land?gedaan=opgeslagen`)
    await expect(
      submitPerson(
        ids['bakker'] ?? 0,
        'land',
        back,
        'linie',
        empty,
        form({ knop: 'volgende', land: 'BE', reden: 'Clubblad' }),
      ),
    ).rejects.toThrow(`redirect to /beheer/personen/${ids['bakker']}/land?gedaan=opgeslagen`)
  })
})
