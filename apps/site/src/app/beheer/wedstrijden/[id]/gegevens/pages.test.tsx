import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import {
  adminUsers,
  matchAppearances,
  matches,
  matchGoals,
  matchQuotes,
  matchRecords,
  type NewMatch,
  oldSiteRecordSource,
  players,
  statsApiRecordSource,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import type * as PreviewMatch from '#src/beheer/record-preview-match'

import { createAccount } from '#src/beheer/accounts'
import { saveRecord } from '#src/beheer/match-records'
import { emptyRow, type Row } from '#src/beheer/record-fields'
import { record as baseRecord, goal, squadOf, substitution } from '#src/beheer/record-fixtures'
import { checkRecordForm } from '#src/beheer/record-form'
import { previewMatchOf } from '#src/beheer/record-preview-match'

import RecordPage, { metadata } from './page'
import RecordPreviewPage, { metadata as previewMetadata } from './voorbeeld/page'

const { requireRole } = vi.hoisted(() => ({ requireRole: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({ requireRole }))
vi.mock('#src/beheer/record-preview-match', async (importOriginal) => {
  const original = await importOriginal<typeof PreviewMatch>()

  return { ...original, previewMatchOf: vi.fn(original.previewMatchOf) }
})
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
let squad: { id: number; name: string; shirtNumber: null | number }[]

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

const played: Omit<NewMatch, 'clubId'> = {
  competition: 'Eredivisie',
  goalsAgainst: 1,
  goalsFor: 2,
  home: true,
  kickoffAt: new Date('2026-10-31T17:45:00Z'),
  matchDate: '2026-10-31',
  opponent: 'N.E.C.',
  round: 'Speelronde 11',
  season: '2026/27',
  status: 'played',
}

beforeEach(async () => {
  requireRole.mockReset()
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM match_changes')
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')
  userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
  requireRole.mockResolvedValue({ email: 'sanne@example.org', role: 'editor', userId })

  const [values] = await withClubs(database.db, [played])
  const [inserted] = await database.db.insert(matches).values(values!).$returningId()

  matchId = inserted?.id ?? 0
  await database.db.insert(players).values(
    squadOf(1).map((player) => ({
      searchTerm: player.name,
      season: '2026/27',
      shirtNumber: player.shirtNumber,
      sourceName: player.name,
    })),
  )
  squad = (await database.db.select().from(players).orderBy(asc(players.shirtNumber))).map((player) => ({
    id: player.id,
    name: player.sourceName,
    shirtNumber: player.shirtNumber,
  }))
  await database.db.insert(matchGoals).values([
    { matchId, minute: 12, ours: true, sourceName: 'Speler 9' },
    { matchId, minute: 40, ours: false, sourceName: 'Sibbing' },
    { matchId, minute: 77, ours: true, sourceName: 'Speler 10' },
  ])
})

const page = async (id: number | string, searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(
    await RecordPage({ params: Promise.resolve({ id: String(id) }), searchParams: Promise.resolve(searchParams) }),
  )
const headings = (html: string, level: number) =>
  [...html.matchAll(new RegExp(`<h${level}[^>]*>(.*?)</h${level}>`, 'g'))].map(([, text]) => text)

/** The match becomes a cup tie that ended 2-2 after extra time and 4-3 on penalties. */
async function makeCup() {
  await database.db
    .update(matches)
    .set({
      competition: 'KNVB Beker',
      extraTime: true,
      goalsAgainst: 2,
      penaltiesAgainst: 3,
      penaltiesFor: 4,
    })
    .where(eq(matches.id, matchId))
  await database.db.insert(matchGoals).values({ matchId, minute: 100, ours: false, sourceName: 'Sibbing' })
}

async function store(overrides: Parameters<typeof baseRecord>[1] = {}, status = 'klaar') {
  const checked = checkRecordForm(
    { ...baseRecord(squad, overrides), status },
    {
      match: {
        afterNinetyAgainst: null,
        afterNinetyFor: null,
        extraTime: false,
        goalsAgainst: 1,
        goalsFor: 2,
        home: true,
        matchDate: '2026-10-31',
        opponent: 'N.E.C.',
        penaltiesAgainst: null,
        penaltiesFor: null,
        status: 'played',
      },
      squad,
    },
  )

  await saveRecord(database.db, userId, matchId, { ...checked.plan!, status: status === 'klaar' ? 'klaar' : 'bezig' })
}

describe('the record screen', () => {
  it('tells search engines to stay away, and is for the editor and not for the author', async () => {
    expect(metadata.robots).toEqual({ follow: false, index: false })

    requireRole.mockImplementation((...roles: string[]) =>
      roles.includes('author') ? Promise.resolve({}) : Promise.reject(new Error('not found')),
    )

    await expect(page(matchId)).rejects.toThrow('not found')
    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')
  })

  it('is "not found" for a match that does not exist, was not played, or is no number', async () => {
    await database.db.update(matches).set({ goalsAgainst: null, goalsFor: null, status: 'postponed' })

    await expect(page(matchId)).rejects.toThrow('not found')
    await expect(page(999_999)).rejects.toThrow('not found')
    await expect(page('x')).rejects.toThrow('not found')
  })

  it('puts the goals of the home club first in the result, as the heading does', async () => {
    expect(await page(matchId)).toContain('Uitslag 2–1')

    await database.db.update(matches).set({ goalsAgainst: 3, goalsFor: 0, home: false }).where(eq(matches.id, matchId))

    const away = await page(matchId)

    expect(away).toContain('N.E.C. - sc Heerenveen')
    expect(away).toContain('Uitslag 3–0')
    expect(away).not.toContain('Uitslag 0–3')
  })

  it('has a card with a link to the screen that reads a pasted text, for a new record and for one that is stored', async () => {
    const card = (html: string) => html.match(/<section[^>]*aria-labelledby="plakken-kop".*?<\/section>/su)?.[0] ?? ''

    expect(card(await page(matchId))).toContain(`href="/beheer/wedstrijden/${matchId}/gegevens/plakken"`)
    expect(card(await page(matchId))).toContain('Plak de wedstrijdgegevens als tekst')

    await store()

    expect(card(await page(matchId))).toContain(`href="/beheer/wedstrijden/${matchId}/gegevens/plakken"`)
  })

  it('opens a new record with a title, the data, and for each team the five parts under a heading', async () => {
    const html = await page(matchId)

    expect(headings(html, 1)).toEqual(['Wedstrijdgegevens: sc Heerenveen - N.E.C.'])
    expect(headings(html, 2)).toEqual([
      'Gegevens',
      'Opstelling en bank sc Heerenveen',
      'Opstelling en bank N.E.C.',
      'Doelpunten sc Heerenveen',
      'Doelpunten N.E.C.',
      'Wissels sc Heerenveen',
      'Wissels N.E.C.',
      'Kaarten sc Heerenveen',
      'Kaarten N.E.C.',
      'Gemiste strafschoppen sc Heerenveen',
      'Gemiste strafschoppen N.E.C.',
      'Strafschoppenserie',
      'Opslaan',
      // The match has a scorer of the opponent, and no line-up of theirs yet (#2392).
      'Spelers van de tegenstander',
      'Tekst plakken',
    ])
    expect(html).toContain('Nog geen gegevens')
    // The match has no result of a shoot-out: a sentence says where to fill it in.
    expect(html).toContain('Deze wedstrijd heeft geen uitslag van een strafschoppenserie.')
    expect(html).toContain(`href="/beheer/wedstrijden/${matchId}"`)
    expect(html).not.toContain('serie-wij-toevoegen')
    // Uitslag 2-1.
    expect(html).toContain('Uitslag 2–1')
    // The hint above the source says what belongs there, in one sentence.
    expect(html).toContain('Schrijf de naam van wat je overtypt, zoals wedstrijdformulier of uitzending')
    expect(html).toContain('nooit tekst van een verslag en geen hele tabellen van een site met statistieken.')
    // A line-up of eleven empty rows, and the goals of Wikipedia by name.
    expect(html.match(/name="speler-wij-\d+-rugnummer"/g)).toHaveLength(11)
    expect(html).toContain('value="Speler 9"')
    expect(html).toContain('value="Sibbing"')
    expect(html).not.toContain('Verslag weghalen')
  })

  it('has a hidden first button that saves, so Enter never removes a row, and a label for every field that names the row', async () => {
    await store()

    const html = await page(matchId)
    // The first button of the form itself. The toolbar has a copy before it.
    const first = html.match(/<form[^>]*id="gegevens"[^>]*>.*?(<button[^>]*>)/su)?.[1] ?? ''

    expect(first).toContain('value="opslaan"')
    expect(first).toContain('hf-visually-hidden')
    expect(html).toContain('Min. <span class="hf-visually-hidden">(minuut), doelpunt 1</span>')
    expect(html).toContain('aria-label="Doelpunt 2 weghalen"')
    for (const kind of ['speler', 'wissel', 'doelpunt', 'kaart', 'strafschop']) {
      expect(html).toContain(`value="${kind}-wij-toevoegen"`)
      expect(html).toContain(`value="${kind}-zij-toevoegen"`)
    }
  })

  it('lists a player as the number and the name, as the line-up has them', async () => {
    await store()

    const html = await page(matchId)

    expect(html).toContain('>9 Speler 9</option>')
    expect(html).toContain('>14 Speler 14</option>')
  })

  it('opens a record that is klaar and right with its status, the button that takes it away, and no errors', async () => {
    await store({ wij: { wissel: [substitution({ erin: '12', eruit: '11', minuut: '60' })] } })

    const html = await page(matchId)

    expect(html).toContain('Klaar')
    expect(html).toContain('Wedstrijdgegevens weghalen')
    expect(html).not.toContain('Er is iets mis')
    expect(html).not.toContain('Controleer')
  })

  it('says that the order of our starters is an estimate until an editor saves a record of TheStatsAPI', async () => {
    await store()
    await database.db
      .update(matchRecords)
      .set({ savedBy: null, source: statsApiRecordSource })
      .where(eq(matchRecords.matchId, matchId))

    expect(await page(matchId)).toContain('De volgorde van onze basisspelers is een schatting')

    await database.db.update(matchRecords).set({ savedBy: userId }).where(eq(matchRecords.matchId, matchId))

    expect(await page(matchId)).not.toContain('is een schatting')
  })

  it('says to check the places of a derived formation of the archive until an editor saves (#2201)', async () => {
    await store()
    await database.db
      .update(matchRecords)
      .set({ formationOurs: '4-3-3', savedBy: null, source: oldSiteRecordSource })
      .where(eq(matchRecords.matchId, matchId))

    expect(await page(matchId)).toContain('De formatie is afgeleid uit het archief van de Fansite')

    await database.db.update(matchRecords).set({ savedBy: userId }).where(eq(matchRecords.matchId, matchId))

    expect(await page(matchId)).not.toContain('Plaatsen nakijken')
  })

  it('says "Controleer" and shows the error when the result changed after the record was klaar', async () => {
    await store()
    await database.db.update(matches).set({ goalsFor: 3 })

    const html = await page(matchId)

    expect(html).toContain('Controleer de wedstrijdgegevens')
    expect(html).toContain('De doelpunten geven 2–1 en de uitslag is 3–1')
    expect(html).toMatch(/<a href="#doelpunt-wij">De doelpunten geven/u)
  })

  it('shows what is still to do when the record is bezig, and the warnings at their list', async () => {
    await store({ wij: { speler: baseRecord(squad).wij.speler.slice(0, 13) } }, 'bezig')

    const html = await page(matchId)

    expect(html).toContain('Bezig')
    expect(html).toContain('De bank van sc Heerenveen heeft 2 spelers')
  })

  it.each([
    ['klaar', 'Klaar.'],
    ['nog-niet-klaar', 'Bewaard als bezig.'],
    ['opgeslagen', 'Opgeslagen.'],
    ['ongewijzigd', 'Niets veranderd.'],
    ['weggehaald', 'Gegevens weggehaald.'],
    ['geen-gegevens', 'Niets weggehaald.'],
  ])('tells what the last action did: %s', async (done, title) => {
    expect(await page(matchId, { gedaan: done })).toContain(title)
  })

  it('does not tell anything for a word it does not know', async () => {
    // The empty status of the input the browser keeps is there, with no text.
    const html = await page(matchId, { gedaan: 'iets' })

    expect(html).not.toMatch(/<p[^>]*hf-notice[^>]*><strong>/u)
    expect(html).toMatch(/<p[^>]*id="bewaarde-invoer"[^>]*><\/p>/u)
  })

  it('has the buttons to save in the toolbar and at the end of the form, and a row of actions under the form', async () => {
    const html = await page(matchId)
    const toolbar = html.match(/<div class="hf-page-toolbar".*?<\/div>/su)?.[0] ?? ''

    expect(html).not.toContain('<aside')
    expect(toolbar).toContain('form="gegevens"')
    expect(toolbar).toContain('value="opslaan"')
    expect(toolbar).toContain(`href="/beheer/wedstrijden/${matchId}"`)
    expect(html.match(/<button[^>]*form="gegevens"[^>]*value="opslaan"/gu)).toHaveLength(2)
    expect(html).toMatch(/<section[^>]*aria-label="Meer voor deze wedstrijdgegevens"/u)
    expect(html).toMatch(/<section[^>]*style="grid-area:row;/u)
    expect(html.indexOf('Meer voor deze wedstrijdgegevens')).toBeGreaterThan(html.indexOf('hf-page-toolbar'))
    expect(html).toContain('Tekst plakken')
    // The row of a new empty speler is the default.
    expect(emptyRow('speler').rol).toBe('basis')
    expect(await database.db.select().from(matchGoals).where(eq(matchGoals.matchId, matchId))).toHaveLength(3)
  })
})

describe('the preview of the record in a window of its own', () => {
  const window_ = async (id: number | string) =>
    renderToStaticMarkup(await RecordPreviewPage({ params: Promise.resolve({ id: String(id) }) }))

  it('has the same login and roles as the form, and tells search engines to stay away', async () => {
    expect(previewMetadata.robots).toEqual({ follow: false, index: false })

    await window_(matchId)

    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')

    requireRole.mockRejectedValue(new Error('not found'))
    await expect(window_(matchId)).rejects.toThrow('not found')
  })

  it('is "not found" for a match that does not exist, was not played, or is no number', async () => {
    await database.db.update(matches).set({ goalsAgainst: null, goalsFor: null, status: 'postponed' })

    await expect(window_(matchId)).rejects.toThrow('not found')
    await expect(window_(999_999)).rejects.toThrow('not found')
    await expect(window_('x')).rejects.toThrow('not found')
  })

  it('shows the saved record under one heading, with a link to the form and no form of its own', async () => {
    await store()

    const html = await window_(matchId)

    expect(headings(html, 1)).toEqual(['Voorbeeld — Zo ziet de pagina eruit'])
    expect(html).toContain('Het formulier is niet open. Dit zijn de opgeslagen wedstrijdgegevens.')
    expect(html).toContain(`href="/beheer/wedstrijden/${matchId}/gegevens"`)
    expect(html).not.toContain('<form')
    expect(html).toContain('Speler 9')
  })
})

describe('the quotes of forum members in the preview of the record', () => {
  it('gives the preview the quotes of the match when it has some, and none when it has none', async () => {
    await page(matchId)

    expect(vi.mocked(previewMatchOf).mock.lastCall?.[3]).toBeUndefined()

    await database.db.insert(matchQuotes).values({
      addedAt: new Date(),
      matchId,
      screenName: 'Verzonnen lid',
      text: 'Een verzonnen citaat.',
      url: 'https://forum.heerenveen.org/discussion/7/verzonnen-draad/p1',
    })
    await page(matchId)

    expect(vi.mocked(previewMatchOf).mock.lastCall?.[3]).toEqual({
      quotes: [
        {
          screenName: 'Verzonnen lid',
          text: 'Een verzonnen citaat.',
          url: 'https://forum.heerenveen.org/discussion/7/verzonnen-draad/p1',
        },
      ],
      thread: null,
    })
  })
})

describe('the choices of the line-up, the bench and the substitutes', () => {
  /** The values of the options of a select of the page, in order. */
  const optionsOf = (html: string, id: string) =>
    [
      ...(new RegExp(`<select[^>]*id="${id}"[^>]*>(.*?)</select>`, 's').exec(html)?.[1] ?? '').matchAll(
        /<option value="([^"]*)"/g,
      ),
    ].map(([, value]) => value)
  const ids = (from: number, to: number) => squad.slice(from, to).map((player) => String(player.id))

  it('gives a place on the bench the players of the squad who are not in the line-up, and not the other places of the bench', async () => {
    await store()

    const html = await page(matchId)

    // Row 12 is on the bench: the line-up (rows 1 to 11) and the other places of the bench
    // (rows 13 and 14) are not in his list, and he is.
    expect(optionsOf(html, 'speler-wij-12-keuze')).toEqual(['', ...ids(11, 12), 'andere'])
    expect(optionsOf(html, 'speler-wij-13-keuze')).toEqual(['', ...ids(12, 13), 'andere'])
  })

  it('gives a place in the line-up the players who are not in the line-up already, the bench among them', async () => {
    await store()

    const html = await page(matchId)

    expect(optionsOf(html, 'speler-wij-1-keuze')).toEqual(['', ...ids(0, 1), ...ids(11, 14), 'andere'])
  })

  it('gives a substitute only from the bench, and keeps the player a substitution has already', async () => {
    await store({ wij: { wissel: [substitution({ erin: '12', eruit: '11', minuut: '60' })] } })

    const html = await page(matchId)

    // The values are the numbers of the rows: 12, 13 and 14 are the places of the bench.
    expect(optionsOf(html, 'wissel-wij-1-erin')).toEqual(['', '12', '13', '14'])
    // Who goes off can be anybody who played.
    expect(optionsOf(html, 'wissel-wij-1-eruit')).toHaveLength(15)
  })

  it('gives a substitution of the opponent the names of his bench, without JavaScript', async () => {
    const player = (naam: string, rol: string, rugnummer: string) => ({ ...emptyRow('speler'), naam, rol, rugnummer })

    await store({
      zij: {
        speler: [player('Aanvaller', 'basis', '9'), player('Invaller', 'bank', '12'), player('Reserve', 'bank', '13')],
        wissel: [substitution({ erin: '2', eruit: '1', minuut: '60' })],
      },
    })

    const html = await page(matchId)

    // The values are the numbers of the rows: 2 and 3 are the places of his bench.
    expect(optionsOf(html, 'wissel-zij-1-erin')).toEqual(['', '2', '3'])
    expect(html).toContain('>12 Invaller</option>')
    expect(html).not.toContain('de lijst Erin is leeg')
  })

  it('says why Erin is empty when a team has a substitution and nobody on the bench', async () => {
    await store({ wij: { wissel: [substitution({ erin: '12', eruit: '11', minuut: '60' })] } })
    await database.db.update(matchAppearances).set({ starter: true }).where(eq(matchAppearances.ours, true))

    const html = await page(matchId)

    expect(html).toContain('Bij sc Heerenveen staat niemand met de rol Bank, dus de lijst Erin is leeg.')
    expect(html).toContain('href="#speler-wij"')
  })

  it('has the same rule for the opponent: a name, so a place on his bench has no list of players', async () => {
    const html = await page(matchId)

    expect(html).not.toContain('id="speler-zij-1-keuze"')
  })
})

describe('the record screen of a match decided on penalties', () => {
  const kick = (fields: Row): Row => ({ ...emptyRow('serie'), ...fields })

  async function storeSeries() {
    await makeCup()

    const values = baseRecord(squad, {
      wij: {
        serie: [kick({ speler: '9', uitkomst: 'raak' }), kick({ speler: '10', uitkomst: 'raak' })],
      },
      zij: { doelpunt: [goal({ minuut: '40', naam: 'Sibbing' }), goal({ minuut: '100', naam: 'Sibbing' })] },
    })

    // Two kicks each, and 2–1: the result of the series is made to fit.
    values.zij.serie = [kick({ uitkomst: 'raak' }), kick({ uitkomst: 'gestopt' })]
    await database.db.update(matches).set({ penaltiesAgainst: 1, penaltiesFor: 2 }).where(eq(matches.id, matchId))

    const [match] = await database.db.select().from(matches).where(eq(matches.id, matchId))
    const checked = checkRecordForm(values, { match: match!, squad })

    expect(checked.errors).toEqual({})
    await saveRecord(database.db, userId, matchId, checked.plan!)
  }

  it('has a list of kicks for each team under the missed penalties, with the result of the series', async () => {
    await makeCup()

    const html = await page(matchId)

    expect(headings(html, 2)).toEqual(
      expect.arrayContaining(['Strafschoppenserie sc Heerenveen', 'Strafschoppenserie N.E.C.']),
    )
    expect(html).toContain('moet de uitslag van de serie geven: 4–3')
    expect(html).toContain('value="serie-wij-toevoegen"')
    expect(html).not.toContain('Deze wedstrijd heeft geen uitslag van een strafschoppenserie.')
  })

  it('writes the result of the series with the home club first, away (#2375)', async () => {
    await makeCup()
    await database.db.update(matches).set({ home: false }).where(eq(matches.id, matchId))

    expect(await page(matchId)).toContain('moet de uitslag van de serie geven: 3–4')
  })

  it('gives a stored series back in the rows of the form, and the preview its rounds', async () => {
    await storeSeries()

    const html = await page(matchId)

    expect(html.match(/name="serie-wij-\d+-speler"/g)).toHaveLength(2)
    expect(html.match(/name="serie-zij-\d+-uitkomst"/g)).toHaveLength(2)
    expect(html).toMatch(/<option value="9" selected="">/u)
    expect(html).toMatch(/<option value="gestopt" selected="">Gestopt<\/option>/u)
    expect(html).not.toContain('Controleer')
  })

  it('says Controleer when the result of the series changes and the stored kicks no longer fit', async () => {
    await storeSeries()
    await database.db.update(matches).set({ penaltiesFor: 3 }).where(eq(matches.id, matchId))

    const html = await page(matchId)

    expect(html).toContain('Controleer')
    expect(html).toMatch(/sc Heerenveen geven 2 raak en de uitslag van de serie is 3–1/u)
  })
})

describe('the record screen of a match that is being played', () => {
  /** The match is being played: scheduled, no result, with a record that is bezig. */
  async function beginMatch(withRecord = true) {
    await database.db
      .update(matches)
      .set({ goalsAgainst: null, goalsFor: null, status: 'scheduled' })
      .where(eq(matches.id, matchId))

    if (withRecord) {
      await database.db.insert(matchRecords).values({ matchId, opponentComplete: false, status: 'bezig' })
    }
  }

  it('says Live and that there is no result yet, and has the link Wedstrijd afgelopen in a strip', async () => {
    await beginMatch()

    const html = await page(matchId)

    expect(html).toContain('De wedstrijd wordt gespeeld, nog geen uitslag')
    expect(html).toContain('>Live</span>')
    expect(html).not.toContain('Uitslag 2–1')
    expect(headings(html, 2)).toContain('Wedstrijd afgelopen')
    // A link to the confirmation, so it works without JavaScript, and no button for it.
    expect(html).toMatch(
      new RegExp(
        `<div class="hf-card-strip[^"]*"><a href="/beheer/wedstrijden/${matchId}/gegevens/afgelopen">Wedstrijd afgelopen</a></div>`,
        'u',
      ),
    )
    expect(html).not.toContain('>Wedstrijd afgelopen</button>')
  })

  it('has no button before there is a record, and none for a match that was played', async () => {
    await beginMatch(false)
    expect(await page(matchId)).not.toContain('Wedstrijd afgelopen')

    await database.db.update(matches).set({ goalsAgainst: 1, goalsFor: 2, status: 'played' })
    await database.db.insert(matchRecords).values({ matchId, opponentComplete: false, status: 'bezig' })

    const html = await page(matchId)

    expect(html).not.toContain('Wedstrijd afgelopen')
    expect(html).not.toContain('>Live</span>')
    expect(html).toContain('Uitslag 2–1')
  })

  it('does not say Live before the kick-off, and says the match has not begun', async () => {
    await beginMatch()
    await database.db.update(matches).set({ kickoffAt: new Date(Date.now() + 3 * 60 * 60 * 1000) })

    const html = await page(matchId)

    expect(html).toContain('De wedstrijd is nog niet begonnen')
    expect(html).not.toContain('>Live</span>')
  })

  it('tells what the button did, from the word in the address', async () => {
    await beginMatch()

    expect(await page(matchId, { gedaan: 'afgelopen' })).toContain(
      'Wedstrijd afgelopen.</strong> De wedstrijd heeft nu',
    )
    expect(await page(matchId, { gedaan: 'al-afgelopen' })).toContain('Al afgelopen.</strong>')
  })
})

describe('the record screen and the button for the line-up of the previous match', () => {
  async function previousWithLineUp() {
    const [values] = await withClubs(database.db, [
      {
        ...played,
        kickoffAt: new Date('2026-10-24T17:45:00Z'),
        matchDate: '2026-10-24',
        opponent: 'Vorige Tegenstander',
        round: 'Speelronde 10',
      },
    ])
    const [inserted] = await database.db.insert(matches).values(values!).$returningId()
    const checked = checkRecordForm(
      { ...baseRecord(squad, {}), status: 'bezig' },
      {
        match: {
          afterNinetyAgainst: null,
          afterNinetyFor: null,
          extraTime: false,
          goalsAgainst: 1,
          goalsFor: 2,
          home: true,
          matchDate: '2026-10-24',
          opponent: 'Vorige Tegenstander',
          penaltiesAgainst: null,
          penaltiesFor: null,
          status: 'played',
        },
        squad,
      },
    )

    await saveRecord(database.db, userId, inserted?.id ?? 0, checked.plan!)
  }

  it('has the button with an empty line-up when an earlier match has one, and no button without', async () => {
    expect(await page(matchId)).not.toContain('Opstelling van de vorige wedstrijd overnemen')

    await previousWithLineUp()

    const html = await page(matchId)

    expect(html).toContain('Opstelling van de vorige wedstrijd overnemen')
    expect(html).toContain('value="opstelling-vorige"')
    expect(html).toContain('form="gegevens"')
  })

  it('does not have the button once this match has a record of its own with a line-up', async () => {
    await previousWithLineUp()
    await store({}, 'bezig')

    expect(await page(matchId)).not.toContain('Opstelling van de vorige wedstrijd overnemen')
  })
})

describe('the card with the opponent’s players on the record (#2392)', () => {
  it('is there for a scorer of the opponent without a line-up of theirs, and not without one', async () => {
    const link = `href="/beheer/wedstrijden/${matchId}/tegenstander"`

    await database.db.delete(matchGoals)

    expect(await page(matchId)).not.toContain(link)

    await database.db.insert(matchGoals).values({ matchId, ours: false, sourceName: 'Sibbing' })

    expect(await page(matchId)).toContain(link)
  })
})

describe('the record of a match of the centenary book', () => {
  const notice = 'Uit het jubileumboek.'

  it('has the notice before the form, and another match has none', async () => {
    expect(await page(matchId)).not.toContain(notice)

    await database.db.update(matches).set({ dataSource: 'jubileumboek' }).where(eq(matches.id, matchId))
    const html = await page(matchId)

    expect(html).toContain(notice)
    expect(html.indexOf(notice)).toBeLessThan(html.search(/<(input|select|textarea)[\s>]/))
  })
})
