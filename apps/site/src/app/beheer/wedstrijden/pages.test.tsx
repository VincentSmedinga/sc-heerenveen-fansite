import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { encodeProposal, type ReadMatch } from '@fansite/db/match-changes'
import { oldSiteGoalsReason, sourceDifferenceReasons } from '@fansite/db/match-conflicts'
import {
  adminUsers,
  matchChanges,
  matchEdits,
  matches,
  matchGoals,
  matchReports,
  type NewMatch,
  players,
  predictions,
  wikipediaPages,
} from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import RecordPage from '#src/app/beheer/wedstrijden/[id]/gegevens/page'
import { createAccount } from '#src/beheer/accounts'
import { saveEntry } from '#src/beheer/match-entries'
import { whenOf } from '#src/beheer/match-line'
import { saveRecord } from '#src/beheer/match-records'
import { record as recordOf, squadOf } from '#src/beheer/record-fixtures'
import { checkRecordForm } from '#src/beheer/record-form'
import { undots } from '#src/test-dots'

import MatchPage, { generateMetadata as matchMetadataOf } from './[id]/[[...deel]]/page'
import MatchesPage, { metadata as listMetadata } from './page'

const noFacts = { attendance: null, neutral: false, note: null, referee: null, stadium: null }

const { requireRole } = vi.hoisted(() => ({ requireRole: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => database }))
// `FocusOnLoad` shows nothing, so the tests look for a mark of what it was asked to focus.
vi.mock('#src/FocusOnLoad', () => ({ FocusOnLoad: ({ id }: { id: string }) => <i data-focus={id} /> }))
vi.mock('#src/beheer/require-role', () => ({ requireRole }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
  useRouter: () => ({ refresh: () => undefined }),
}))

let database: TestDatabase
let userId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

const season = seasonOf(new Date())

beforeEach(async () => {
  requireRole.mockReset()
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM match_changes')
  await database.pool.query('DELETE FROM wikipedia_pages')
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')
  userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
  requireRole.mockResolvedValue({ email: 'sanne@example.org', role: 'editor', userId })
})

const base: Omit<NewMatch, 'clubId'> = {
  competition: 'Eredivisie',
  home: true,
  // Whole seconds, as the database keeps them.
  kickoffAt: new Date(Math.floor(Date.now() / 1000) * 1000 - 24 * 60 * 60 * 1000),
  matchDate: '2026-10-31',
  opponent: 'N.E.C.',
  round: 'Speelronde 11',
  season,
  status: 'scheduled',
}

async function addMatch(overrides: Partial<Omit<NewMatch, 'clubId'>> = {}) {
  const [values] = await withClubs(database.db, [{ ...base, ...overrides }])
  const [inserted] = await database.db.insert(matches).values(values!).$returningId()

  return inserted?.id ?? 0
}

const list = async (searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(await MatchesPage({ searchParams: Promise.resolve(searchParams) }))
const form = async (id: number | string, searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(
    await MatchPage({ params: Promise.resolve({ id: String(id) }), searchParams: Promise.resolve(searchParams) }),
  )

const partForm = async (id: number, deel: string, searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(
    await MatchPage({
      params: Promise.resolve({ deel: [deel], id: String(id) }),
      searchParams: Promise.resolve(searchParams),
    }),
  )

const headings = (html: string) =>
  [...html.matchAll(/<h([1-6])[^>]*>(.*?)<\/h\1>/g)].map(([, level, text]) => `h${level} ${text}`)

describe('the pages of the matches', () => {
  it.each([
    ['the list', () => Promise.resolve(listMetadata)],
    ['the match', () => matchMetadataOf({ params: Promise.resolve({ id: '1' }) })],
  ])('tell search engines to stay away from %s', async (_name, metadata) => {
    expect((await metadata()).robots).toEqual({ follow: false, index: false })
  })

  it.each([
    ['the list', () => list()],
    ['the match', () => form(1)],
  ])('are for the editor and not for the author: %s', async (_name, render) => {
    requireRole.mockImplementation((...roles: string[]) =>
      roles.includes('author') ? Promise.resolve({}) : Promise.reject(new Error('not found')),
    )

    await expect(render()).rejects.toThrow('not found')
    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')
  })
})

/** A match of the list that the editors changed. */
async function editMatch(id: number) {
  await saveEntry(
    database.db,
    userId,
    id,
    {
      facts: noFacts,
      goals: [],
      kickoff: { dateText: null, kickoffAt: base.kickoffAt ?? null, matchDate: '2026-10-31' },
      result: {
        afterNinetyAgainst: null,
        afterNinetyFor: null,
        extraTime: false,
        goalsAgainst: 1,
        goalsFor: 2,
        penaltiesAgainst: null,
        penaltiesFor: null,
        status: 'played',
      },
    },
    'Wikipedia is achter',
  )
}

const playedAway = {
  goalsAgainst: 2,
  goalsFor: 1,
  home: false,
  kickoffAt: new Date('2026-08-09T14:45:00Z'),
  matchDate: '2026-08-09',
  opponent: 'FC Twente',
  round: 'Speelronde 1',
  status: 'played',
} satisfies Partial<NewMatch>

/** A match of the current season that was played and lacks nothing. Returns its number. */
async function addCompleteMatch(overrides: Partial<Omit<NewMatch, 'clubId'>> = {}) {
  const id = await withRecord('klaar')

  await database.db
    .update(matches)
    .set({ attendance: 26_100, halfTimeAgainst: 0, halfTimeFor: 1, halfTimeSource: 'redactie', ...overrides })
    .where(eq(matches.id, id))

  return id
}

/** A match that was played 2-1, with a squad and a record of this status. */
async function withRecord(status: 'bezig' | 'klaar') {
  const id = await addMatch({ goalsAgainst: 1, goalsFor: 2, status: 'played' })

  await database.db.insert(players).values(
    squadOf(1).map((player) => ({
      searchTerm: player.name,
      season,
      shirtNumber: player.shirtNumber,
      sourceName: player.name,
    })),
  )

  const squad = (await database.db.select().from(players)).map((player) => ({
    id: player.id,
    name: player.sourceName,
    shirtNumber: player.shirtNumber,
  }))
  const checked = checkRecordForm(recordOf(squad), {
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
  })

  await saveRecord(database.db, userId, id, { ...checked.plan!, status })

  return id
}

/** A match that has not begun: next week. */
const nextWeek = {
  kickoffAt: new Date(Math.floor(Date.now() / 1000) * 1000 + 7 * 24 * 60 * 60 * 1000),
  matchDate: '2026-12-31',
  opponent: 'Go Ahead Eagles',
  round: 'Speelronde 20',
} satisfies Partial<NewMatch>

/** The page without the cards above the list, for the tests of the list under them. */
const withoutCard = (html: string) =>
  html
    .replace(/<section[^>]*aria-labelledby="aan-de-beurt-kop"[\s\S]*?<\/section>/, '')
    .replace(/<section class="hf-page-section"[\s\S]*?<\/section><\/section>/, '')

/** The names of the matches of the list in their order, as their links say them. */
const linked = (html: string) =>
  [...withoutCard(html).matchAll(/<a href="\/beheer\/wedstrijden\/\d+[^"]*">(.*?)<\/a>/g)].map(([, name]) => name)

describe('the list', () => {
  it('shows Te doen, Gespeeld and Nog te spelen, each with an h2 with the number and a caption', async () => {
    await addCompleteMatch()
    await addMatch(playedAway)
    await addMatch(nextWeek)

    const html = await list()

    expect(headings(withoutCard(html))).toEqual([
      'h1 Wedstrijden',
      'h2 Te doen (1)',
      'h2 Gespeeld (2)',
      'h2 Nog te spelen (1)',
    ])
    expect(html).toContain('<h2 class="hf-heading-2" id="te-doen">')
    expect(html).toContain(`Te doen in het seizoen ${season}</caption>`)
    expect(html).toContain(`Gespeeld in het seizoen ${season}</caption>`)
    expect(html).toContain(`Nog te spelen in het seizoen ${season}</caption>`)
    // A match in Te doen is in its own group too; Gespeeld has the latest first.
    expect(linked(html)).toEqual([
      'FC Twente - sc Heerenveen',
      'sc Heerenveen - N.E.C.',
      'FC Twente - sc Heerenveen',
      'sc Heerenveen - Go Ahead Eagles',
    ])
    expect(html).not.toContain('Wedstrijden filteren')
  })

  it('puts the latest match first in Te doen and Gespeeld, and the first first in Nog te spelen', async () => {
    await addMatch({ ...playedAway, opponent: 'Ajax' })
    await addMatch({ ...playedAway, matchDate: '2026-08-16', opponent: 'PSV', round: 'Speelronde 2' })
    await addMatch({ ...nextWeek, matchDate: '2027-01-10', opponent: 'NAC Breda', round: 'Speelronde 21' })
    await addMatch(nextWeek)

    expect(linked(await list())).toEqual([
      'PSV - sc Heerenveen',
      'Ajax - sc Heerenveen',
      'PSV - sc Heerenveen',
      'Ajax - sc Heerenveen',
      'sc Heerenveen - Go Ahead Eagles',
      'sc Heerenveen - NAC Breda',
    ])
  })

  it('leaves out a group without matches, Te doen too when nothing lacks', async () => {
    await addCompleteMatch()

    const html = await list()

    expect(headings(withoutCard(html))).toEqual(['h1 Wedstrijden', 'h2 Gespeeld (1)'])
    expect(html).not.toContain('id="te-doen"')
  })

  it('is a table of three columns, with the day and the competition as a line under the name', async () => {
    await addMatch(nextWeek)

    const html = await list()

    expect([...html.matchAll(/<th scope="col">(.*?)<\/th>/g)].map(([, name]) => name)).toEqual([
      'Wedstrijd',
      'Uitslag',
      'Gegevens',
    ])
    expect(html).not.toContain('hf-data-table-fold')
    expect(html).toContain('<span class="hf-meta hf-data-table-secondary">')
    expect(html).toContain('Eredivisie, Speelronde 20')
    expect(html).toContain('hf-page-main hf-page-main-grid hf-density-compact')
  })

  it('shows the score in the order of the match, and the status in words', async () => {
    await addMatch(playedAway)
    await addMatch(nextWeek)

    const html = await list()

    expect(html).toContain('2 - 1')
    expect(html).toContain('Gepland')
  })

  it('puts the result and the status in one column, and the day and competition under the name', async () => {
    await addMatch(playedAway)
    await addMatch({ kickoffAt: new Date('2026-11-01T19:00:00Z'), matchDate: '2026-11-01', status: 'postponed' })
    await addMatch({
      dateText: '5 december 2026',
      goalsAgainst: 0,
      goalsFor: 0,
      kickoffAt: null,
      matchDate: '2026-12-05',
      round: 'Speelronde 20',
      status: 'played',
    })

    const html = await list()

    expect(html).not.toContain('>Status</th>')
    expect(html).not.toContain('>Datum</th>')
    expect(html).not.toContain('>Competitie</th>')
    expect(html).toContain('>Uitgesteld<')
    // A screen reader hears a comma where the dot of the line stands (#2754).
    const line = undots(html.replaceAll('<span class="hf-visually-hidden">,</span>', ''))

    expect(line).toContain('zo 9 aug, 16:45 · Eredivisie, Speelronde 1')
    expect(line).toContain('zo 1 nov, 20:00 · Eredivisie, Speelronde 11')
    // An old match has no time.
    expect(line).toContain('za 5 dec · Eredivisie, Speelronde 20')
    // A postponed match is still to be played.
    expect(headings(html)).toContain('h2 Nog te spelen (1)')
  })

  it('puts a cancelled match or one without a result under Gespeeld, with nothing to do', async () => {
    await addMatch({ status: 'cancelled' })
    await addMatch({ round: 'Speelronde 12', status: 'result_unknown' })

    const html = await list()

    expect(headings(withoutCard(html))).toEqual(['h1 Wedstrijden', 'h2 Gespeeld (2)'])
    expect(html).toContain('Geannuleerd')
    expect(html).toContain('Uitslag onbekend')
    expect(html).not.toContain('hf-tag')
  })

  it('tags what a played match lacks in words, and a missing record as work to do', async () => {
    await addMatch(playedAway)
    await addMatch()

    const html = await list()
    const tags = [...html.matchAll(/<span class="hf-meta hf-tag hf-tag-(\w+)">(.*?)<\/span>/g)].map(
      ([, tone, text]) => `${tone} ${text}`,
    )

    // Each match twice: in Te doen and in Gespeeld.
    expect(tags).toEqual([
      'attention Uitslag ontbreekt',
      'todo Geen',
      'attention Ruststand ontbreekt',
      'attention Toeschouwers ontbreken',
      'todo Geen',
      'attention Uitslag ontbreekt',
      'todo Geen',
      'attention Ruststand ontbreekt',
      'attention Toeschouwers ontbreken',
      'todo Geen',
    ])
  })

  it('does not ask for the attendance of a cup match', async () => {
    await addCompleteMatch({ attendance: null, competition: 'KNVB Beker', round: 'Tweede ronde' })

    const html = await list()

    expect(html).not.toContain('Toeschouwers ontbreken')
    expect(html).not.toContain('id="te-doen"')
  })

  it('asks in an older season only for a result, a record that is not right and Wikipedia', async () => {
    await addMatch({ ...playedAway, season: '2025/26' })
    await addMatch({ season: '2025/26' })

    const html = await list({ seizoen: '2025-26' })

    expect(headings(withoutCard(html))).toEqual(['h1 Wedstrijden', 'h2 Te doen (1)', 'h2 Gespeeld (2)'])
    expect(html).toContain('Uitslag ontbreekt')
    expect(html).not.toContain('Ruststand ontbreekt')
    expect(html).not.toContain('Toeschouwers ontbreken')
    // A record that is missing is a plain word there.
    expect(html).not.toContain('hf-tag-todo')
    expect(html).toContain('>Geen<')
  })

  it('gives a match the editors changed no tag, and ignores an old filter in the address', async () => {
    await editMatch(await addMatch())
    await addMatch(nextWeek)

    const html = await list()

    expect(html).not.toMatch(/hf-tag-highlight/u)
    expect(html).not.toContain('Aangepast')
    for (const tonen of ['aangepast', 'alles', 'wikipedia-wacht', 'zonder-uitslag', 'onzin']) {
      expect(await list({ tonen })).toBe(html)
    }
  })

  it('gives a second meeting of two clubs a name of its own, so the rows can be told apart', async () => {
    await addMatch()
    await addMatch({ competition: 'KNVB Beker', round: 'Tweede ronde' })

    const html = await list()

    expect(html).toContain('sc Heerenveen - N.E.C. (Speelronde 11)')
    expect(html).toContain('sc Heerenveen - N.E.C. (Tweede ronde)')
  })

  it('shows an earlier season when asked, and the current one for a season that is not known', async () => {
    await addMatch({
      goalsAgainst: 0,
      goalsFor: 1,
      opponent: 'Vitesse',
      round: 'Speelronde 3',
      season: '2025/26',
      status: 'played',
    })
    await addMatch()

    const earlier = await list({ seizoen: '2025-26' })

    expect(earlier).toContain('Vitesse')
    expect(earlier).not.toContain('N.E.C.')
    expect(earlier).toContain('Gespeeld in het seizoen 2025/26')
    expect(await list({ seizoen: '2099-00' })).toContain('N.E.C.')
    expect(await list({ seizoen: 'onzin' })).toContain('N.E.C.')
  })

  it('says how soon what is saved shows, for the season of the list', async () => {
    await addMatch({ round: 'Speelronde 3', season: '2025/26' })
    await addMatch()

    const current = await list()
    const earlier = await list({ seizoen: '2025-26' })

    expect(current).toContain('Wat je opslaat, staat binnen vijf minuten op de site.')
    expect(earlier).toContain('Wat je opslaat, staat binnen een uur op de site.')
    expect(`${current}${earlier}`).not.toMatch(/meteen/u)
  })

  it('has a season picker next to the title when there is more than one season', async () => {
    await addMatch({ round: 'Speelronde 3', season: '2025/26' })
    await addMatch()

    const html = await list()

    expect(html).toContain('aria-label="Seizoen kiezen"')
    expect(html).toContain('action="/beheer/wedstrijden"')
  })

  it('has no breadcrumb and no link back', async () => {
    await addMatch()

    const html = await list()

    expect(html).not.toContain('Kruimelpad')
    expect(html).not.toContain('Terug naar')
  })

  it('says that there are no matches in a season without any', async () => {
    expect(await list()).toContain(`Er zijn nog geen wedstrijden in het seizoen ${season}.`)
  })

  it('tells that a match is gone, from the address, in a notice without a heading', async () => {
    const html = await list({ fout: 'weg' })

    expect(html).toMatch(/<p class="hf-notice" role="status">Deze wedstrijd bestaat niet/u)
    expect(headings(html)).not.toContain('h2 Deze wedstrijd bestaat niet')
  })
})

describe('the card Aan de beurt', () => {
  // The clock stands still on Sunday 6 December of the season, 16:00 in Dutch time.
  const year = season.slice(0, 4)
  const at = (time: string) => new Date(`${year}-${time}Z`)

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(at('12-06T15:00:00'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  /** A match that has not begun, on a day and at a kick-off in UTC. */
  const coming = (time: string) => ({
    kickoffAt: at(time),
    matchDate: `${year}-${time.slice(0, 5)}`,
    opponent: 'Go Ahead Eagles',
    round: 'Speelronde 16',
  })

  /** The card, from the start of its section to its end. */
  const cardOf = (html: string) =>
    (html.match(/<section[^>]*aria-labelledby="aan-de-beurt-kop"[\s\S]*?<\/section>/) ?? [])[0] ?? ''

  /** The texts of the paragraphs of the card, without their tags (the step is in the strip). */
  const linesOf = (html: string) =>
    [...cardOf(html).matchAll(/<(?:h2|p)[^>]*>(.*?)<\/(?:h2|p)>/g)].map(([, line]) => line?.replace(/<[^>]*>/g, ''))

  /** The address and the accessible name of the link of the step, the arrow left out. */
  const stepOf = (html: string) => {
    const [, name, href, content] =
      /<a aria-label="([^"]*)" href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/u.exec(cardOf(html)) ?? []

    return { href, name, text: content?.replace(/<svg[\s\S]*?<\/svg>/gu, '').replace(/<[^>]*>/gu, '') }
  }

  it('shows the match that is up above the list, what it lacks and one link that names the match', async () => {
    const id = await addMatch({
      goalsAgainst: 1,
      goalsFor: 2,
      kickoffAt: at('12-05T19:00:00'),
      matchDate: `${year}-12-05`,
      status: 'played',
    })
    const next = coming('12-12T17:45:00')

    await addMatch(next)

    const html = await list({ fout: 'weg' })
    const card = cardOf(html)

    expect(card).toMatch(/^<section class="hf-card hf-card-strong" aria-labelledby="aan-de-beurt-kop">/u)
    expect(linesOf(html)).toEqual([
      'Aan de beurt',
      'sc Heerenveen - N.E.C.',
      `${whenOf({ kickoffAt: at('12-05T19:00:00'), matchDate: `${year}-12-05` })} · Eredivisie, Speelronde 11`,
      'Uitslag 2 - 1',
      'Nog te doen: gegevens (nog niet begonnen), ruststand, toeschouwers.',
      `Daarna: sc Heerenveen - Go Ahead Eagles, ${whenOf(next)}.`,
      'Gegevens invullen',
    ])
    expect(card).toContain('<p class="hf-intro"><b><strong>sc Heerenveen - N.E.C.</strong></b></p>')
    // The step is a card link at the bottom of the card, after "Daarna", named with the match
    // for a screen reader; "Daarna" is plain text.
    expect(stepOf(html)).toEqual({
      href: `/beheer/wedstrijden/${id}/gegevens`,
      name: 'Gegevens invullen: sc Heerenveen - N.E.C.',
      // The name starts with what is on the screen (WCAG 2.5.3).
      text: 'Gegevens invullen',
    })
    expect(card).toMatch(
      /toeschouwers\.<\/p><p class="hf-meta">Daarna[^<]*<\/p><p[^>]*><a [^>]*>[\s\S]*?<\/a><\/p><\/section>$/u,
    )
    expect(card).not.toContain('<button')
    expect(card).toContain('hf-icon-tail')
    expect(card.match(/<a /g)).toHaveLength(1)
    // The notice of an action, then the card, then the list, in reading order.
    expect(html.indexOf('hf-notice')).toBeLessThan(html.indexOf('aan-de-beurt-kop'))
    expect(html.indexOf('aan-de-beurt-kop')).toBeLessThan(html.indexOf('id="gespeeld"'))
  })

  it('keeps up a match that is being played, without a line of what lacks', async () => {
    const id = await addMatch({ kickoffAt: at('12-06T13:30:00'), matchDate: `${year}-12-06` })

    const html = await list()

    expect(linesOf(html).slice(3)).toEqual(['Live', 'Bijhouden'])
    expect(stepOf(html)).toEqual({
      href: `/beheer/wedstrijden/${id}/gegevens/live`,
      name: 'Bijhouden: sc Heerenveen - N.E.C.',
      text: 'Bijhouden',
    })
  })

  it('is calm without a link when everything is in: "Alles is bij" with the next match', async () => {
    const next = coming('12-12T17:45:00')

    await addMatch(next)

    const html = await list()

    expect(cardOf(html)).toMatch(/^<section class="hf-card hf-card-strong" aria-labelledby="aan-de-beurt-kop">/u)
    expect(linesOf(html)).toEqual([
      'Alles is bij',
      'Volgende: sc Heerenveen - Go Ahead Eagles',
      // Only the day and the kick-off.
      whenOf(next),
      'De wedstrijdgegevens kun je vanaf de dag zelf invullen.',
    ])
    expect(cardOf(html)).not.toContain('<a ')
  })

  it('heads a calm card "Volgende wedstrijd" while an older match is in Te doen', async () => {
    await addMatch({
      goalsAgainst: 0,
      goalsFor: 0,
      kickoffAt: at('11-29T13:30:00'),
      matchDate: `${year}-11-29`,
      round: 'Speelronde 14',
      status: 'played',
    })
    await addCompleteMatch({ kickoffAt: at('12-05T19:00:00'), matchDate: `${year}-12-05` })
    await addMatch(coming('12-12T17:45:00'))

    const html = await list()

    expect(linesOf(html).slice(0, 2)).toEqual(['Volgende wedstrijd', 'sc Heerenveen - Go Ahead Eagles'])
    expect(headings(withoutCard(html))).toContain('h2 Te doen (1)')
  })

  it('puts the cards in the sidebar, before the lists in the wide column', async () => {
    await addMatch(coming('12-12T17:45:00'))

    const html = await list()
    const main = /<main[^>]*style="([^"]*)"/u.exec(html)?.[1] ?? ''

    expect(main).toContain('&quot;main side&quot;')
    expect(main).toContain('--hf-page-columns:var(--hf-page-columns-narrow-side)')
    // On a phone and for the keyboard: the sidebar first, then the lists.
    expect(main).toContain('&quot;head&quot; &quot;side&quot; &quot;main&quot;')

    const side = /<section[^>]*aria-label="Naast de wedstrijden"[\s\S]*?(?=<section[^>]*aria-label="Wedstrijden)/u.exec(
      html,
    )?.[0]

    // Aan de beurt, then Nieuwe wedstrijd, then Kwaliteit, then the lists.
    expect([...(side ?? '').matchAll(/aria-labelledby="([^"]+)"/gu)].map(([, id]) => id)).toEqual([
      'aan-de-beurt-kop',
      'nieuwe-wedstrijd-kop',
      'kwaliteit-kop',
    ])
    expect(html.indexOf('kwaliteit-kop')).toBeLessThan(html.indexOf('id="nog-te-spelen"'))
  })

  it('gives the notice of an action a row of its own, above the columns', async () => {
    await addMatch(coming('12-12T17:45:00'))

    const html = await list({ gedaan: 'wedstrijd-weg' })

    expect(html).toContain('&quot;head head&quot; &quot;notice notice&quot; &quot;main side&quot;')
    expect(html.indexOf('De wedstrijd is verwijderd')).toBeLessThan(html.indexOf('aan-de-beurt-kop'))
  })

  it('gives each group a card of its own with the heading as its name', async () => {
    await addMatch({
      goalsAgainst: 1,
      goalsFor: 2,
      kickoffAt: at('12-05T19:00:00'),
      matchDate: `${year}-12-05`,
      status: 'played',
    })
    await addMatch(coming('12-12T17:45:00'))

    const html = await list()

    for (const id of ['te-doen', 'gespeeld', 'nog-te-spelen']) {
      expect(html).toMatch(new RegExp(`<section class="hf-card" aria-labelledby="${id}"><h2 [^>]*id="${id}"`, 'u'))
    }

    expect(html).not.toContain('wedstrijden-kop')
    expect(html.match(/<caption/gu)).toHaveLength(3)
  })

  it('has no card Aan de beurt at the top of the sidebar in an older season', async () => {
    await addMatch({ season: '2024/25' })

    const html = await list({ seizoen: '2024-25' })

    expect(html).toMatch(/aria-label="Naast de wedstrijden"><section[^>]*aria-labelledby="nieuwe-wedstrijd-kop"/u)
    expect(html).toContain('kwaliteit-kop')
  })

  it('has the links to add a match and to the quality as card links at the bottom of their cards, and no loose ones', async () => {
    const html = await list()
    // Nothing stands loose under the introduction.
    expect(html.slice(html.indexOf('</h1>'), html.indexOf('<section'))).not.toContain('<a ')
    expect(html).toMatch(/<p[^>]*><a href="\/beheer\/wedstrijden\/nieuw">Wedstrijd /u)
    expect(html).toMatch(/<p[^>]*><a href="\/beheer\/wedstrijden\/kwaliteit">Kwaliteit van /u)
    expect(html).toContain('Een wedstrijd die Wikipedia niet heeft, zoals een oefenduel.')
    expect(html).toContain('Wat er per seizoen ontbreekt.')
  })

  it('is not there in an older season, nor without a next match when everything is in', async () => {
    await addMatch({ season: '2024/25' })

    expect(await list({ seizoen: '2024-25' })).not.toContain('aan-de-beurt-kop')
    expect(await list()).not.toContain('aan-de-beurt-kop')
  })
})

describe('the match', () => {
  it.each([
    ['says', 'the archive of the Fansite', ['oude-fansite' as const], true],
    ['does not say', 'Wikipedia', ['wikipedia' as const], false],
  ])(
    '%s that the time may stay empty for a match of the centenary book that came from %s',
    async (_, __, previousSources, said) => {
      const id = await addMatch({ dataSource: 'jubileumboek', previousSources })

      expect((await form(id)).includes('Laat hem dan leeg.')).toBe(said)
    },
  )

  it('shows the form with the values of the match, a label for every field and one button per goal that names it', async () => {
    const id = await addMatch({ competition: 'KNVB Beker', round: 'Tweede ronde' })

    await database.db
      .insert(players)
      .values({ position: 'aanvaller', searchTerm: 'oyen', season, sourceName: 'Luca Oyen' })

    const html = await form(id)

    expect(headings(html)).toEqual(
      expect.arrayContaining([
        'h1 sc Heerenveen - N.E.C.',
        'h2 Aftrap',
        'h2 Uitslag',
        'h2 Verlenging en strafschoppen',
        'h2 Doelpunten',
        'h2 Opslaan',
      ]),
    )
    for (const label of [
      'Datum',
      'Tijd',
      'Weekend of dag zonder tijd',
      'Status',
      'sc Heerenveen',
      'N.E.C.',
      'Was er verlenging?',
      'Reden',
    ]) {
      expect(html).toContain(`>${label}`)
    }
    expect(html).toMatch(/D<\/span>oelpunt<\/span> toevoegen<\/button>/u)
    expect(html).not.toContain('Weghalen')
    // The hidden first button makes Enter save.
    expect(html.indexOf('value="opslaan"')).toBeLessThan(html.indexOf('value="doelpunt-toevoegen"'))
    // The reason and the button of the save panel belong to the form of the cards.
    expect(html).toMatch(/<form [^>]*id="wedstrijd"/u)
    expect(html).toMatch(/<input [^>]*form="wedstrijd"[^>]*name="reden"/u)
    expect(html).toMatch(/<button [^>]*form="wedstrijd"[^>]*value="opslaan"/u)
  })

  it('puts the clubs in the order of the match, so an away match starts with the opponent', async () => {
    const away = await form(await addMatch({ home: false }))
    const home = await form(await addMatch({ round: 'Speelronde 12' }))

    expect(away.indexOf('id="uitslag-zij"')).toBeLessThan(away.indexOf('id="uitslag-wij"'))
    expect(home.indexOf('id="uitslag-wij"')).toBeLessThan(home.indexOf('id="uitslag-zij"'))
    expect(headings(away)).toContain('h1 N.E.C. - sc Heerenveen')
  })

  it('has a link back to Wedstrijden, tags for what the editors changed and what is missing, and one column', async () => {
    const id = await addMatch()
    const html = await form(id)

    expect(html).not.toContain('Kruimelpad')
    expect(html.replaceAll(/<[^>]+>/gu, '')).toContain('Terug naar Wedstrijden')
    expect(html).toContain('<span class="hf-meta hf-tag hf-tag-attention">Uitslag ontbreekt</span>')
    expect(html).not.toContain('Terug naar de wedstrijden')
    expect(html).toContain('hf-page-main hf-page-main-grid hf-density-compact')
    expect(html).not.toContain('Laatste invoer')
  })

  it('has no field for extra time in the league', async () => {
    const id = await addMatch()
    const html = await form(id)

    expect(html).not.toContain('id="verlenging"')
    expect(html).not.toContain('strafschoppen-wij')
  })

  it('names the goal in every field and button of it, and offers the squad', async () => {
    const id = await addMatch()

    await database.db
      .insert(players)
      .values({ position: 'aanvaller', searchTerm: 'oyen', season, sourceName: 'Luca Oyen' })
    await saveEntry(
      database.db,
      userId,
      id,
      {
        facts: noFacts,
        goals: [
          {
            minute: 12,
            ours: true,
            ownGoal: false,
            penalty: false,
            player: 'Oyen',
            playerId: null,
            stoppageMinutes: null,
            wikipediaPage: null,
          },
        ],
        kickoff: { dateText: null, kickoffAt: base.kickoffAt ?? null, matchDate: '2026-10-31' },
        result: {
          afterNinetyAgainst: null,
          afterNinetyFor: null,
          extraTime: false,
          goalsAgainst: 0,
          goalsFor: 1,
          penaltiesAgainst: null,
          penaltiesFor: null,
          status: 'played',
        },
      },
      'Wikipedia is achter',
    )

    const html = await form(id)

    // The row header shows the number, and keeps the name of the goal for a screen reader.
    expect(html).toContain(
      '<th scope="row"><span aria-hidden="true">1</span><span class="hf-visually-hidden">Doelpunt 1</span></th>',
    )
    // The six fields of the goal each say which goal they are for, and so does the button.
    expect(html.match(/, doelpunt 1<\/span>/g)).toHaveLength(6)
    expect(html).toMatch(/<button [^>]*aria-label="Doelpunt 1 weghalen" title="Doelpunt 1 weghalen"/u)
    expect(html).toContain('value="doelpunt-weghalen-1"')
    expect(html).toContain('Luca Oyen')
    expect(html).not.toContain('Andere speler</option>')
  })

  it('asks for the squad for a goal of ours and for a name for a goal of the opponent, and keeps the other', async () => {
    const id = await addMatch()
    const goal = (minute: number, ours: boolean) => ({
      minute,
      ours,
      ownGoal: false,
      penalty: false,
      player: ours ? 'Oyen' : 'Sibbing',
      playerId: null,
      stoppageMinutes: null,
      wikipediaPage: null,
    })

    await database.db
      .insert(players)
      .values({ position: 'aanvaller', searchTerm: 'oyen', season, sourceName: 'Luca Oyen' })
    await saveEntry(
      database.db,
      userId,
      id,
      {
        facts: noFacts,
        goals: [goal(12, true), goal(40, false)],
        kickoff: { dateText: null, kickoffAt: base.kickoffAt ?? null, matchDate: '2026-10-31' },
        result: {
          afterNinetyAgainst: null,
          afterNinetyFor: null,
          extraTime: false,
          goalsAgainst: 1,
          goalsFor: 1,
          penaltiesAgainst: null,
          penaltiesFor: null,
          status: 'played',
        },
      },
      'Wikipedia is achter',
    )

    const html = await form(id)
    const hidden = [
      ...html.matchAll(
        /<fieldset class="hf-input-table-item[^"]*" disabled="" hidden="" role="none"><div[^>]*><div[^>]*><label [^>]*for="([^"]+)"/g,
      ),
    ].map(([, field]) => field)

    expect(hidden).toEqual(['doelpunt-1-naam', 'doelpunt-2-speler'])
    // What the hidden field holds stays in the page, and is not sent.
    expect(html).toMatch(/name="doelpunt-2-naam" value="Sibbing"/u)
  })

  it('has as many goals as the result adds up to, empty ones for the goals that are not stored', async () => {
    const id = await addMatch()

    await editMatch(id)

    const html = await form(id)

    expect(html.match(/<th scope="row">/g)).toHaveLength(3)
    expect(html).toContain('for="doelpunt-3-minuut"')
  })

  it('says nowhere that a field is not required, also for the cup', async () => {
    const id = await addMatch({ competition: 'KNVB Beker' })

    await editMatch(id)

    const html = await form(id)

    expect(html).toContain('id="verlenging"')
    expect(html).not.toContain('niet verplicht')
    expect(html).not.toContain('(niet')
    // A field that has to be filled in stays required for the browser and a screen reader.
    expect(html).toMatch(/id="aftrap-datum" required=""/u)
    expect(html).toMatch(/id="doelpunt-1-minuut" required=""/u)
    expect(html).not.toMatch(/id="aftrap-tijd" required=""/u)
  })

  it('has a radio group for the team of a goal and for extra time, and a list for the three kinds', async () => {
    const id = await addMatch({ competition: 'KNVB Beker' })

    await editMatch(id)

    const html = await form(id)

    expect(html).toMatch(/<fieldset class="hf-radio-group"><legend>Was er verlenging\?<\/legend>/u)
    expect(html).toMatch(/<legend>Team<span class="hf-visually-hidden">, doelpunt 1<\/span><\/legend>/u)
    expect(html).toMatch(/type="radio" name="doelpunt-1-kant" value="wij"/u)
    expect(html).toContain('<select class="hf-width-natural" name="doelpunt-1-soort"')
    expect(html).toMatch(/<select [^>]*name="status"/u)
    expect(html).toMatch(/<option value="cancelled">Geannuleerd<\/option>/u)
  })

  it('says how soon a save shows, from the time the data is kept, and longer for an earlier season', async () => {
    const current = await form(await addMatch())
    const past = await form(await addMatch({ round: 'Speelronde 1', season: '2025/26' }))

    expect(current).toContain('Staat binnen vijf minuten op de site.')
    expect(past).toContain('Staat binnen een uur op de site.')
    expect(await form(await addMatch({ round: 'Speelronde 12' }), { gedaan: 'opgeslagen' })).toContain(
      'Je invoer is bewaard. Staat binnen vijf minuten op de site.',
    )
    expect(`${current}${past}`).not.toMatch(/meteen|staat nu/u)
  })

  it('tells what the editors entered, who did it and why, and the button to take it away with its own reason', async () => {
    const id = await addMatch()

    expect(await form(id)).not.toContain('Invoer weghalen')

    await saveEntry(
      database.db,
      userId,
      id,
      {
        facts: noFacts,
        goals: [],
        kickoff: { dateText: null, kickoffAt: base.kickoffAt ?? null, matchDate: '2026-10-31' },
        result: {
          afterNinetyAgainst: null,
          afterNinetyFor: null,
          extraTime: false,
          goalsAgainst: 0,
          goalsFor: 0,
          penaltiesAgainst: null,
          penaltiesFor: null,
          status: 'played',
        },
      },
      'Wikipedia is achter',
    )

    const html = await form(id)

    expect(headings(html)).toContain('h2 Laatste invoer')
    expect(html).toContain('<span class="hf-meta hf-tag hf-tag-highlight">Aangepast: uitslag</span>')
    expect(html).toContain('Onderdelen: uitslag')
    expect(html).toContain('Door: sanne@example.org')
    expect(html).toContain('Reden: Wikipedia is achter')
    // The block with the red button is closed, and the button names the match.
    expect(html).toMatch(/<details class="hf-disclosure"><summary>Invoer weghalen/u)
    expect(html).toContain('aria-label="Invoer weghalen voor Speelronde 11 (Eredivisie): sc Heerenveen - N.E.C."')
    expect(html).toContain('hf-button-danger')
    expect(html).toContain('Reden om de invoer weg te halen')
  })

  it('shows the last entry without a line for the reason when there is none', async () => {
    const id = await addMatch()

    await saveEntry(
      database.db,
      userId,
      id,
      {
        facts: noFacts,
        goals: [],
        kickoff: { dateText: null, kickoffAt: base.kickoffAt ?? null, matchDate: '2026-10-31' },
        result: {
          afterNinetyAgainst: null,
          afterNinetyFor: null,
          extraTime: false,
          goalsAgainst: 0,
          goalsFor: 0,
          penaltiesAgainst: null,
          penaltiesFor: null,
          status: 'played',
        },
      },
      undefined,
    )

    const html = await form(id)

    expect(html).toContain('Door: sanne@example.org')
    expect(html).not.toContain('Reden:')
  })

  describe('a difference with Wikipedia that waits', () => {
    /** A match with an entry of the result, and a waiting difference about it. */
    async function withDifference() {
      const id = await addMatch()

      await saveEntry(
        database.db,
        userId,
        id,
        {
          facts: noFacts,
          goals: [],
          kickoff: { dateText: null, kickoffAt: base.kickoffAt ?? null, matchDate: '2026-10-31' },
          result: {
            afterNinetyAgainst: null,
            afterNinetyFor: null,
            extraTime: false,
            goalsAgainst: 0,
            goalsFor: 2,
            penaltiesAgainst: null,
            penaltiesFor: null,
            status: 'played',
          },
        },
        'Wikipedia is achter',
      )
      await database.db.insert(matchChanges).values({
        changed: 'uitslag',
        class: 'suspicious',
        competition: 'Eredivisie',
        firstSeenAt: new Date('2026-11-02T10:00:00Z'),
        lastSeenAt: new Date('2026-11-02T10:00:00Z'),
        matchId: id,
        newValue: 'sc Heerenveen 1–1 N.E.C.',
        oldValue: 'sc Heerenveen 2–0 N.E.C.',
        part: 'result',
        reason: 'wijkt af van de invoer van de redactie',
        round: 'Speelronde 11',
        season,
        status: 'pending',
      })

      return id
    }

    it('shows both values side by side on the page of the match, with the day the import takes over', async () => {
      const id = await withDifference()
      const html = await form(id)

      expect(headings(html)).toContain('h2 Wikipedia wijkt af: uitslag')
      expect(html).toMatch(/>Onze invoer<\/th><th[^>]*>Wikipedia<\/th>/u)
      expect(html).toContain('<td>sc Heerenveen 2–0 N.E.C.</td><td>sc Heerenveen 1–1 N.E.C.</td>')
      expect(html).toContain('9 nov')
    })

    it('names the archive of the Fansite, and Wikipedia nowhere, on the card of its kept goals (#2856)', async () => {
      const id = await withDifference()

      await database.db.update(matchChanges).set({ part: 'goals', reason: oldSiteGoalsReason })

      const html = await form(id)
      const card =
        /<h2[^>]*>Doelpunten uit het archief van de Fansite tellen niet op<\/h2>.*?<\/form>/su.exec(html)?.[0] ?? ''
      const buttons = [...card.matchAll(/<button[^>]*aria-label="([^"]*)"[^>]*>(.*?)<\/button>/g)].map(
        ([, name, text]) => [text, name],
      )

      expect(card).toContain('Stond bij de wedstrijd: sc Heerenveen 2–0 N.E.C.')
      expect(card).toContain('Archief van de Fansite: sc Heerenveen 1–1 N.E.C.')
      expect(card).not.toContain('Wikipedia')
      expect(buttons).toEqual([
        ['Neem de lijst over', expect.stringMatching(/^Neem de lijst over: de doelpunten van Speelronde 11/)],
        ['Neem de lijst niet over', expect.stringMatching(/^Neem de lijst niet over: de doelpunten van Speelronde 11/)],
      ])
    })

    it.each([
      ['the kept goals', oldSiteGoalsReason],
      ['a difference from the archive of the Fansite', sourceDifferenceReasons['oude-fansite']],
    ])('labels a match with %s in the list as "Verschil wacht" (#2856)', async (_what, reason) => {
      await withDifference()
      await database.db.update(matchChanges).set({ reason })

      const html = await list()

      expect(html.match(/hf-tag-attention">Verschil wacht<\/span>/g)).toHaveLength(2)
      expect(html).not.toContain('Wikipedia wijkt af')
    })

    it('gives a match with both kinds of difference both labels (#2856)', async () => {
      const id = await withDifference()

      await database.db.insert(matchChanges).values({
        changed: 'doelpunten',
        class: 'suspicious',
        competition: 'Eredivisie',
        firstSeenAt: new Date('2026-11-02T10:00:00Z'),
        lastSeenAt: new Date('2026-11-02T10:00:00Z'),
        matchId: id,
        oldValue: 'geen',
        part: 'goals',
        reason: oldSiteGoalsReason,
        round: 'Speelronde 11',
        season,
        status: 'pending',
      })

      const html = await list()

      expect(html).toContain('hf-tag-attention">Wikipedia wijkt af</span>')
      expect(html).toContain('hf-tag-attention">Verschil wacht</span>')
    })

    it('names both sources of a difference between two sources, and says that nothing is taken over by itself (#974)', async () => {
      const id = await withDifference()

      await database.db.update(matchChanges).set({ reason: sourceDifferenceReasons['oude-fansite'] })

      const html = await form(id)
      const buttons = [...html.matchAll(/<button[^>]*aria-label="([^"]*)"[^>]*>(.*?)<\/button>/g)].map(
        ([, name, text]) => [text, name],
      )

      expect(headings(html)).toContain('h2 De sc Heerenveen Fansite wijkt af: uitslag')
      expect(html).toMatch(/>Wikipedia<\/th><th[^>]*>De sc Heerenveen Fansite<\/th>/u)
      expect(html).toContain('<td>sc Heerenveen 2–0 N.E.C.</td><td>sc Heerenveen 1–1 N.E.C.</td>')
      expect(html).toContain('De import neemt hier niets vanzelf over.')
      expect(html).not.toMatch(/>Onze invoer<\/th>/u)
      expect(buttons).toEqual(
        expect.arrayContaining([
          [
            'Neem de sc Heerenveen Fansite over',
            expect.stringMatching(/^Neem de sc Heerenveen Fansite over: de uitslag van Speelronde 11/),
          ],
          ['Houd Wikipedia', expect.stringMatching(/^Houd Wikipedia: de uitslag van Speelronde 11/)],
        ]),
      )
    })

    it('has two buttons, each with a name that says which match and part it is for, and one reason', async () => {
      const html = await form(await withDifference())
      const buttons = [...html.matchAll(/<button[^>]*aria-label="([^"]*)"[^>]*>(.*?)<\/button>/g)].map(
        ([, name, text]) => [text, name],
      )

      expect(buttons).toEqual(
        expect.arrayContaining([
          ['Neem Wikipedia over', expect.stringMatching(/^Neem Wikipedia over: de uitslag van Speelronde 11/)],
          ['Houd onze invoer', expect.stringMatching(/^Houd onze invoer: de uitslag van Speelronde 11/)],
        ]),
      )
      expect(html).toContain('Reden voor je besluit over de uitslag')
      expect(html.match(/id="besluit-\d+-reden"/g)).toHaveLength(1)
    })

    describe('"Kopieer voor Wikipedia" (#1026)', () => {
      /** A played match with our goals, and a pending difference about one part. */
      async function withCopy(part: 'facts' | 'goals' | 'kickoff' | 'result', of = season) {
        const id = await addMatch({ attendance: 26100, goalsAgainst: 0, goalsFor: 1, season: of, status: 'played' })

        await database.db.insert(wikipediaPages).values({
          kind: 'programme',
          language: 'nl',
          readAt: new Date('2026-11-03T10:00:00Z'),
          season: of,
          title: 'Eredivisie 2026/27',
        })
        await database.db.insert(matchGoals).values({
          matchId: id,
          minute: 12,
          ours: true,
          sourceName: 'Van Bergen',
        })
        await database.db.insert(matchChanges).values({
          changed: part,
          class: 'improvement',
          competition: 'Eredivisie',
          firstSeenAt: new Date('2026-11-02T10:00:00Z'),
          lastSeenAt: new Date('2026-11-02T10:00:00Z'),
          matchId: id,
          newValue: 'andere waarde',
          oldValue: 'onze waarde',
          part,
          proposal: JSON.stringify({ attendance: 12000, note: null, part: 'facts', referee: null, stadium: null }),
          reason: 'wijkt af van de invoer van de redactie',
          round: 'Speelronde 11',
          season: of,
          status: 'pending',
        })

        return id
      }

      it('gives the goals a field with the text and a link to the page, and a note about a published source', async () => {
        const html = await form(await withCopy('goals'))

        expect(html).toContain('Tekst voor Wikipedia: de doelpunten van')
        expect(html).toContain('|goals1=[[Van Bergen]] {{goal|12}}')
        expect(html).toContain('href="https://nl.wikipedia.org/wiki/Eredivisie_2026/27"')
        expect(html).toContain('Plak het op Eredivisie 2026/27 op ')
        expect(html).toContain('gepubliceerde bron')
        expect(html).not.toContain('sc Heerenveen Fansite</textarea>')
        expect(html).toMatch(/<textarea[^>]*readOnly=""|<textarea[^>]*readonly=""/i)
      })

      it('gives the attendance a field when Wikipedia has another number', async () => {
        const html = await form(await withCopy('facts'))

        expect(html).toContain('Tekst voor Wikipedia: het aantal toeschouwers van')
        expect(html).toContain('|attendance=26100')
      })

      it.each(['2008/09', '2009/10'])(
        'names no programme page as the source of a league match of %s (#2727)',
        async (of) => {
          const html = await form(await withCopy('goals', of))

          expect(html).toContain('Wikipedia wijkt af')
          expect(html).not.toContain('https://nl.wikipedia.org/wiki/Eredivisie_2026/27')
          expect(html).not.toContain('Plak het op Eredivisie')
        },
      )

      it.each(['kickoff', 'result'] as const)('gives no field or button for the part %s', async (part) => {
        const html = await form(await withCopy(part))

        expect(html).toContain('Wikipedia wijkt af')
        expect(html).not.toContain('Tekst voor Wikipedia')
        expect(html).not.toContain('Kopieer voor Wikipedia')
      })

      it('never names our own site in the text', async () => {
        const html = await form(await withCopy('goals'))
        const text = /<textarea[^>]*>([^<]*)<\/textarea>/.exec(html)?.[1] ?? ''

        expect(text).not.toMatch(/heerenveen\.org|Fansite/i)
      })
    })

    it('shows nothing about a difference when none waits, or when it was decided', async () => {
      const id = await withDifference()

      await database.db.update(matchChanges).set({ status: 'rejected' })

      expect(await form(id)).not.toContain('Wikipedia wijkt af')
      expect(await form(await addMatch({ round: 'Speelronde 12' }))).not.toContain('Wikipedia wijkt af')
    })

    it('labels the match in the list in words, and not a match without a difference', async () => {
      await withDifference()
      await addMatch({ round: 'Speelronde 12' })

      const html = await list()

      // In Te doen and in Gespeeld, for the one match.
      expect(html.match(/<span class="hf-meta hf-tag hf-tag-attention">Wikipedia wijkt af<\/span>/g)).toHaveLength(2)
      expect(html).not.toContain('hf-tag-highlight')
    })

    it('puts a match with a difference in Te doen, also before it is played', async () => {
      const id = await withDifference()

      await database.db
        .update(matches)
        .set({ ...nextWeek, goalsAgainst: null, goalsFor: null, status: 'scheduled' })
        .where(eq(matches.id, id))

      const html = await list()

      expect(headings(withoutCard(html))).toEqual(['h1 Wedstrijden', 'h2 Te doen (1)', 'h2 Nog te spelen (1)'])
      expect(html).toContain('hf-tag-attention">Wikipedia wijkt af</span>')
    })

    it('finds the match of an earlier season at the address of the start page', async () => {
      const id = await addMatch({ round: 'Speelronde 3', season: '2024/25' })

      await database.db.insert(matchEdits).values({
        beforeGoals: '',
        beforeMatch: '',
        editedAt: new Date(),
        editedBy: userId,
        goalsEdited: false,
        kickoffEdited: false,
        matchId: id,
        reason: 'x',
        resultEdited: true,
      })
      await database.db.insert(matchChanges).values({
        changed: 'uitslag',
        class: 'suspicious',
        competition: 'Eredivisie',
        firstSeenAt: new Date('2026-11-02T10:00:00Z'),
        lastSeenAt: new Date('2026-11-02T10:00:00Z'),
        matchId: id,
        oldValue: 'a',
        part: 'result',
        reason: 'x',
        round: 'Speelronde 3',
        season: '2024/25',
        status: 'pending',
      })

      const html = await list({ seizoen: '2024-25' })

      expect(html).toContain('<h2 class="hf-heading-2" id="te-doen">Te doen (1)</h2>')
      expect(html.match(/<span class="hf-meta hf-tag hf-tag-attention">Wikipedia wijkt af<\/span>/g)).toHaveLength(2)
    })

    it('tells the editor on the list that a difference was decided already', async () => {
      expect(await list({ fout: 'besloten' })).toContain('Over deze afwijking of wijziging is al beslist')
    })
  })

  it.each([
    ['gehouden', 'Invoer gehouden'],
    ['lijst-gehouden', 'Lijst niet overgenomen'],
    ['lijst-niet-gelukt', 'Niet overgenomen'],
    ['lijst-overgenomen', 'Lijst overgenomen'],
    ['niet-gelukt', 'Niet overgenomen'],
    ['overgenomen', 'Wikipedia overgenomen'],
    ['opgeslagen', 'Opgeslagen'],
    ['ongewijzigd', 'Niets veranderd'],
    ['weggehaald', 'Invoer weggehaald'],
    ['geen-invoer', 'Niets weggehaald'],
    ['wikipedia-overgenomen', 'Wikipedia overgenomen'],
    ['wijziging-afgewezen', 'Wijziging afgewezen'],
    ['wijziging-niet-gelukt', 'Niet overgenomen'],
  ])('tells what the last action did, in a notice without a heading: %s', async (done, title) => {
    const id = await addMatch()
    const html = await form(id, { gedaan: done })

    expect(html).toMatch(new RegExp(`<p class="hf-notice" role="status"><strong>${title}\\.</strong> `, 'u'))
    expect(headings(html).join()).not.toContain(title)
  })

  describe('a change of Wikipedia that is held back', () => {
    const wikipedia: ReadMatch = {
      afterNinetyAgainst: null,
      afterNinetyFor: null,
      attendance: null,
      competition: 'KNVB Beker',
      dateText: null,
      extraTime: false,
      factsProblem: null,
      goals: null,
      goalsAgainst: 0,
      goalsFor: 1,
      goalsProblem: null,
      home: true,
      kickoffAt: new Date('2014-02-05T19:45:00Z'),
      matchDate: '2014-02-05',
      neutral: false,
      note: null,
      opponent: 'Ajax',
      opponentPage: null,
      penaltiesAgainst: null,
      penaltiesFor: null,
      referee: null,
      round: 'Achtste finale',
      stadium: null,
      status: 'played',
    }

    /** The cup match of 2013/14 where Wikipedia now calls the goal of Ziyech a penalty. */
    async function withHeldChange(overrides: Partial<typeof matchChanges.$inferInsert> = {}, season = '2013/14') {
      const id = await addMatch({
        competition: 'KNVB Beker',
        goalsAgainst: 0,
        goalsFor: 1,
        kickoffAt: new Date('2014-02-05T19:45:00Z'),
        matchDate: '2014-02-05',
        opponent: 'Ajax',
        resultSetAt: new Date('2014-02-05T22:00:00Z'),
        round: 'Achtste finale',
        season,
        status: 'played',
      })

      await database.db
        .insert(matchGoals)
        .values({ matchId: id, minute: 12, ours: true, ownGoal: false, penalty: false, sourceName: 'Hakim Ziyech' })

      const [inserted] = await database.db
        .insert(matchChanges)
        .values({
          changed: 'goals',
          class: 'suspicious',
          competition: 'KNVB Beker',
          firstSeenAt: new Date('2026-11-01T10:00:00Z'),
          lastSeenAt: new Date('2026-11-03T10:00:00Z'),
          matchId: id,
          newValue: 'x',
          oldValue: 'y',
          proposal: encodeProposal({
            clubId: 1,
            goals: [
              {
                minute: 12,
                ours: true,
                ownGoal: false,
                penalty: true,
                personId: null,
                player: 'Hakim Ziyech',
                playerId: null,
                playerPage: null,
                stoppageMinutes: null,
              },
            ],
            match: wikipedia,
          }),
          reason: 'the goals changed in a match played 4 days ago',
          round: 'Achtste finale',
          season,
          status: 'pending',
          timesSeen: 2,
          ...overrides,
        })
        .$returningId()

      await database.db.insert(wikipediaPages).values({
        kind: 'cup',
        readAt: new Date('2026-11-03T10:00:00Z'),
        season,
        title: `KNVB Beker ${season} (mannen)`,
      })

      return { changeId: inserted?.id ?? 0, id }
    }

    it('shows what the site has and what Wikipedia says, why it waits, and since when', async () => {
      const { id } = await withHeldChange()
      const html = await form(id)

      expect(headings(html)).toEqual(
        expect.arrayContaining(['h1 sc Heerenveen - Ajax', 'h2 Wikipedia wacht: doelpunten']),
      )
      expect(html).toContain('Op de site: 12’ Hakim Ziyech. Wikipedia: 12’ Hakim Ziyech (strafschop).')
      expect(html).toContain('De doelpunten van een wedstrijd die 4 dagen geleden werd gespeeld, zijn veranderd.')
      expect(html).toContain('Wikipedia zegt dit sinds 1 november 2026')
      expect(html).toContain('De import zag het 2 keer, voor het laatst op 3 november 2026')
    })

    it('tells what happens without a decision: in a season that is over, nothing', async () => {
      const { id } = await withHeldChange()
      const html = await form(id)

      expect(html).toContain(
        'Het seizoen is voorbij of bijna voorbij, dus de import neemt dit niet vanzelf over. Zonder besluit blijft de huidige waarde staan.',
      )
      expect(html).not.toContain('Zonder besluit neemt de import dit over')
    })

    it('tells what happens without a decision: in the season that is on, the import takes it over after seven days', async () => {
      const { id } = await withHeldChange({}, season)
      const html = await form(id)

      expect(html).toContain('Zonder besluit neemt de import dit over op 8 november 2026')
      expect(html).not.toContain('Het seizoen is voorbij')
    })

    it('links to the page of the season on Wikipedia, as a plain link', async () => {
      const { id } = await withHeldChange()
      const html = await form(id)

      expect(html).toContain(
        '<a href="https://nl.wikipedia.org/wiki/KNVB_Beker_2013/14_(mannen)">Bekijk KNVB Beker 2013/14 (mannen) op ',
      )
    })

    it('says that the match is no longer on the page, and what taking over does', async () => {
      const { id } = await withHeldChange({
        changed: 'removed',
        newValue: null,
        proposal: null,
        reason: 'the match is no longer on the page',
      })
      const html = await form(id)

      expect(headings(html)).toContain('h2 Wikipedia wacht: het weghalen van de wedstrijd')
      expect(html).toContain('Wikipedia: de wedstrijd staat niet meer op de pagina.')
      expect(html).toContain('De wedstrijd staat niet meer op de pagina.')
    })

    it('says that a match with a prediction stays until an editor decides, and what hangs on it', async () => {
      const { id } = await withHeldChange(
        { changed: 'removed', newValue: null, proposal: null, reason: 'the match is no longer on the page' },
        season,
      )

      await database.db
        .insert(predictions)
        .values({ fullTimeAway: 0, fullTimeHome: 1, halftimeAway: 0, halftimeHome: 0, matchId: id })

      const html = await form(id)

      expect(html).toContain('De wedstrijd blijft staan tot een redacteur beslist.')
      expect(html).toContain('Wat eraan hangt: 1 voorspelling.')
      expect(html).not.toContain('Zonder besluit neemt de import dit over')
    })

    it('has two buttons that name the match and what changes, and one reason with a hint', async () => {
      const { changeId, id } = await withHeldChange()
      const html = await form(id)
      const buttons = [...html.matchAll(/<button[^>]*aria-label="([^"]*)"[^>]*>(.*?)<\/button>/g)].map(
        ([, name, text]) => [text, name],
      )

      expect(buttons).toEqual(
        expect.arrayContaining([
          [
            'Neem Wikipedia over',
            expect.stringMatching(/^Neem Wikipedia over: doelpunten van Achtste finale \(KNVB Beker\)/),
          ],
          ['Wijs af', expect.stringMatching(/^Wijs af: doelpunten van Achtste finale \(KNVB Beker\)/)],
        ]),
      )
      expect(html).toContain('Reden voor je besluit over doelpunten')
      expect(html).toContain('Mag leeg. Komt in het logboek, hoogstens 300 tekens.')
      expect(html).toContain(`id="wijziging-${changeId}-reden"`)
    })

    it('shows nothing when the change was decided, or belongs to a difference with an entry', async () => {
      const { changeId, id } = await withHeldChange()

      await database.db.update(matchChanges).set({ part: 'result' }).where(eq(matchChanges.id, changeId))
      expect(await form(id)).not.toContain('Wikipedia wacht')

      await database.db
        .update(matchChanges)
        .set({ part: null, status: 'accepted' })
        .where(eq(matchChanges.id, changeId))
      expect(await form(id)).not.toContain('Wikipedia wacht')
    })

    it('finds the match in Te doen for any season, with a label in words', async () => {
      await withHeldChange()
      await addMatch({
        competition: 'Eredivisie',
        goalsAgainst: 0,
        goalsFor: 0,
        round: 'Speelronde 12',
        season: '2013/14',
        status: 'played',
      })

      const html = await list({ seizoen: '2013-14' })
      const todo = html.slice(html.indexOf('id="te-doen"'), html.indexOf('id="gespeeld"'))

      expect(headings(html)).toContain('h2 Te doen (1)')
      expect(headings(html)).toContain('h2 Gespeeld (2)')
      expect(todo.match(/<span class="hf-meta hf-tag hf-tag-attention">Wikipedia wacht<\/span>/g)).toHaveLength(1)
      expect(todo).toContain('Achtste finale')
      expect(todo).not.toContain('Speelronde 12')
      expect(html).not.toContain('hf-tag-attention">Wikipedia wijkt af')
    })

    it('finds a match in Te doen when Wikipedia holds a change before it is played', async () => {
      const { id } = await withHeldChange({}, season)

      await database.db
        .update(matches)
        .set({ ...nextWeek, goalsAgainst: null, goalsFor: null, resultSetAt: null, status: 'scheduled' })
        .where(eq(matches.id, id))

      expect(headings(withoutCard(await list()))).toEqual(['h1 Wedstrijden', 'h2 Te doen (1)', 'h2 Nog te spelen (1)'])
    })

    it('tells the list that the match is removed, from the address', async () => {
      expect(await list({ gedaan: 'verwijderd' })).toContain('De wedstrijd is weggehaald')
    })

    it('is for the editor: an author does not get the page', async () => {
      const { id } = await withHeldChange()

      requireRole.mockRejectedValue(new Error('not found'))

      await expect(form(id)).rejects.toThrow('not found')
      await expect(list()).rejects.toThrow('not found')
    })
  })

  it('says nothing for an action it does not know', async () => {
    const id = await addMatch()

    expect(await form(id, { gedaan: 'iets-anders' })).not.toContain('hf-notice')
  })

  it('is not there for a match that does not exist, or a number that is not one', async () => {
    await expect(form(99_999)).rejects.toThrow('not found')
    await expect(form('abc')).rejects.toThrow('not found')
  })
})

describe('the parts of the form of a match (#1162)', () => {
  /** The links of the navigation of the parts, with the one that is current. */
  const parts = (html: string) => {
    const nav = /<nav[^>]*aria-label="Delen van de wedstrijd"[^>]*>(.*?)<\/nav>/su.exec(html)?.[1] ?? ''

    return [...nav.matchAll(/<a ([^>]*)>(.*?)<\/a>/gu)].map(
      ([, attributes, text]) => `${text}${attributes?.includes('aria-current="page"') ? ' (hier)' : ''}`,
    )
  }

  it('has a navigation to the parts on the whole form, with Alles as the current one', async () => {
    const id = await addMatch({ goalsAgainst: 0, goalsFor: 1, status: 'played' })

    expect(parts(await form(id))).toEqual([
      'Alles (hier)',
      'Uitslag',
      'Details',
      'Doelpunten',
      'Wedstrijdgegevens',
      'Citaten van het forum',
    ])
  })

  it('links to the screen of the quotes of forum members, also for a match that has not been played', async () => {
    const id = await addMatch({ status: 'scheduled' })
    const html = await form(id)

    expect(parts(html)).toContain('Citaten van het forum')
    expect(html).toContain(`href="/beheer/wedstrijden/${id}/citaten"`)
  })

  it('shows only the cards of a part, with the save panel and a link to the whole form', async () => {
    const id = await addMatch({ goalsAgainst: 0, goalsFor: 1, status: 'played' })
    const html = await partForm(id, 'details')

    expect(parts(html)).toEqual([
      'Alles',
      'Uitslag',
      'Details (hier)',
      'Doelpunten',
      'Wedstrijdgegevens',
      'Citaten van het forum',
    ])
    expect(html).toContain('id="details-kop"')
    expect(html).not.toContain('id="aftrap-kop"')
    expect(html).not.toContain('id="doelpunten"')
    expect(html).toContain('id="opslaan-kop"')
    expect(html).toContain(`<a href="/beheer/wedstrijden/${id}" id="hele-wedstrijd">Hele wedstrijd bewerken</a>`)
    expect(headings(html).filter((heading) => heading.startsWith('h1'))).toHaveLength(1)
  })

  it('has the kick-off and the result together, and the goals on their own', async () => {
    const id = await addMatch({ goalsAgainst: 0, goalsFor: 1, status: 'played' })
    const result = await partForm(id, 'uitslag')
    const goals = await partForm(id, 'doelpunten')

    expect(result).toContain('id="aftrap-kop"')
    expect(result).toContain('id="uitslag-kop"')
    expect(result).not.toContain('id="details-kop"')
    expect(goals).toContain('id="doelpunten"')
    expect(goals).not.toContain('id="uitslag-kop"')
  })

  it('names the part in the title of the tab', async () => {
    expect((await matchMetadataOf({ params: Promise.resolve({ deel: ['doelpunten'], id: '1' }) })).title).toBe(
      'Wedstrijd invullen: doelpunten',
    )
  })

  it('says with which name a goal of ours without a player came in', async () => {
    const id = await addMatch({ goalsAgainst: 0, goalsFor: 2, status: 'played' })

    await database.db.insert(matchGoals).values([
      { matchId: id, minute: 12, ours: true, sourceName: 'Hansen' },
      { matchId: id, minute: 40, ours: true, sourceName: '' },
    ])

    expect(await partForm(id, 'doelpunten')).toContain(
      'Zonder speler binnengekomen: doelpunt 1 als &quot;Hansen&quot;.',
    )
  })

  it('gives the part Details at /details and leaves /gegevens to the match data (#2917)', async () => {
    const id = await addMatch({ goalsAgainst: 0, goalsFor: 1, status: 'played' })

    expect(await partForm(id, 'details')).toContain('id="details-kop"')
    // The folder `gegevens` is the screen of the match data, which wins from the catch-all.
    await expect(partForm(id, 'gegevens')).rejects.toThrow('not found')

    const data = await RecordPage({ params: Promise.resolve({ id: String(id) }), searchParams: Promise.resolve({}) })

    expect(renderToStaticMarkup(data)).toMatch(/<h1[^>]*>Wedstrijdgegevens: /u)
  })

  it('is not found for an unknown part, or for the changes when none wait', async () => {
    const id = await addMatch({ goalsAgainst: 0, goalsFor: 1, status: 'played' })

    await expect(partForm(id, 'wedstrijdgegevens')).rejects.toThrow('not found')
    await expect(partForm(id, 'iets')).rejects.toThrow('not found')
    await expect(partForm(id, 'constructor')).rejects.toThrow('not found')
    await expect(partForm(id, 'wijzigingen')).rejects.toThrow('not found')
  })

  it('has "Opslaan en volgende" when the editor comes from a column of the table that leads to the part (#1163)', async () => {
    const id = await addMatch({ goalsAgainst: 0, goalsFor: 1, status: 'played' })

    expect(await partForm(id, 'details', { kolom: 'details' })).toContain('value="volgende"')
    expect(await partForm(id, 'details', { gedaan: 'volgende-opgeslagen', kolom: 'details' })).toContain(
      'De vorige wedstrijd is opgeslagen. Dit is de volgende wedstrijd die dit gegeven mist.',
    )
    expect(await partForm(id, 'uitslag', { kolom: 'aftrap' })).toContain('value="volgende"')
    expect(await partForm(id, 'details', { kolom: 'doelpunten' })).not.toContain('value="volgende"')
    expect(await partForm(id, 'details')).not.toContain('value="volgende"')
  })

  it('goes back to where the editor came from, only for a page of the admin', async () => {
    const id = await addMatch({ goalsAgainst: 0, goalsFor: 1, status: 'played' })

    expect(await partForm(id, 'details', { terug: '/beheer/wedstrijden/kwaliteit' })).toContain(
      'href="/beheer/wedstrijden/kwaliteit">Annuleren</a>',
    )
    expect(await partForm(id, 'details', { terug: 'https://example.org' })).toContain(
      'href="/beheer/wedstrijden">Annuleren</a>',
    )
  })
})

describe('the record in the list and on the match', () => {
  it('has a column Gegevens with one word, and a dash for a match that was not played', async () => {
    await addMatch(playedAway)
    // A match of a later day has no record yet; one of today or before can have one.
    await addMatch({ matchDate: '2099-01-01' })

    const html = await list()

    expect(html).toContain('scope="col">Gegevens</th>')
    // A played match of the current season without a record: work to do.
    expect(html).toContain('<td><span class="hf-meta hf-tag hf-tag-todo">Geen</span></td>')
    expect(html).toContain('Geen gegevens: de wedstrijd is niet gespeeld')
    // The name of the match is the only link in a row.
    expect(html).not.toMatch(/>(Invullen|Openen|Bijhouden)</u)
  })

  it('says in words if the record is not finished, done or does not fit', async () => {
    const id = await withRecord('klaar')

    expect(await list()).toMatch(/<td>Klaar<\/td>/u)

    await database.db.update(matches).set({ goalsFor: 3 }).where(eq(matches.id, id))
    expect(await list()).toContain('hf-tag-attention">Klopt niet</span>')

    await database.db.update(matches).set({ goalsFor: 2 }).where(eq(matches.id, id))
    await database.pool.query("UPDATE match_records SET status = 'bezig'")
    expect(await list()).toContain('<td><span class="hf-meta hf-tag hf-tag-todo">Niet af</span></td>')

    // In an older season a record that is not done is a plain word.
    await database.db.update(matches).set({ season: '2025/26' }).where(eq(matches.id, id))
    expect(await list({ seizoen: '2025-26' })).toMatch(/<td>Niet af<\/td>/u)
  })

  it('sends the link of a match to Bijhouden while it is played, to the record when it can have one, and else to the match', async () => {
    const live = await addMatch({ kickoffAt: new Date(Date.now() - 30 * 60 * 1000) })
    const played = await addMatch({ goalsAgainst: 1, goalsFor: 2, round: 'Speelronde 12', status: 'played' })
    const planned = await addMatch({ matchDate: '2099-01-01', round: 'Speelronde 13' })
    const postponed = await addMatch({ round: 'Speelronde 14', status: 'postponed' })

    const html = await list()
    const link = (id: number) => new RegExp(`<a href="/beheer/wedstrijden/${id}[^"]*">`, 'u').exec(html)?.[0]

    expect(link(live)).toBe(`<a href="/beheer/wedstrijden/${live}/gegevens/live">`)
    expect(link(played)).toBe(`<a href="/beheer/wedstrijden/${played}/gegevens">`)
    expect(link(planned)).toBe(`<a href="/beheer/wedstrijden/${planned}">`)
    expect(link(postponed)).toBe(`<a href="/beheer/wedstrijden/${postponed}">`)
    expect(html).toMatch(/<td>Live<\/td>/u)
  })

  it('links the match to its record, and shows the goals of a match with a record without fields', async () => {
    const id = await withRecord('klaar')
    const html = await form(id)

    expect(html).toMatch(new RegExp(`href="/beheer/wedstrijden/${id}/gegevens"[^>]*>Wedstrijdgegevens</a>`, 'u'))
    expect(html).toContain('De doelpunten van deze wedstrijd staan in de wedstrijdgegevens.')
    expect(html).toContain('12’ Speler 9')
    expect(html).not.toContain('doelpunt-1-minuut')
    expect(html).not.toContain('value="doelpunt-toevoegen"')
    // The rest of the form is there.
    expect(html).toContain('id="aftrap-datum"')
    expect(html).toContain('id="uitslag-wij"')
  })

  it('links a match that was played to its record when it has none, and a match that was not played has no link', async () => {
    const played = await addMatch({ goalsAgainst: 1, goalsFor: 2, status: 'played' })
    const planned = await addMatch({ matchDate: '2099-01-01', round: 'Speelronde 12' })
    const today = await addMatch({ round: 'Speelronde 13' })

    expect(await form(played)).toMatch(
      new RegExp(`href="/beheer/wedstrijden/${played}/gegevens"[^>]*>Wedstrijdgegevens</a>`, 'u'),
    )
    expect(await form(played)).toContain('value="doelpunt-toevoegen"')
    expect(await form(planned)).not.toContain('/gegevens')
    // A match that is still being played, from its day on, can have a record too.
    expect(await form(today)).toMatch(
      new RegExp(`href="/beheer/wedstrijden/${today}/gegevens"[^>]*>Wedstrijdgegevens</a>`, 'u'),
    )
  })
})

describe('the way to a new player in the form of a match', () => {
  it('has a link at the goals to the form that adds a player to the season, with the match to come back to', async () => {
    const id = await addMatch({ round: 'Speelronde 12' })
    const html = await form(id)

    expect(html).toMatch(
      new RegExp(
        `<a[^>]*href="/beheer/spelers/nieuw\\?seizoen=2026-27&amp;wedstrijd=${id}"[^>]*>De speler staat er niet in\\? Voeg hem toe aan de selectie van 2026/27 \\(opent in een nieuw tabblad\\)</a>`,
        'u',
      ),
    )
  })

  it('says after the save that the player is in the list of the goals', async () => {
    const html = await form(await addMatch({ round: 'Speelronde 12' }), { gedaan: 'speler-toegevoegd' })

    expect(html).toContain('<strong>Speler toegevoegd.</strong> De speler staat nu in de kiezer bij de doelpunten.')
  })
})

describe('the card with the opponent’s players (#2392)', () => {
  it('links to the screen, with the fields and the goals, only when there is something to show', async () => {
    const id = await addMatch({ goalsAgainst: 1, goalsFor: 0, status: 'played' })
    const link = `href="/beheer/wedstrijden/${id}/tegenstander"`

    expect(await form(id)).not.toContain(link)

    await database.db.insert(matchGoals).values({ matchId: id, ours: false, sourceName: 'Sibbing' })

    expect(await form(id)).toContain(link)
    expect(await partForm(id, 'doelpunten')).toContain(link)
    expect(await partForm(id, 'details')).not.toContain(link)
  })
})

describe('the written report on the page of a match (issue 2873)', () => {
  const card = (html: string) => /<h2[^>]*>Geschreven verslag<\/h2>.*/s.exec(html)?.[0] ?? ''

  async function withReport(hiddenAt: Date | null = null) {
    const id = await addMatch()

    await database.db.insert(matchReports).values({
      firstHalf: 'Een verzonnen eerste helft.\nMet een tweede alinea.',
      hiddenAt,
      matchId: id,
      secondHalf: 'Een verzonnen tweede helft.',
      summary: 'Een verzonnen samenvatting.',
    })

    return id
  }

  it('shows the whole text in its parts, that it is on the site, and a button that hides it', async () => {
    const html = card(await form(await withReport()))

    expect(headings(html)).toEqual(['h2 Geschreven verslag', 'h3 Samenvatting', 'h3 Eerste helft', 'h3 Tweede helft'])
    expect(html).toContain('>Een verzonnen eerste helft.</p>')
    expect(html).toContain('>Met een tweede alinea.</p>')
    expect(html).toContain('Staat op de site.')
    expect(html).toMatch(/aria-label="Geschreven verslag verbergen voor [^"]*N\.E\.C\./)
    expect(html).not.toContain('Geschreven verslag tonen')
  })

  it('says a hidden record is off the site and offers to show it', async () => {
    const html = card(await form(await withReport(new Date())))

    expect(html).toContain('Verborgen: het staat niet op de site.')
    expect(html).toContain('>Geschreven verslag tonen</button>')
    expect(html).not.toContain('Geschreven verslag verbergen')
  })

  it.each([
    ['verslag-verborgen', 'Het geschreven verslag staat niet meer op de site.'],
    ['verslag-getoond', 'Het geschreven verslag staat weer op de site.'],
  ])('says after %s what happened, in a status that takes the focus', async (gedaan, text) => {
    const html = card(await form(await withReport(), { gedaan }))
    const notice = /<p[^>]*id="geschreven-verslag-melding"[^>]*>.*?<\/p>/s.exec(html)?.[0]

    expect(notice).toContain('role="status"')
    expect(notice).toContain('tabindex="-1"')
    expect(notice).toContain(text)
    expect(html).toContain('data-focus="geschreven-verslag-melding"')
  })

  it('moves the focus to the notice that the written report is gone', async () => {
    const html = await form(await addMatch(), { gedaan: 'geen-geschreven-verslag' })

    expect(html).toMatch(/<p[^>]*id="geschreven-verslag-melding"[^>]*tabindex="-1"/i)
    expect(html).toContain('data-focus="geschreven-verslag-melding"')
  })

  it('has nothing on a match without a written report, and nothing on a part of the form', async () => {
    const without = await addMatch({ opponent: 'Ajax', round: 'Speelronde 12' })

    expect(await form(without)).not.toContain('Geschreven verslag')
    expect(await partForm(await withReport(), 'details')).not.toContain('Geschreven verslag')
  })
})

describe('a match of the centenary book', () => {
  const notice = 'Uit het jubileumboek.'
  const firstField = (html: string) => html.search(/<(input|select|textarea)[\s>]/)
  const played = { goalsAgainst: 1, goalsFor: 2, status: 'played' } as const

  it.each([
    ['the whole page', (id: number) => form(id)],
    ['the part Uitslag', (id: number) => partForm(id, 'uitslag')],
    ['the part Details', (id: number) => partForm(id, 'details')],
    ['the part Doelpunten', (id: number) => partForm(id, 'doelpunten')],
  ])('has the notice before the form on %s', async (_name, render) => {
    const html = await render(await addMatch({ ...played, dataSource: 'jubileumboek' }))

    expect(html).toContain(notice)
    expect(html.indexOf(notice)).toBeLessThan(firstField(html))
  })

  it('has no notice on the page of another match', async () => {
    expect(await form(await addMatch({ ...played, dataSource: 'oude-fansite' }))).not.toContain(notice)
  })
})
