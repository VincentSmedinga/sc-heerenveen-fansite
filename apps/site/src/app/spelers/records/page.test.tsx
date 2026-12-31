import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllTimeMatch } from '#src/all-time-players'

import { wikipediaSource } from '#src/match-sources'
import {
  getAllTimeMatches,
  getEditedMatches,
  getMatchSeasons,
  getMatchSource,
  getPersonBirthDates,
  getPersonSeasons,
  getPersonSeasonSources,
  getPersonTraits,
  getSquadCompleteness,
  getSquadPeople,
} from '#src/matches'
import { getSourcePages, getSquadSourcePages } from '#src/opponents'
import { type ClubRecordMatch, getEveryPlayerFacts, type PlayerSeasonFacts } from '#src/player-seasons'
import { getRecordAddresses } from '#src/record-data'
import { sourcePages } from '#src/test-opponents'
import { withoutIcons } from '#src/without-icons'

import PlayerRecordsRoute from './page'
import { playerRecordsShortcuts } from './records-page'

// Only the queries are replaced: the page is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllTimeMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
  getMatchSource: vi.fn(),
  getPersonBirthDates: vi.fn(),
  getPersonSeasons: vi.fn(),
  getPersonSeasonSources: vi.fn(),
  getPersonTraits: vi.fn(),
  getSquadCompleteness: vi.fn(),
  getSquadPeople: vi.fn(),
}))
vi.mock('#src/player-seasons', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getEveryPlayerFacts: vi.fn(),
}))
vi.mock('#src/record-data', () => ({ getRecordAddresses: vi.fn() }))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn(), getSquadSourcePages: vi.fn() }))

type Goal = AllTimeMatch['goals'][number]

const goal = (player: string, options: Partial<Goal> = {}): Goal => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: player,
  personFamilyNamePrefix: null,
  personGivenName: 'Pier',
  personId: [...player].reduce((sum, letter) => sum + letter.charCodeAt(0), 0),
  personSlug: null,
  player,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
  ...options,
})

const match = (season: string, goals: Goal[], options: Partial<AllTimeMatch> = {}): AllTimeMatch => ({
  competition: 'Eredivisie',
  dataSource: 'wikipedia',
  extraTime: false,
  goals,
  goalsAgainst: goals.filter((item) => !item.ours).length,
  goalsFor: goals.filter((item) => item.ours).length,
  home: true,
  matchDate: `${season.slice(0, 4)}-09-12`,
  neutral: false,
  opponent: 'FC Proef',
  penaltiesAgainst: null,
  penaltiesFor: null,
  round: 'Speelronde 1',
  season,
  stadium: null,
  status: 'played',
  ...options,
})

const render = async (searchParams: Record<string, string | string[] | undefined> = {}) =>
  withoutIcons(renderToStaticMarkup(await PlayerRecordsRoute({ searchParams: Promise.resolve(searchParams) })))

const textOf = (html: string) => html.replaceAll(/<[^>]*>/g, ' ').replaceAll(/\s+/g, ' ')

const idsOf = (html: string) => [...html.matchAll(/aria-labelledby="([^"]+)"/g)].map(([, id]) => id)

const matches: AllTimeMatch[] = [
  match('2003/04', [goal('Drie', { minute: 1 }), goal('Drie', { minute: 25 }), goal('Drie', { minute: 32 })]),
  // A match with a score and no scorers: we don't know them.
  match('2000/01', [], { goalsFor: 2 }),
  match('2001/02', [goal('Beker', { minute: null })], { competition: 'KNVB Beker' }),
]

const drie = goal('Drie').personId!

/** The matches as the club played them; the first two have line-ups, in which Drie played. */
const clubMatches: ClubRecordMatch[] = matches.map((item, index) => ({
  clubId: 7,
  clubName: 'FC Proef',
  competition: item.competition,
  counted: index < 2,
  extraTime: false,
  id: index + 1,
  matchDate: item.matchDate,
  round: item.round,
  season: item.season,
  status: 'played',
}))

const appearance = (id: number) => ({
  cameOn: false,
  goalsAgainst: 0,
  match: { competition: 'Eredivisie', id, matchDate: '2003-09-12' } as never,
  red: false,
  season: '2003/04',
  starter: true,
  substituted: false,
  yellow: false,
})

const facts: PlayerSeasonFacts = {
  appearances: [appearance(1), appearance(2)],
  assists: [],
  clubMatches,
  goals: [],
  matchCounts: [{ played: 2, recorded: 2, season: '2003/04' }],
  minutes: [],
  players: [{ season: '2003/04', shirtNumber: null }],
  tables: [],
}

beforeEach(() => {
  vi.mocked(getEveryPlayerFacts).mockResolvedValue({
    fromStatsApi: false,
    matches: clubMatches,
    persons: new Map([[drie, facts]]),
  })
  vi.mocked(getPersonSeasons).mockResolvedValue(new Map([[drie, ['2003/04']]]))
  vi.mocked(getPersonSeasonSources).mockResolvedValue([])
  vi.mocked(getPersonTraits).mockResolvedValue(new Map([[drie, { country: null, line: 'aanvaller' }]]))
  vi.mocked(getSquadCompleteness).mockResolvedValue(new Map())
  vi.mocked(getSquadPeople).mockResolvedValue(
    new Map([[drie, { familyName: 'Drie', familyNamePrefix: null, givenName: 'Pier', personId: drie, slug: 'drie' }]]),
  )
  vi.mocked(getSquadSourcePages).mockResolvedValue([])
  vi.mocked(getAllTimeMatches).mockResolvedValue(matches)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(['2003/04', '2001/02', '2000/01'])
  vi.mocked(getMatchSource).mockResolvedValue(wikipediaSource)
  vi.mocked(getPersonBirthDates).mockResolvedValue(new Map([[goal('Drie').personId!, '1980-01-01']]))
  vi.mocked(getRecordAddresses).mockResolvedValue(new Map())
  vi.mocked(getSourcePages).mockResolvedValue(sourcePages)
})

describe('/spelers/records', () => {
  it('has the seven cards in the order of a phone', async () => {
    const html = await render()

    expect(idsOf(html)).toEqual([
      'uitschieters',
      'leeftijd',
      'snelheid',
      'reeksen',
      'trouw',
      'posities',
      'tegenstanders',
    ])
    expect(textOf(html)).toContain('Meeste doelpunten in één wedstrijd')
    expect(textOf(html)).toContain('Meeste doelpunten in één seizoen')
    expect(textOf(html)).toContain('Meeste doelpunten in één kalenderjaar')
    expect(textOf(html)).toContain('Jongste doelpuntenmaker')
    expect(textOf(html)).toContain('Snelste hattrick 31 minuten')
    expect(textOf(html)).toContain('Laatste doelpunt')
  })

  it('links each holder with a page, and names the day in the link to a match', async () => {
    const slugged = matches.map((item) => ({
      ...item,
      goals: item.goals.map((one) => ({ ...one, personSlug: 'drie' })),
    }))
    vi.mocked(getAllTimeMatches).mockResolvedValue(slugged)
    vi.mocked(getRecordAddresses).mockResolvedValue(new Map([['Eredivisie|Speelronde 1', '/wedstrijden/x']]))
    const html = await render()

    // Uitschieters (three), Leeftijd and Snelheid hold records of matches and seasons.
    for (const id of ['uitschieters', 'leeftijd', 'snelheid']) {
      const card = html.slice(html.indexOf(`aria-labelledby="${id}"`)).split('</section>')[0]!

      expect(card).toContain('href="/spelers/drie"')
      expect(card.match(/<li[^>]*>(?:(?!<\/li>).)*hf-player-name/gs)?.length).toBe(
        card.match(/href="\/spelers\/drie"/g)?.length,
      )
    }

    // The day is in the link once, and hidden from a screen reader after it.
    expect(html).toMatch(/<span class="hf-visually-hidden">, 12 sep 2003<\/span><\/a>/)
    expect(html).toMatch(/<time aria-hidden="true" dateTime="2003-09-12"/i)
  })

  it('has the cards of the narrow column soft, and the wide ones white', async () => {
    const html = await render()

    expect(html.match(/hf-card-soft/g)).toHaveLength(4)
    expect(html).toMatch(
      /<section[^>]*hf-card-soft[^>]*aria-labelledby="leeftijd"|<section[^>]*aria-labelledby="leeftijd"[^>]*hf-card-soft/,
    )
  })

  it('shows the records of a career, with what each card holds', async () => {
    const text = textOf(await render())

    expect(text).toContain('Meeste wedstrijden 2 wedstrijden Pier Drie 2003–2004')
    expect(text).toContain('Meeste seizoenen in de selectie 1 seizoen Pier Drie')
    expect(text).toContain('Meeste doelpunten door een aanvaller 3 doelpunten')
    expect(text).not.toContain('door een verdediger')
    expect(text).toContain('Meeste doelpunten tegen één club 3 doelpunten')
    expect(text).toContain('Alle spelers, alle cijfers')
    expect(text).toContain('Alle doelpuntenmakers')
    expect(text).toContain('Wedstrijden op rij gespeeld 2 wedstrijden Pier Drie')
    expect(text).toContain('Een reeks gespeelde wedstrijden kan dus langer zijn.')
  })

  it('says which line-ups are missing, and nothing when none is', async () => {
    const missing = 'Van 1 van de 3 wedstrijden kennen we de opstelling niet. Wie toen speelde, kan hoger staan.'

    expect(textOf(await render())).toContain(missing)

    vi.mocked(getEveryPlayerFacts).mockResolvedValue({
      fromStatsApi: false,
      matches: clubMatches.map((item) => ({ ...item, counted: true })),
      persons: new Map([[drie, facts]]),
    })

    expect(textOf(await render())).not.toContain('kennen we de opstelling niet')
  })

  it('says which squads are probably not complete, and nothing when all are', async () => {
    const sentence = 'Van het seizoen is de selectie waarschijnlijk niet compleet.'

    vi.mocked(getPersonSeasonSources).mockResolvedValue([{ personId: drie, season: '2003/04', source: 'selectie' }])

    expect(textOf(await render())).toContain(sentence)

    vi.mocked(getSquadCompleteness).mockResolvedValue(
      new Map([['2003/04', { bestSource: 'selectie', level: 'compleet', markedComplete: false }]]) as never,
    )

    expect(textOf(await render())).not.toContain('de selectie waarschijnlijk niet compleet')
  })

  it('names TheStatsAPI in the sources when a record of theirs counts', async () => {
    vi.mocked(getSourcePages).mockResolvedValue([{ ...sourcePages[0]!, season: '2003/04' }])

    expect(await render()).not.toContain('TheStatsAPI')

    vi.mocked(getEveryPlayerFacts).mockResolvedValue({
      fromStatsApi: true,
      matches: clubMatches,
      persons: new Map([[drie, facts]]),
    })

    expect(await render()).toContain('TheStatsAPI')
  })

  it('has no section around a single card, which would double its name', async () => {
    const html = await render()

    expect(html).toContain('aria-label="Snelheid en Reeksen"')
    expect(html).not.toContain('aria-label="Uitschieters"')
    expect(html).not.toContain('aria-label="Leeftijd"')
  })

  it('has the seasons in a squad for all matches only', async () => {
    expect(textOf(await render({ competitie: 'eredivisie' }))).not.toContain('Meeste seizoenen in de selectie')
  })

  it('computes the sentences about missing data, for the choice of the page', async () => {
    const all = textOf(await render())

    expect(all).toContain('Van 1 van de 3 wedstrijden kennen we de doelpuntenmakers niet.')
    expect(all).toContain('Van 1 van de 4 doelpunten kennen we de minuut niet.')

    const cup = textOf(await render({ competitie: 'beker' }))

    expect(cup).not.toContain('kennen we de doelpuntenmakers niet')
  })

  it('leaves out a card without data', async () => {
    const cup = await render({ competitie: 'beker' })

    expect(idsOf(cup)).toEqual(['uitschieters', 'tegenstanders'])
    expect(textOf(cup)).not.toContain('Snelste doelpunt')
    // Without Leeftijd the other side cards stay after the wide column, and there is no
    // section for it.
    expect(cup).not.toContain('aria-label="Leeftijd"')
  })

  it('lists only the cards that are there in "Op deze pagina:"', async () => {
    const bar = renderToStaticMarkup(await playerRecordsShortcuts(Promise.resolve({ competitie: 'beker' })))

    expect(bar).not.toContain('#leeftijd')
  })

  it('links to the records of the matches, with the choice', async () => {
    expect(await render({ competitie: 'beker' })).toContain('href="/wedstrijden/records?competitie=beker"')
  })

  it('is not found for an unknown choice', async () => {
    await expect(render({ competitie: 'onzin' })).rejects.toMatchObject({ digest: expect.stringContaining('404') })
  })
})
