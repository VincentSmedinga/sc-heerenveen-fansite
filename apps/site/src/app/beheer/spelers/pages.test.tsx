import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { adminUsers, matches, matchGoals, personPages, persons, players } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq, inArray } from 'drizzle-orm'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'
import { addPlayer } from '#src/beheer/players'
import { markSquadComplete } from '#src/beheer/squad-mark'
import { dots } from '#src/test-dots'

import PlayerPage, { metadata as playerMetadata } from './[id]/page'
import AddPage, { metadata as addMetadata } from './nieuw/page'
import ListPage, { metadata as listMetadata } from './page'
import MergePage, { metadata as mergeMetadata } from './samenvoegen/page'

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
let userId: number
let matchId: number
let pelleId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

const season = '2019/20'
const current = seasonOf(new Date())

beforeEach(async () => {
  requireRole.mockReset()
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM persons')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')
  userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
  requireRole.mockResolvedValue({ email: 'sanne@example.org', role: 'editor', userId })
  await database.db.insert(matches).values(
    await withClubs(database.db, [
      {
        competition: 'Eredivisie',
        goalsAgainst: 0,
        goalsFor: 1,
        home: true,
        kickoffAt: new Date('2019-09-01T12:30:00Z'),
        matchDate: '2019-09-01',
        opponent: 'Oefenstad AZ',
        round: 'Speelronde 5',
        season,
        status: 'played',
      },
    ]),
  )
  matchId = (await database.db.select().from(matches))[0]?.id ?? 0

  const [{ insertId: personId }] = await database.db.insert(persons).values({
    familyName: 'Oyen',
    givenName: 'Luca',
    name: 'Luca Oyen',
    nameSource: 'sort_key',
    wikipediaPage: 'Luca Oyen',
  })
  await database.db.insert(personPages).values({ page: 'Luca Oyen', personId })
  await database.db.insert(players).values([
    {
      personId,
      position: 'aanvaller',
      searchTerm: 'Oyen',
      season,
      shirtNumber: 7,
      sourceName: 'Luca Oyen',
      wikipediaPage: 'Luca Oyen',
    },
    {
      inSquad: false,
      leftSquadAt: new Date('2020-01-31T12:00:00Z'),
      searchTerm: 'Vos',
      season,
      source: 'wedstrijdgegevens',
      sourceName: 'Jan Vos',
    },
  ])

  const added = await addPlayer(database.db, userId, season, {
    country: null,
    deathYear: null,
    line: null,
    name: { familyName: 'Amersfoort', familyNamePrefix: 'van', givenName: 'Pelle' },
    page: null,
    personId: null,
    position: 'middenvelder',
    previousShirtNumber: null,
    shirtNumber: 14,
    shirtNumberChange: null,
    shirtNumberFrom: null,
  })

  pelleId = 'id' in added ? added.id : 0
})

const list = async (searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(await ListPage({ searchParams: Promise.resolve(searchParams) }))
const addForm = async (searchParams: Record<string, string> = { seizoen: '2019-20' }) =>
  renderToStaticMarkup(await AddPage({ searchParams: Promise.resolve(searchParams) }))
const playerForm = async (id: number | string, searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(
    await PlayerPage({ params: Promise.resolve({ id: String(id) }), searchParams: Promise.resolve(searchParams) }),
  )
const idOf = async (name: string) =>
  (await database.db.select().from(players)).find((row) => row.sourceName === name)?.id ?? 0

/** The rows of the table of the list: the name in the row header and the texts of the cells. */
const rowsOf = (html: string) =>
  [...html.matchAll(/<tr><th scope="row">(.*?)<\/th>(.*?)<\/tr>/g)].map(([, name, cells]) => [
    // The row header also holds the line of the folded columns: the name is its link.
    (/<a[^>]*>(.*?)<\/a>/u.exec(name ?? '')?.[1] ?? '').replaceAll(/<[^>]*>/g, ''),
    ...[...(cells ?? '').matchAll(/<td[^>]*>(.*?)<\/td>/g)].map(([, cell]) => (cell ?? '').replaceAll(/<[^>]*>/g, '')),
  ])

const valueOf = (html: string, id: string) => new RegExp(`<input[^>]*id="${id}"[^>]*>`, 'u').exec(html)?.[0] ?? ''

describe('the pages of the players', () => {
  it.each([
    ['the list', listMetadata],
    ['the form that adds', addMetadata],
    ['the player', playerMetadata],
  ])('tell search engines to stay away from %s', (_name, metadata) => {
    expect(metadata.robots).toEqual({ follow: false, index: false })
  })

  it.each([
    ['the list', () => list()],
    ['the form that adds', () => addForm()],
    ['the player', () => playerForm(pelleId)],
  ])('are for the editor and not for the author: %s', async (_name, render) => {
    requireRole.mockImplementation((...roles: string[]) =>
      roles.includes('author') ? Promise.resolve({}) : Promise.reject(new Error('not found')),
    )

    await expect(render()).rejects.toThrow('not found')
    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')
  })
})

describe('the list of the players', () => {
  it('opens on the current season, which has no players yet, with the link that adds one', async () => {
    const html = await list()

    expect(html).toContain(`Er zijn nog geen spelers in het seizoen ${current}.`)
    expect(html).toContain(`href="/beheer/spelers/nieuw?seizoen=${current.replace('/', '-')}"`)
    expect(html).toContain(`Speler toevoegen aan ${current}`)
    // The other lists stand in their card under the list, also in a season without players.
    expect(html.indexOf('Er zijn nog geen spelers')).toBeLessThan(html.indexOf('andere-lijsten-kop'))
    expect(html).toMatch(
      /<strong><a href="\/beheer\/spelers\/kwaliteit\/personen">Kwaliteit van personen<\/a><\/strong>/u,
    )
    expect(html).toContain('Wat we missen, per letter')
    expect(html).not.toContain('Kwaliteit van spelers en personen')
  })

  it('has the players of the chosen season with number, line, source and whether they are in the squad', async () => {
    const html = await list({ seizoen: '2019-20' })

    expect(rowsOf(html)).toEqual([
      ['Luca Oyen', '7', 'Aanvaller', 'Wikipedia: selectie', 'In de selectie'],
      ['Pelle van Amersfoort', '14', 'Middenvelder', 'Redactie', 'In de selectie'],
      ['Jan Vos', '–geen rugnummer', 'Positie onbekend', 'Wedstrijdgegevens van de redactie', 'Uit de selectie'],
    ])
    expect(html).toContain('<span aria-hidden="true">–</span><span class="hf-visually-hidden">geen rugnummer</span>')
    // Under the name, where the columns fold, the number says what it is.
    expect(html).toContain(dots('>nr. 7 · '))
    expect(html).toContain(dots('>geen nr. · '))
    expect(html).toContain(`href="/beheer/spelers/${pelleId}"`)
    expect(html).toContain('href="/beheer/spelers/nieuw?seizoen=2019-20"')
    expect(html).toContain('<caption')
    expect(html).toContain('Spelers in het seizoen 2019/20')
  })

  it('says nothing about a number that only one player in the squad has', async () => {
    expect(await list({ seizoen: '2019-20' })).not.toContain('Dubbel rugnummer')
  })

  it('says which number two players in the squad share, with their names, before the table', async () => {
    await database.db.insert(players).values({
      searchTerm: 'Dubbel',
      season,
      shirtNumber: 7,
      source: 'redactie',
      sourceName: 'Testspeler Dubbel',
    })

    const html = (await list({ seizoen: '2019-20' })).replaceAll('<!-- -->', '')

    expect(html).toContain('Dubbel rugnummer in de selectie van 2019/20: 7 (Testspeler Dubbel, Luca Oyen).')
    expect(html).toMatch(/role="status"[^>]*>Dubbel rugnummer/u)
    expect(html.indexOf('Dubbel rugnummer')).toBeLessThan(html.indexOf('<table'))
  })

  it('does not count a player who left, or a previous number', async () => {
    await database.db.insert(players).values([
      {
        inSquad: false,
        leftSquadAt: new Date('2019-12-01T00:00:00Z'),
        searchTerm: 'Weg',
        season,
        shirtNumber: 7,
        sourceName: 'Testspeler Weg',
      },
      {
        previousShirtNumber: 7,
        searchTerm: 'Eerder',
        season,
        shirtNumber: 9,
        shirtNumberFrom: '2019-10-01',
        sourceName: 'Testspeler Eerder',
      },
    ])

    expect(await list({ seizoen: '2019-20' })).not.toContain('Dubbel rugnummer')
  })

  it('shows the position of the season, and otherwise the line of the person in words', async () => {
    const other = season
    const person = (name: string, line: 'doelman' | 'verdediger' | null) =>
      database.db.insert(persons).values({ familyName: name, givenName: 'Test', line, name, nameSource: 'sort_key' })
    const [{ insertId: both }] = await person('Beide', 'verdediger')
    const [{ insertId: onlyPerson }] = await person('Persoon', 'doelman')
    const [{ insertId: neither }] = await person('Geen', null)
    const row = (name: string, personId: null | number, position: 'middenvelder' | null, searchTerm: string) => ({
      personId,
      position,
      searchTerm,
      season: other,
      source: 'selectie' as const,
      sourceName: name,
    })
    await database.db
      .insert(players)
      .values([
        row('Alleen seizoen', null, 'middenvelder', 'A'),
        row('Alleen persoon', onlyPerson, null, 'B'),
        row('Beide', both, 'middenvelder', 'C'),
        row('Geen van beide', neither, null, 'D'),
      ])

    try {
      expect(
        rowsOf(await list({ seizoen: '2019-20' }))
          .map(([name, , position]) => [name, position])
          .filter(([name]) => /^(Alleen|Beide|Geen|Persoon)/u.test(name ?? '')),
      ).toEqual([
        ['Alleen seizoen', 'Middenvelder'],
        ['Beide', 'Middenvelder'],
        ['Geen', 'Positie onbekend'],
        // A row with a person shows the name of the person, and sorts by it.
        ['Persoon', 'Doelman (linie van de persoon)'],
      ])
    } finally {
      await database.db.delete(players).where(inArray(players.personId, [both, onlyPerson, neither]))
      await database.db.delete(players).where(eq(players.sourceName, 'Alleen seizoen'))
      await database.db.delete(persons).where(inArray(persons.id, [both, onlyPerson, neither]))
    }
  })

  it('falls back to the current season for a season we do not have', async () => {
    expect(await list({ seizoen: '1901-02' })).toContain(`Er zijn nog geen spelers in het seizoen ${current}.`)
  })

  it.each([
    ['gedaan', 'toegevoegd', 'De speler staat in de selectie van 2019/20 en is te kiezen bij een doelpunt.'],
    ['gedaan', 'weggehaald', 'De speler is uit de selectie van 2019/20 gehaald.'],
    ['fout', 'weg', 'Deze speler bestaat niet.'],
    ['fout', 'seizoen', 'Dit seizoen kennen we niet'],
  ])('says what the last action did: %s=%s', async (name, value, text) => {
    const html = await list({ [name]: value, seizoen: '2019-20' })

    expect(html).toMatch(new RegExp(`<p[^>]*role="status"[^>]*>[^<]*${text}`, 'u'))
  })

  it('says nothing for a word it does not know', async () => {
    expect(await list({ gedaan: '<script>' })).not.toContain('role="status"')
    expect(await list({ fout: '__proto__' })).not.toContain('role="status"')
    expect(await list({ gedaan: 'constructor' })).not.toContain('role="status"')
    expect(await playerForm(pelleId, { gedaan: '__proto__' })).not.toContain('role="status"')
  })
})

describe('the mark that a squad is complete, on the list of the players (#1675)', () => {
  beforeEach(async () => {
    await database.pool.query('DELETE FROM squad_complete_marks')
    await database.pool.query('DELETE FROM squad_completeness')
  })

  it('has a button that names the season, for a season that is over', async () => {
    const html = await list({ seizoen: '2019-20' })

    expect(html).toContain('Markeer de selectie van 2019/20 als compleet')
    expect(html).not.toContain('Trek de markering')
  })

  it('puts the other lists and the card under the list, side by side', async () => {
    const html = await list({ seizoen: '2019-20' })

    expect(html).toContain('&quot;lists mark&quot;')
    expect(html.indexOf('<table')).toBeLessThan(html.indexOf('andere-lijsten-kop'))
    expect(html.indexOf('andere-lijsten-kop')).toBeLessThan(html.indexOf('selectie-compleet-kop'))
  })

  it('keeps the other lists at half the width where there is no card', async () => {
    const html = await list()

    expect(html).toContain('&quot;lists .&quot;')
    expect(html).toContain('andere-lijsten-kop')
  })

  it('has no card for the running season, also when it has players', async () => {
    await database.db.insert(players).values({ searchTerm: 'Nu', season: current, sourceName: 'Nu' })

    expect(await list()).not.toContain('Selectie compleet')
  })

  it('says who marked it and on which day, with the button that takes it back', async () => {
    await database.db.update(adminUsers).set({ firstName: 'Sanne' })
    await markSquadComplete(database.db, userId, season, new Date('2026-11-26T12:00:00Z'))

    const html = await list({ gedaan: 'compleet', seizoen: '2019-20' })

    expect(html).toContain('Gemarkeerd als compleet door Sanne op 26 november 2026.')
    expect(html).toContain('Trek de markering van de selectie van 2019/20 in')
    expect(html).not.toContain('Markeer de selectie')
    expect(html).not.toContain('telt nu niet')
    expect(html).toContain('De selectie van 2019/20 is gemarkeerd als compleet. De site toont dat binnen vijf minuten.')
    expect(html).toMatch(/<p[^>]*id="gedaan"[^>]*tabindex="-1"/iu)
  })

  it('keeps the mark and the date when the account is gone', async () => {
    await markSquadComplete(database.db, userId, season, new Date('2026-11-26T12:00:00Z'))
    await database.pool.query('DELETE FROM audit_log')
    await database.db.delete(adminUsers)

    expect(await list({ seizoen: '2019-20' })).toContain(
      'Gemarkeerd als compleet op 26 november 2026, door een account dat niet meer bestaat.',
    )
  })

  it('says that the mark does not count and who is missing, when a scorer is not in the list', async () => {
    await database.db.insert(matchGoals).values({ matchId, minute: 3, ours: true, sourceName: 'Niet Erbij' })
    await markSquadComplete(database.db, userId, season)

    expect(await list({ seizoen: '2019-20' })).toContain(
      'De markering telt nu niet op de site. In de lijst ontbreekt wie voor ons scoorde: Niet Erbij.',
    )
  })

  it('does not promise in the notice that the site shows a mark that does not count', async () => {
    await database.db.insert(matchGoals).values({ matchId, minute: 3, ours: true, sourceName: 'Niet Erbij' })
    await markSquadComplete(database.db, userId, season)

    const html = await list({ gedaan: 'compleet', seizoen: '2019-20' })

    expect(html).toContain(
      'is gemarkeerd als compleet. De markering telt nu niet op de site, omdat in de lijst een doelpuntenmaker ontbreekt.',
    )
    expect(html).not.toContain('De site toont dat')
  })

  it('explains a season that can not be marked', async () => {
    expect(await list({ fout: 'markeren' })).toContain('Dit seizoen kun je niet als compleet markeren.')
  })
})

describe('the form that adds a player', () => {
  it('names the season, and has the search and the fields of a new person, without a list', async () => {
    const html = await addForm()

    expect(html).toContain('Speler toevoegen aan 2019/20')
    expect(html).toContain('action="/beheer/spelers/nieuw"')
    expect(html).toContain('name="seizoen"')
    expect(html).toContain('value="2019-20"')
    expect(html).not.toContain('id="persoon"')

    for (const id of ['zoek', 'voornaam', 'tussenvoegsel', 'achternaam', 'wikipedia', 'rugnummer', 'positie']) {
      expect(html).toMatch(new RegExp(`<label[^>]*for="${id}"`, 'u'))
    }
  })

  it('says which match the editor goes back to, and keeps the match in the search and in "Annuleren"', async () => {
    const html = await addForm({ seizoen: '2019-20', wedstrijd: String(matchId) })

    expect(html).toContain(
      'Na het opslaan ga je terug naar het formulier van de wedstrijd sc Heerenveen - Oefenstad AZ.',
    )
    expect(html).toContain(`<input type="hidden" name="wedstrijd" value="${matchId}"/>`)
    expect(html).toMatch(new RegExp(`<a[^>]*href="/beheer/wedstrijden/${matchId}"[^>]*>Annuleren</a>`, 'u'))
  })

  it('goes back to the list for a match of another season or something that is no match', async () => {
    for (const wedstrijd of ['999999', 'abc', '//example.org']) {
      const html = await addForm({ seizoen: '2019-20', wedstrijd })

      expect(html).not.toContain('Na het opslaan ga je terug')
      expect(html).not.toContain('name="wedstrijd"')
      expect(html).toMatch(/<a[^>]*href="\/beheer\/spelers\?seizoen=2019-20"[^>]*>Annuleren<\/a>/u)
    }

    expect(await addForm({ seizoen: String(current).replace('/', '-'), wedstrijd: String(matchId) })).not.toContain(
      'Na het opslaan ga je terug',
    )
  })

  it('lists the persons the search finds, the first one chosen, and says how many', async () => {
    const html = await addForm({ q: 'oyen', seizoen: '2019-20' })

    expect(html).toContain('1 persoon met “oyen” in de lijst hieronder.')
    expect(html).toMatch(/<select[^>]*id="persoon"/u)
    expect(html).toMatch(/<option value="\d+" selected="">Luca Oyen \(2019\/20\)<\/option>/u)
    expect(html).toContain('Een nieuwe persoon, die hieronder staat')
    expect(valueOf(html, 'zoek')).toContain('value="oyen"')
  })

  it('starts with the number the first person had the season before, and says where it comes from', async () => {
    const [{ insertId }] = await database.db
      .insert(persons)
      .values({ familyName: 'Voorstel', givenName: 'Testspeler', name: 'Testspeler Voorstel', nameSource: 'sort_key' })

    await database.db.insert(players).values({
      personId: insertId,
      searchTerm: 'Voorstel',
      season: '2018/19',
      shirtNumber: 21,
      source: 'selectie',
      sourceName: 'Testspeler Voorstel',
    })

    const html = await addForm({ q: 'voorstel', seizoen: '2019-20' })

    expect(valueOf(html, 'rugnummer')).toContain('value="21"')
    expect(html).toContain('Rugnummer in 2018/19.')
  })

  it('starts empty when a player in the squad has the number the person had', async () => {
    const [{ insertId }] = await database.db
      .insert(persons)
      .values({ familyName: 'Voorstel', givenName: 'Testspeler', name: 'Testspeler Voorstel', nameSource: 'sort_key' })

    await database.db.insert(players).values({
      personId: insertId,
      searchTerm: 'Voorstel',
      season: '2018/19',
      shirtNumber: 7,
      source: 'selectie',
      sourceName: 'Testspeler Voorstel',
    })

    const html = await addForm({ q: 'voorstel', seizoen: '2019-20' })

    expect(valueOf(html, 'rugnummer')).not.toContain('value="7"')
    expect(html).not.toContain('Rugnummer in 2018/19.')
  })

  it('says so when the search finds nobody, and keeps the form of a new person', async () => {
    const html = await addForm({ q: 'niemand', seizoen: '2019-20' })

    expect(html).toContain('Geen persoon gevonden met “niemand”. Maak hieronder een nieuwe persoon.')
    expect(html).not.toContain('id="persoon"')
  })

  it('goes to the list with a notice without a season, or for a season we do not have', async () => {
    await expect(addForm({})).rejects.toThrow('redirect to /beheer/spelers?fout=seizoen')
    await expect(addForm({ seizoen: '1901-02' })).rejects.toThrow('redirect to /beheer/spelers?fout=seizoen')
  })
})

describe('the form of a player', () => {
  it('leads under Wie to the form of his person, with the way back to the player (issue 1164)', async () => {
    const id = await idOf('Luca Oyen')
    const [player] = await database.db.select().from(players).where(eq(players.id, id))
    const html = await playerForm(id)

    expect(html).toMatch(/id="wie-kop"[^>]*>Wie<\/h2>.*Persoon bewerken/su)
    expect(html).toContain(
      `href="/beheer/personen/${player?.personId}?terug=%2Fbeheer%2Fspelers%2F${id}">Persoon bewerken</a>`,
    )
    // The numbers of all seasons are on that form, and Terug leads back here (#2401).
    expect(html).toContain(
      `href="/beheer/personen/${player?.personId}/rugnummers?terug=%2Fbeheer%2Fspelers%2F${id}">Rugnummers van alle seizoenen</a>`,
    )
  })

  it('has no link to a person for a player without one', async () => {
    const html = await playerForm(await idOf('Jan Vos'))

    expect(html).not.toContain('Persoon bewerken')
    expect(html).not.toContain('Rugnummers van alle seizoenen')
  })

  it('opens with the name of his person in parts, his number, line and page', async () => {
    const html = await playerForm(await idOf('Luca Oyen'))

    expect(html).toContain('<h1')
    expect(valueOf(html, 'voornaam')).toContain('value="Luca"')
    expect(valueOf(html, 'achternaam')).toContain('value="Oyen"')
    expect(valueOf(html, 'wikipedia')).toContain('value="Luca Oyen"')
    expect(valueOf(html, 'rugnummer')).toContain('value="7"')
    expect(html).toMatch(/<option value="aanvaller" selected="">Aanvaller<\/option>/u)
    expect(valueOf(html, 'vorigrugnummer')).not.toMatch(/value="[^"]/u)
    expect(valueOf(html, 'rugnummervanaf')).toContain('type="date"')
    expect(html).toContain('Een andere naam geldt voor deze persoon in elk seizoen.')
    expect(html).toContain('Import')
    expect(html).not.toContain('id="persoon"')
  })

  /** The card Selectie beside the form. */
  const squadCard = (html: string) => /<h2[^>]*id="selectie-kop"[\s\S]*?(?=<h2|<\/section>)/u.exec(html)?.[0] ?? ''

  it('says in the card Selectie that he is in the squad, with the explanation and a button in view', async () => {
    const card = squadCard(await playerForm(pelleId))

    expect(card).toContain('zit in de selectie van 2019/20.')
    expect(card).toContain('Dit haalt Pelle van Amersfoort uit de selectie')
    expect(card).toContain('staat voor bezoekers niet meer bij dit seizoen')
    expect(card).toContain('aria-label="Pelle van Amersfoort uit de selectie halen"')
    expect(card).not.toContain('<summary')
  })

  it('has the card Selectie before "Dezelfde persoon als", both after the form', async () => {
    const html = await playerForm(await idOf('Luca Oyen'))

    expect(html.indexOf('<form')).toBeLessThan(html.indexOf('id="selectie-kop"'))
    expect(html.indexOf('id="selectie-kop"')).toBeLessThan(html.indexOf('id="zelfde-persoon-kop"'))
  })

  it('has no button for a player with a goal, and says why in the card', async () => {
    await database.db
      .insert(matchGoals)
      .values({ matchId, minute: 12, ours: true, playerId: pelleId, sourceName: 'Van Amersfoort' })

    const card = squadCard(await playerForm(pelleId))

    expect(card).not.toContain('<button')
    expect(card).toContain('Uit de selectie halen kan niet.')
    expect(card).toContain('heeft in 2019/20 doelpunten of wedstrijden op zijn naam')
  })

  it('says in the card that a player is out of the squad, and has a button to put him back', async () => {
    const html = await playerForm(await idOf('Jan Vos'))
    const card = squadCard(html)

    expect(card).toContain('Jan Vos is uit de selectie van 2019/20.')
    expect(card).toContain('aria-label="Jan Vos weer in de selectie zetten"')
    expect(card).not.toContain('uit de selectie halen')
    expect(html).toContain('Hij heeft nog geen persoon')
  })

  it('says in the card that the import leaves a player the editors took out (#3041)', async () => {
    const id = await idOf('Jan Vos')

    expect(squadCard(await playerForm(id))).not.toContain('De import zet hem niet terug')

    await database.db.update(players).set({ removedByEditors: true }).where(eq(players.id, id))

    expect(squadCard(await playerForm(id))).toContain('De redactie haalde hem eruit. De import zet hem niet terug')
  })

  it.each([
    ['opgeslagen', 'Opgeslagen'],
    ['ongewijzigd', 'Niets veranderd'],
    ['blijft', 'Niet weggehaald'],
    ['was-al-weg', 'Niets veranderd'],
    ['teruggezet', 'Teruggezet'],
    ['al-terug', 'Niets veranderd'],
  ])('says what the last action did: %s', async (word, title) => {
    expect(await playerForm(pelleId, { gedaan: word })).toMatch(
      new RegExp(`<p[^>]*role="status"[^>]*><strong[^>]*>${title}\\.</strong>`, 'u'),
    )
  })

  it('does not exist for a number no player has, or for something that is no number', async () => {
    await expect(playerForm(pelleId + 100)).rejects.toThrow('not found')
    await expect(playerForm('abc')).rejects.toThrow('not found')
  })
})

describe('"Dezelfde persoon als" on the form of a player', () => {
  it('has the search for the other person, and no list before a search', async () => {
    const id = await idOf('Luca Oyen')
    const html = await playerForm(id)

    expect(html).toContain('Dezelfde persoon als</h2>')
    expect(html).toContain(`action="/beheer/spelers/${id}" method="get"`)
    expect(html).toContain('for="zoek"')
    expect(html).not.toContain('id="met"')
  })

  it('lists the other persons the search found, with their seasons and page, and leads to the merge', async () => {
    const id = await idOf('Luca Oyen')
    const [luca, pelle] = await database.db.select().from(persons)
    const html = await playerForm(id, { zoek: 'amersfoort' })

    expect(html).toContain('action="/beheer/spelers/samenvoegen"')
    expect(html).toContain(`type="hidden" name="persoon" value="${luca?.id}"`)
    expect(html).toContain(`type="hidden" name="speler" value="${id}"`)
    expect(html).toContain(
      `<option value="${pelle?.id}">Pelle van Amersfoort (2019/20, geen Wikipedia-pagina)</option>`,
    )
    expect(html).toContain('Bekijk wat samenvoegen doet')
  })

  it('tells the persons of the list apart by what we know of them (#2397)', async () => {
    const id = await idOf('Luca Oyen')
    const [, pelle] = await database.db.select().from(persons)

    await database.db
      .update(persons)
      .set({ birthDate: '1999-01-01', birthDatePrecision: 'year' })
      .where(eq(persons.id, pelle!.id))

    expect(await playerForm(id, { zoek: 'amersfoort' })).toContain(
      `<option value="${pelle?.id}">Pelle van Amersfoort (2019/20, geboren 1999, geen Wikipedia-pagina)</option>`,
    )
  })

  it('never lists the person of the player himself, and says so when nobody else is found', async () => {
    const html = await playerForm(await idOf('Luca Oyen'), { zoek: 'oyen' })

    expect(html).toContain('Geen andere persoon gevonden met “oyen”.')
    expect(html).not.toContain('id="met"')
  })

  it('is not there for a player without a person', async () => {
    expect(await playerForm(await idOf('Jan Vos'), { zoek: 'oyen' })).not.toContain('Dezelfde persoon als')
  })

  it('says that the two persons are one after a merge', async () => {
    expect(await playerForm(pelleId, { gedaan: 'samengevoegd' })).toContain('De twee personen zijn één persoon.')
  })
})

describe('the page that merges two persons', () => {
  const mergePage = async (searchParams: Record<string, string>) =>
    renderToStaticMarkup(await MergePage({ searchParams: Promise.resolve(searchParams) }))
  const text = (html: string) => html.replaceAll(/<[^>]*>/g, '')
  const pair = async () => {
    const [luca, pelle] = await database.db.select().from(persons)

    return { luca: luca?.id ?? 0, pelle: pelle?.id ?? 0 }
  }

  it('is not for search engines', () => {
    expect(mergeMetadata.robots).toEqual({ follow: false, index: false })
  })

  it('puts the two persons next to each other in a table, and keeps the one with an article', async () => {
    const { luca, pelle } = await pair()
    const html = await mergePage({ met: String(luca), persoon: String(pelle), speler: String(pelleId) })

    expect(html).toContain('<th scope="col">Blijft: Luca Oyen</th>')
    expect(html).toContain('<th scope="col">Verdwijnt: Pelle van Amersfoort</th>')
    expect(html).toMatch(/<th scope="row">Wikipedia-pagina<\/th><td[^>]*>Luca Oyen<\/td><td[^>]*>geen<\/td>/u)
    expect(text(html)).toContain('Seizoenen2019/202019/20')
    expect(text(html)).toContain(
      'Naam: Pelle van Amersfoort blijft, want de redactie stelde die in bij Pelle van Amersfoort. Luca Oyen verdwijnt.',
    )
    expect(text(html)).toContain('Wikipedia-pagina: Luca Oyen blijft.')
  })

  it('puts the clubs against us in the table (#2397)', async () => {
    const { luca, pelle } = await pair()

    await database.db
      .insert(matchGoals)
      .values({ matchId, minute: 12, ours: false, personId: luca, sourceName: 'Oyen' })

    const html = text(await mergePage({ met: String(luca), persoon: String(pelle) }))

    expect(html).toMatch(/Tegen ons voor[^.]*\(20\d\d\/\d\d\)/u)
  })

  it('says what moves in numbers, and names a season in which both have a row', async () => {
    const { luca, pelle } = await pair()

    await database.db
      .insert(matchGoals)
      .values({ matchId, minute: 12, ours: true, personId: pelle, playerId: pelleId, sourceName: 'Van Amersfoort' })

    const html = text(await mergePage({ met: String(luca), persoon: String(pelle) }))

    expect(html).toContain('1 doelpunt')
    expect(html).toContain('1 spelersrij: Pelle van Amersfoort in 2019/20')
    expect(html).toContain('0 wedstrijdoptredens in onze wedstrijdgegevens')
    expect(html).toContain('0 titels van Wikipedia-pagina’s')
    // The shirt number and the position the editors set on his row, and his name.
    expect(html).toContain('3 handmatige wijzigingen van de redactie')
    expect(html).toContain('In 2019/20 hebben beide personen een rij.')
    // The row of the editors stays.
    expect(html).toContain('de rij van Luca Oyen gaat op in de rij van Pelle van Amersfoort.')
  })

  it('has one button that names both persons, a link that swaps them and a link back to the player', async () => {
    const { luca, pelle } = await pair()
    const html = await mergePage({ met: String(luca), persoon: String(pelle), speler: String(pelleId) })

    expect(html.match(/<button/gu)).toHaveLength(1)
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*>Voeg Pelle van Amersfoort samen met Luca Oyen<\/button>/u)
    expect(html).toContain(
      `href="/beheer/spelers/samenvoegen?met=${pelle}&amp;persoon=${luca}&amp;blijft=${pelle}&amp;speler=${pelleId}"`,
    )
    expect(html).toContain('Laat Pelle van Amersfoort blijven en Luca Oyen verdwijnen')
    expect(html).toContain(`<a href="/beheer/spelers/${pelleId}"`)
    expect(html).toContain('Terug naar Pelle van Amersfoort, zonder samen te voegen')
  })

  it('keeps the other person when the editor swapped them, with the name of the editors', async () => {
    const { luca, pelle } = await pair()
    const html = await mergePage({ blijft: String(pelle), met: String(luca), persoon: String(pelle) })

    expect(html).toContain('<th scope="col">Blijft: Pelle van Amersfoort</th>')
    expect(text(html)).toContain('Wikipedia-pagina: Luca Oyen komt van Luca Oyen en blijft.')
    expect(html).toContain('Voeg Luca Oyen samen met Pelle van Amersfoort</button>')
  })

  it('changes nothing by being opened', async () => {
    const { luca, pelle } = await pair()

    await mergePage({ met: String(luca), persoon: String(pelle) })

    expect(await database.db.select().from(persons)).toHaveLength(2)
  })

  it('says so, without a button, for one person twice, a person who is gone and an address without persons', async () => {
    const { luca } = await pair()
    const same = await mergePage({ met: String(luca), persoon: String(luca) })
    const gone = await mergePage({ met: '999999', persoon: String(luca), speler: String(pelleId) })

    expect(same).toContain('Je koos twee keer dezelfde persoon.')
    expect(gone).toContain('Een van de twee personen bestaat niet meer.')
    expect(gone).toContain(`<a href="/beheer/spelers/${pelleId}"`)
    expect(await mergePage({})).toContain('Een van de twee personen bestaat niet meer.')
    expect(await mergePage({ met: 'onzin', persoon: '__proto__' })).toContain('Samenvoegen kan niet.')
    expect(same + gone).not.toContain('<button')
  })
})
