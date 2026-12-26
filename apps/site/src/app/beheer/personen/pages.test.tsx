import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import {
  adminUsers,
  auditLog,
  matchAppearances,
  matches,
  matchReports,
  persons,
  personSpellings,
  players,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { isValidElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'
import { FocusOnLoad } from '#src/FocusOnLoad'
import { getSeasonSquad } from '#src/season-squad'

import PersonPage, { generateMetadata } from './[id]/[[...deel]]/page'
import { submitAddSpelling, submitBiographyHints, submitPerson, submitRemoveSpelling } from './actions'
import { BiographyHintsCard } from './BiographyHintsCard'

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
let personId: number
let playerIds: number[]

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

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

  const [{ insertId }] = await database.db.insert(persons).values({
    familyName: 'Verzonnen',
    givenName: 'Jan',
    name: 'Jan Verzonnen',
    nameSource: 'sort_key',
  })

  personId = insertId
  await database.db.insert(players).values([
    { personId, searchTerm: 'Verzonnen', season: '2005/06', sourceName: 'Jan Verzonnen' },
    { personId, searchTerm: 'Verzonnen', season: '2004/05', sourceName: 'Jan Verzonnen' },
  ])
  playerIds = (await database.db.select({ id: players.id }).from(players).orderBy(players.season)).map((row) => row.id)
})

const page = async (id: number | string, deel?: string[], searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(
    await PersonPage({
      params: Promise.resolve({ id: String(id), ...(deel === undefined ? {} : { deel }) }),
      searchParams: Promise.resolve(searchParams),
    }),
  ).replaceAll('<!-- -->', '')

const headings = (html: string) =>
  [...html.matchAll(/<h([12])[^>]*>(.*?)<\/h\1>/gu)].map(([, level, text]) => `${level} ${text}`)

describe('the page of a person', () => {
  it('tells search engines to stay away, and names the part in the tab', async () => {
    expect(await generateMetadata({ params: Promise.resolve({ deel: ['leven'], id: '1' }) })).toEqual({
      robots: { follow: false, index: false },
      title: 'Persoon bewerken: leven',
    })
  })

  it('is for the editor and not for the author', async () => {
    requireRole.mockRejectedValue(new Error('not found'))

    await expect(page(personId)).rejects.toThrow('not found')
    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')
  })

  it('has one h1 with the name, the seasons as links, the parts and every card', async () => {
    const html = await page(personId)

    expect(headings(html)).toEqual([
      '1 Jan Verzonnen',
      '2 Naam',
      '2 Leven',
      '2 Land',
      '2 Linie en kant',
      '2 Rugnummers',
      '2 Opslaan',
      '2 Steekwoorden biografie',
      '2 Schrijfwijzen',
    ])
    expect(html).toContain(`In onze selectie: <a href="/beheer/spelers/${playerIds[0]}"`)
    expect(html).toMatch(new RegExp(`href="/beheer/spelers/${playerIds[1]}"[^>]*>2005/06</a>`, 'u'))
    expect(html).toMatch(/<nav[^>]*aria-label="Delen van de persoon"/u)
    expect(html).toMatch(new RegExp(`<a[^>]*aria-current="page"[^>]*href="/beheer/personen/${personId}"`, 'u'))
    expect(html).not.toContain('Hele persoon bewerken')
  })

  it('shows one part with the card Opslaan and the way to the whole person', async () => {
    const html = await page(personId, ['leven'], { terug: `/beheer/spelers/${playerIds[0]}` })

    expect(headings(html)).toEqual(['1 Jan Verzonnen', '2 Leven', '2 Opslaan'])
    expect(html).toMatch(/<a[^>]*aria-current="page"[^>]*>Leven<\/a>/u)
    expect(html).toContain(
      `href="/beheer/personen/${personId}?terug=%2Fbeheer%2Fspelers%2F${playerIds[0]}">Hele persoon bewerken`,
    )
    expect(html).toContain('id="geboren"')
    expect(html).not.toContain('id="achternaam"')
  })

  it.each([
    ['an unknown part', () => page(personId, ['geboorte'])],
    ['a name of an object', () => page(personId, ['constructor'])],
    ['two parts', () => page(personId, ['naam', 'leven'])],
    ['an unknown person', () => page(999_999)],
    ['no number', () => page('abc')],
  ])('is not found for %s', async (_name, render) => {
    await expect(render()).rejects.toThrow('not found')
  })

  it('has Opslaan en volgende only for a column of the table that leads to this part', async () => {
    const from = { kolom: 'wikipedia', terug: '/beheer/spelers/kwaliteit/personen/v?kolom=wikipedia' }

    expect(await page(personId, ['naam'], from)).toContain('value="volgende"')
    expect(await page(personId, ['naam'], { ...from, gedaan: 'volgende-opgeslagen' })).toContain(
      'De vorige persoon is opgeslagen. Dit is de volgende persoon die dit gegeven mist.',
    )
    expect(await page(personId, ['leven'], from)).not.toContain('value="volgende"')
    expect(await page(personId, undefined, from)).not.toContain('value="volgende"')
    expect(await page(personId, ['naam'], { kolom: 'onbekend' })).not.toContain('value="volgende"')
  })

  it('says what the last save did', async () => {
    expect(await page(personId, undefined, { gedaan: 'opgeslagen' })).toContain('Opgeslagen.')
  })
})

describe('the card Steekwoorden biografie (#2507)', () => {
  const save = (value: string, id = personId) => {
    const data = new FormData()

    data.set('steekwoorden', value)

    return submitBiographyHints(id, undefined, {}, data)
  }
  const stored = async () => (await database.db.select().from(persons).where(eq(persons.id, personId)))[0]
  const log = async () => (await database.db.select().from(auditLog)).map((row) => row.detail)
  const way = (done: string) =>
    new RegExp(`redirect to /beheer/personen/${personId}\\?gedaan=${done}&keer=\\d+#steekwoorden-melding`, 'u')

  it('has a box with a label and the explanation, on the whole form of a person of ours only', async () => {
    const html = await page(personId)

    expect(html).toMatch(/<label[^>]*for="steekwoorden"[^>]*>Steekwoorden<\/label>/u)
    expect(html).toContain('Eén steekwoord per regel. Niet op de site te zien.')
    expect(html).toMatch(/<textarea[^>]*aria-describedby="steekwoorden-hint"/u)
    expect(html).not.toMatch(/<textarea[^>]*required/u)
    expect(await page(personId, ['leven'])).not.toContain('Steekwoorden')

    const [{ insertId: stranger }] = await database.db.insert(persons).values({ name: 'Piet Verzonnen' })

    expect(await page(stranger)).not.toContain('Steekwoorden')
    await expect(save('iets', stranger)).rejects.toThrow('redirect to /beheer/spelers?fout=persoon-weg')
  })

  it('stores only the hints, and logs who and not what', async () => {
    const before = await stored()

    await expect(save('  kopsterk\r\nbegon als spits \r\n')).rejects.toThrow(way('steekwoorden-opgeslagen'))

    expect(await stored()).toEqual({ ...before, biographyHints: 'kopsterk\nbegon als spits' })
    expect(await log()).toEqual(['Aangepast: Jan Verzonnen. Steekwoorden biografie gewijzigd.'])

    const html = await page(personId, undefined, { gedaan: 'steekwoorden-opgeslagen' })

    expect(html).toContain('De steekwoorden zijn opgeslagen.')
    expect(html).toContain('id="steekwoorden-melding"')
    expect(html).toContain('kopsterk\nbegon als spits</textarea>')
  })

  it('gives each save an address of its own, so the card starts anew', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })

    try {
      const addresses = []

      for (const now of [1000, 2000]) {
        vi.setSystemTime(now)
        addresses.push(await save('kopsterk').catch((error: Error) => error.message))
      }

      expect(addresses[0]).toContain('&keer=1000#')
      expect(addresses[1]).toContain('&keer=2000#')
    } finally {
      vi.useRealTimers()
    }
  })

  it('gives the card a new key for each save, so it starts anew', async () => {
    // Walks the elements the page returns, without rendering them.
    const keyOfCard = (node: unknown): null | string | undefined => {
      if (Array.isArray(node)) {
        return node.map(keyOfCard).find((key) => key !== undefined)
      }
      if (!isValidElement<{ children?: unknown }>(node)) {
        return undefined
      }

      return node.type === BiographyHintsCard ? node.key : keyOfCard(node.props.children)
    }
    const keyFor = async (keer: string) =>
      keyOfCard(
        await PersonPage({
          params: Promise.resolve({ id: String(personId) }),
          searchParams: Promise.resolve({ gedaan: 'steekwoorden-opgeslagen', keer }),
        }),
      )

    expect(await keyFor('1')).toEqual(expect.any(String))
    expect(await keyFor('1')).not.toBe(await keyFor('2'))
  })

  it('logs nothing for the same text, and an empty box takes the hints away', async () => {
    await expect(save('kopsterk')).rejects.toThrow(way('steekwoorden-opgeslagen'))
    await expect(save('kopsterk')).rejects.toThrow(way('steekwoorden-ongewijzigd'))
    await expect(save('  ')).rejects.toThrow(way('steekwoorden-opgeslagen'))

    expect((await stored())?.biographyHints).toBeNull()
    expect(await log()).toHaveLength(2)
  })

  it('refuses more than 2000 characters and keeps what was typed', async () => {
    const long = 'a'.repeat(2001)

    expect(await save(long)).toEqual({ error: 'Schrijf hoogstens 2000 tekens.', value: long })
    expect((await stored())?.biographyHints).toBeNull()

    // A new line counts once, however the browser sends it.
    await expect(save(`${'a'.repeat(999)}\r\n${'b'.repeat(1000)}`)).rejects.toThrow(way('steekwoorden-opgeslagen'))
  })

  it('is for the editor and not for the author', async () => {
    requireRole.mockRejectedValue(new Error('not found'))

    await expect(save('iets')).rejects.toThrow('not found')
    expect((await stored())?.biographyHints).toBeNull()
  })
})

describe('the card Schrijfwijzen (#2398)', () => {
  const form = (name: string, value: string) => {
    const data = new FormData()

    data.set(name, value)

    return data
  }
  const spellings = () => database.db.select().from(personSpellings)

  it('adds a spelling, writes it in the log, and ends on the card', async () => {
    await expect(submitAddSpelling(personId, undefined, {}, form('schrijfwijze', 'Johnny  Verzonnen'))).rejects.toThrow(
      new RegExp(
        `redirect to /beheer/personen/${personId}\\?gedaan=schrijfwijze-toegevoegd&keer=\\d+#schrijfwijzen-melding`,
        'u',
      ),
    )

    expect(await spellings()).toMatchObject([{ name: 'Johnny Verzonnen', nameKey: 'johnny verzonnen', personId }])
    expect((await database.db.select().from(auditLog)).map((row) => row.detail)).toEqual([
      'Aangepast: Jan Verzonnen. Schrijfwijze toegevoegd: Johnny Verzonnen.',
    ])

    const html = await page(personId, undefined, { gedaan: 'schrijfwijze-toegevoegd' })

    expect(html).toContain('De schrijfwijze is toegevoegd.')
    expect(html).toContain('Verwijder Johnny Verzonnen')
  })

  it.each([
    ['', 'Vul een schrijfwijze in.'],
    ['Verzonnen', 'Vul een volledige naam in, van minstens twee woorden.'],
    ['jan verzonnen', 'Dat is de naam van het profiel zelf. Vul een andere schrijfwijze in.'],
  ])('refuses “%s” with an error at the field', async (value, error) => {
    expect(await submitAddSpelling(personId, undefined, {}, form('schrijfwijze', value))).toEqual({ error, value })
    expect(await spellings()).toEqual([])
  })

  it('warns, with a link, when another profile goes by the spelling', async () => {
    const [{ insertId: other }] = await database.db.insert(persons).values({ name: 'Johnny Verzonnen' })

    await expect(submitAddSpelling(personId, undefined, {}, form('schrijfwijze', 'Johnny Verzonnen'))).rejects.toThrow(
      'redirect',
    )

    const html = await page(personId)

    expect(html).toContain(`href="/beheer/personen/${other}"`)
    expect(html).toContain('aan geen van beide')
  })

  it('moves the focus again after a second save with the same outcome (issue 2667)', async () => {
    // Walks the elements the page returns, without rendering them.
    const keyOfFocus = (node: unknown): null | string | undefined => {
      if (Array.isArray(node)) {
        return node.map(keyOfFocus).find((key) => key !== undefined)
      }
      if (!isValidElement<{ children?: unknown }>(node)) {
        return undefined
      }

      return node.type === FocusOnLoad ? node.key : keyOfFocus(node.props.children)
    }
    const keyFor = async (keer: string) =>
      keyOfFocus(
        await PersonPage({
          params: Promise.resolve({ id: String(personId) }),
          searchParams: Promise.resolve({ gedaan: 'schrijfwijze-toegevoegd', keer }),
        }),
      )

    // The same key would keep the element, and then nothing moves the focus.
    expect(await keyFor('1')).toEqual(expect.any(String))
    expect(await keyFor('1')).not.toBe(await keyFor('2'))
  })

  it('takes a spelling away', async () => {
    await expect(submitAddSpelling(personId, undefined, {}, form('schrijfwijze', 'Johnny Verzonnen'))).rejects.toThrow(
      'redirect',
    )
    await expect(submitRemoveSpelling(personId, undefined, form('sleutel', 'johnny verzonnen'))).rejects.toThrow(
      'schrijfwijze-verwijderd',
    )

    expect((await spellings()).every((row) => row.removedAt !== null)).toBe(true)
    expect(await page(personId)).toContain('Dit profiel heeft nog geen schrijfwijzen.')
  })

  it('is only for who may edit the profile', async () => {
    requireRole.mockRejectedValue(new Error('not found'))

    await expect(submitAddSpelling(personId, undefined, {}, form('schrijfwijze', 'A B'))).rejects.toThrow('not found')
    await expect(submitRemoveSpelling(personId, undefined, form('sleutel', 'a b'))).rejects.toThrow('not found')
  })
})

describe('submitPerson', () => {
  const form = (values: Record<string, string>) => {
    const data = new FormData()

    for (const [name, value] of Object.entries(values)) {
      data.set(name, value)
    }

    return data
  }
  const empty = { errors: {}, values: {} } as never

  it('saves a part and ends on that part, with the way back kept', async () => {
    await expect(
      submitPerson(personId, 'land', '/beheer/spelers', undefined, empty, form({ land: 'BE', reden: 'Clubblad' })),
    ).rejects.toThrow(`redirect to /beheer/personen/${personId}/land?gedaan=opgeslagen&terug=%2Fbeheer%2Fspelers`)
    expect((await database.db.select().from(persons).where(eq(persons.id, personId)))[0]?.country).toBe('BE')
  })

  it('comes back with the errors and the values', async () => {
    const state = await submitPerson(
      personId,
      'land',
      undefined,
      undefined,
      empty,
      form({ land: 'XX', reden: 'x'.repeat(301) }),
    )

    expect(state.errors).toEqual({
      land: 'Kies een land uit de lijst, of kies Onbekend.',
      reden: 'Schrijf hoogstens 300 tekens.',
    })
    expect(state.values.land).toBe('XX')
  })

  it('drops a way back that leaves the admin', async () => {
    await expect(
      submitPerson(
        personId,
        undefined,
        'https://example.org',
        undefined,
        empty,
        form({ ...whole(), reden: 'Clubblad' }),
      ),
    ).rejects.toThrow(`redirect to /beheer/personen/${personId}?gedaan=ongewijzigd`)
  })

  it('sends a person who is gone, or an unknown part, to the list of the players', async () => {
    await expect(submitPerson(999_999, undefined, undefined, undefined, empty, form({}))).rejects.toThrow(
      'redirect to /beheer/spelers?fout=persoon-weg',
    )
    await expect(submitPerson(personId, 'constructor', undefined, undefined, empty, form({}))).rejects.toThrow(
      'redirect to /beheer/spelers?fout=persoon-weg',
    )
  })
})

/** The fields of the whole form as the person has them. */
function whole() {
  return { achternaam: 'Verzonnen', voornaam: 'Jan' }
}

describe('the shirt numbers of all seasons', () => {
  const form = (values: Record<string, string>) => {
    const data = new FormData()

    for (const [name, value] of Object.entries(values)) {
      data.set(name, value)
    }

    return data
  }
  /** What the form of the part sends: per season what it holds, and what it opened with. */
  const numbers = (changes: [number, string, string][]) =>
    form(
      Object.fromEntries(
        changes.flatMap(([index, value, was]) => [
          [`rugnummer-${playerIds[index]}`, value],
          [`rugnummer-${playerIds[index]}-was`, was],
        ]),
      ),
    )
  const save = (data: FormData) =>
    submitPerson(personId, 'rugnummers', undefined, undefined, { errors: {}, values: {} as never }, data)
  const stored = async () =>
    (
      await database.db
        .select({ editors: players.editorsFields, number: players.shirtNumber })
        .from(players)
        .orderBy(players.season, players.id)
    ).slice(0, 2)
  const log = async () => (await database.db.select().from(auditLog).orderBy(auditLog.id)).map((row) => row.detail)
  const set = (index: number, values: Partial<typeof players.$inferInsert>) =>
    database.db.update(players).set(values).where(eq(players.id, playerIds[index]!))
  const lineUp = async (index: number, shirtNumber: number) => {
    const [{ insertId }] = await database.db.insert(matches).values(
      await withClubs(database.db, [
        {
          competition: 'Eredivisie' as const,
          goalsAgainst: 0,
          goalsFor: 1,
          home: true,
          kickoffAt: new Date('2004-09-11T17:00:00Z'),
          matchDate: '2004-09-11',
          opponent: 'Testclub Noord',
          round: '1',
          season: '2004/05',
          status: 'played' as const,
        },
      ]),
    )

    await database.db.insert(matchReports).values({ matchId: insertId, status: 'klaar' })
    await database.db.insert(matchAppearances).values({
      matchId: insertId,
      ours: true,
      place: 1,
      playerId: playerIds[index]!,
      shirtNumber,
      sourceName: 'Jan Verzonnen',
      starter: true,
    })
  }

  it('has a card with a field per season, newest first, also one out of the squad', async () => {
    await set(0, { inSquad: false, shirtNumber: 7 })

    const html = await page(personId)

    expect(headings(html)).toContain('2 Rugnummers')
    expect(html).toMatch(/Rugnummer 2005\/06<\/label>[\s\S]*Rugnummer 2004\/05 \(uit de selectie\)<\/label>/u)
    expect(html).toMatch(new RegExp(`type="hidden" name="rugnummer-${playerIds[0]}-was" value="7"`, 'u'))
    expect(await page(personId, ['rugnummers'])).toContain('Rugnummers</a>')
  })

  it('links every season to the player in it, with a field or with a fixed number', async () => {
    await set(0, { shirtNumber: 7 })
    await lineUp(0, 7)

    const html = await page(personId, ['rugnummers'])

    expect(html).toMatch(
      new RegExp(`href="/beheer/spelers/${playerIds[0]}"[^>]*>Rugnummer 2004/05 wijzigen bij het seizoen</a>`, 'u'),
    )
    expect(html).toMatch(new RegExp(`href="/beheer/spelers/${playerIds[1]}"[^>]*>Naar de speler in 2005/06</a>`, 'u'))
    expect(html).not.toContain('Naar de speler in 2004/05')
  })

  it('has no card and no part for a person who is in no season', async () => {
    await database.pool.query('DELETE FROM players')

    const html = await page(personId)

    expect(headings(html)).not.toContain('2 Rugnummers')
    expect(html).not.toContain('Rugnummers</a>')
    await expect(page(personId, ['rugnummers'])).rejects.toThrow('not found')
  })

  it('is for the editor and not for the author', async () => {
    requireRole.mockRejectedValue(new Error('not found'))

    await expect(save(numbers([[0, '7', '']]))).rejects.toThrow('not found')
    expect((await stored())[0]?.number).toBeNull()
  })

  it('saves the numbers of more seasons at once, marked as the editors’ and logged per season', async () => {
    await set(1, { shirtNumber: 9 })

    await expect(
      save(
        numbers([
          [0, '7', ''],
          [1, '', '9'],
        ]),
      ),
    ).rejects.toThrow(`redirect to /beheer/personen/${personId}/rugnummers?gedaan=opgeslagen`)
    expect(await stored()).toEqual([
      { editors: ['shirt_number'], number: 7 },
      { editors: ['shirt_number'], number: null },
    ])
    expect((await log()).sort()).toEqual([
      'Aangepast: Jan Verzonnen, 2004/05. rugnummer: geen → 7',
      'Aangepast: Jan Verzonnen, 2005/06. rugnummer: 9 → geen',
    ])
  })

  it('lets the card of the season on the site show the new number at once', async () => {
    const shown = async () => (await getSeasonSquad('2004/05')).players[0]?.shirtNumber

    expect(await shown()).toBeNull()
    await expect(save(numbers([[0, '7', '']]))).rejects.toThrow('gedaan=opgeslagen')
    expect(await shown()).toBe(7)
  })

  it('leaves the number of a row of another person alone, also when a form names it', async () => {
    const [{ insertId }] = await database.db
      .insert(players)
      .values({ searchTerm: 'Ander', season: '2004/05', shirtNumber: 3, sourceName: 'Piet Ander' })

    const state = await save(form({ [`rugnummer-${insertId}-was`]: '3', [`rugnummer-${insertId}`]: '7' }))

    expect(state.errors.algemeen).toContain('hoort niet meer bij dit profiel')
    const [other] = await database.db.select().from(players).where(eq(players.id, insertId))

    expect(other?.shirtNumber).toBe(3)
    expect(await log()).toEqual([])
  })

  it('leaves a field alone that the editor did not change, also an empty one', async () => {
    await set(1, { shirtNumber: 9 })

    await expect(
      save(
        numbers([
          [0, '', ''],
          [1, '', ''],
        ]),
      ),
    ).rejects.toThrow('gedaan=ongewijzigd')
    expect(await stored()).toEqual([
      { editors: [], number: null },
      { editors: [], number: 9 },
    ])
    expect(await log()).toEqual([])
  })

  it('saves nothing when one field is wrong, and keeps what was filled in', async () => {
    const state = await save(
      numbers([
        [0, '7', ''],
        [1, '100', ''],
      ]),
    )

    expect(state.errors).toEqual({
      [`rugnummer-${playerIds[1]}`]: 'Vul een getal van 1 tot en met 99 in, of laat het veld leeg.',
    })
    expect(state.values.rugnummers?.[playerIds[0]!]).toEqual({ value: '7', was: '' })
    expect(state.values.rugnummers?.[playerIds[1]!]).toEqual({ value: '100', was: '' })
    expect((await stored()).map((row) => row.number)).toEqual([null, null])
  })

  it('refuses a number that changed since the form was opened, and takes it the next time', async () => {
    await set(0, { shirtNumber: 8 })

    const state = await save(numbers([[0, '7', '']]))

    expect(state.errors[`rugnummer-${playerIds[0]!}`]).toContain('er staat nu 8')
    expect(state.values.rugnummers?.[playerIds[0]!]).toEqual({ value: '7', was: '8' })
    expect((await stored())[0]?.number).toBe(8)
    await expect(save(numbers([[0, '7', '8']]))).rejects.toThrow('gedaan=opgeslagen')
    expect((await stored())[0]?.number).toBe(7)
  })

  it.each([
    ['in a saved line-up', async () => lineUp(0, 5), 'Het staat in een opstelling.'],
    [
      'with a previous number',
      async () => set(0, { previousShirtNumber: 4, shirtNumberFrom: '2004-10-01' }),
      'Er is een vorig rugnummer.',
    ],
  ])('shows a number %s as text with a link, and refuses a change', async (_name, lock, why) => {
    await set(0, { shirtNumber: 5 })
    await lock()

    const html = await page(personId)

    expect(html).not.toContain(`name="rugnummer-${playerIds[0]}"`)
    expect(html).toContain(`Rugnummer 2004/05: 5. ${why}`)
    expect(html).toContain(`href="/beheer/spelers/${playerIds[0]}">Rugnummer 2004/05 wijzigen bij het seizoen</a>`)

    const state = await save(numbers([[0, '6', '5']]))

    expect(state.errors[`rugnummer-${playerIds[0]!}`]).toContain('wijzig je bij het seizoen')
    expect((await stored())[0]?.number).toBe(5)
    expect((await database.db.select().from(matchAppearances)).map((row) => row.shirtNumber)).toEqual(
      _name === 'in a saved line-up' ? [5] : [],
    )
  })

  it('warns at the field about a number another player in the squad wears, and saves it', async () => {
    await database.db
      .insert(players)
      .values({ searchTerm: 'Ander', season: '2004/05', shirtNumber: 7, sourceName: 'Piet Ander' })

    await expect(save(numbers([[0, '7', '']]))).rejects.toThrow('gedaan=opgeslagen')

    const html = await page(personId)

    expect(html).toContain('Let op: Piet Ander draagt in 2004/05 ook nummer 7.')
    expect(html).toMatch(new RegExp(`aria-describedby="rugnummer-${playerIds[0]}-hint"`, 'u'))
  })
})
