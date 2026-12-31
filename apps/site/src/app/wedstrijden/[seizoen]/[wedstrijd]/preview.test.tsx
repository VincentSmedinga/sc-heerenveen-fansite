import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Shortcuts from '#src/app/@shortcuts/wedstrijden/[seizoen]/[wedstrijd]/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { getMatchNeighbours } from '#src/match-neighbours'
import { getLeagueResults, getMatchData } from '#src/matches'
import { getOldAcquaintances } from '#src/old-acquaintances'
import {
  type ClubHeadline,
  type ClubPage,
  getClubNews,
  getClubPage,
  getSquadPersonIds,
  getStadiumPlace,
  getStandingsPlaces,
} from '#src/opponents'
import { getPreviewMatch, getPublicRecord, getRecordAddresses } from '#src/record-data'
import { legendsOf } from '#src/test-legend'
import { matchData } from '#src/test-matches'
import { recordedMatch } from '#src/test-records'
import { withoutIcons } from '#src/without-icons'

import MatchPage, { generateMetadata } from './page'

vi.mock('#src/match-report-read', () => ({ readMatchReport: vi.fn() }))
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getEditedMatches: vi.fn(async () => false),
  getLeagueResults: vi.fn(),
  getMatchData: vi.fn(),
  // The matches behind the credit.
  getMatchSources: vi.fn(async () => []),
}))
vi.mock('#src/match-neighbours', () => ({ getMatchNeighbours: vi.fn() }))
vi.mock('#src/old-acquaintances', () => ({ getOldAcquaintances: vi.fn() }))
vi.mock('#src/opponents', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getClubNews: vi.fn(),
  getClubPage: vi.fn(),
  getSourcePages: vi.fn(async () => [
    {
      kind: 'standings',
      language: 'nl',
      readAt: new Date('2026-10-25T12:00:00Z'),
      season: '2026/27',
      title: 'Eredivisie 2026/27',
    },
    {
      kind: 'standings',
      language: 'nl',
      readAt: new Date('2026-10-25T12:00:00Z'),
      season: '2023/24',
      title: 'Eredivisie 2023/24',
    },
    {
      kind: 'standings',
      language: 'nl',
      readAt: new Date('2026-10-25T12:00:00Z'),
      season: '2012/13',
      title: 'Eredivisie 2012/13',
    },
  ]),
  getSquadPersonIds: vi.fn(),
  getSquadSourcePages: vi.fn(async () => []),
  getStadiumPlace: vi.fn(),
  getStandingsPlaces: vi.fn(),
}))
vi.mock('#src/record-data', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getPreviewMatch: vi.fn(),
  getPublicRecord: vi.fn(),
  getRecordAddresses: vi.fn(),
  getUnrecordedMatch: vi.fn(() => Promise.resolve(undefined)),
}))

// The afternoon of Friday 20 November 2026 in the Netherlands.
const now = new Date('2026-11-20T13:40:00Z')

const params = (seizoen = '2026-27', wedstrijd = '2026-11-21-testdorp-fc') => Promise.resolve({ seizoen, wedstrijd })

const render = async (seizoen?: string, wedstrijd?: string) =>
  withoutIcons(renderToStaticMarkup(await MatchPage({ params: params(seizoen, wedstrijd) })))

const plain = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

/** An away match of the next day at 20:00 Dutch time, without a record. */
const scheduled = (values: Partial<ReturnType<typeof recordedMatch>['match']> = {}) => ({
  clubSlug: 'testdorp-fc',
  match: {
    ...recordedMatch().match,
    attendance: null,
    goalsAgainst: null,
    goalsFor: null,
    home: false,
    kickoffAt: new Date('2026-11-21T19:00:00Z'),
    matchDate: '2026-11-21',
    referee: null,
    refereeCountry: null,
    refereeFamilyName: null,
    refereeGivenName: null,
    round: 'Speelronde 13',
    stadiumId: 7,
    status: 'scheduled' as const,
    ...values,
  },
})

const headline = (title: string, day: string): ClubHeadline => ({
  paywalled: false,
  publishedAt: new Date(`${day}T08:00:00Z`),
  sourceName: 'Algemeen Dagblad, ook bij De Gelderlander',
  title,
  url: `https://ad.test/${title.length}`,
})

/** A played match against Testdorp FC, away unless `more` says otherwise, with its goals. */
const playedAway = (
  ours: number,
  theirs: number,
  matchDate: string,
  goals: unknown[] = [],
  more: Record<string, unknown> = {},
) => ({
  ...recordedMatch().match,
  afterNinetyAgainst: null,
  afterNinetyFor: null,
  competition: 'Eredivisie',
  extraTime: false,
  goals,
  goalsAgainst: theirs,
  goalsFor: ours,
  home: false,
  matchDate,
  opponent: 'Testdorp FC',
  penaltiesAgainst: null,
  penaltiesFor: null,
  round: 'Speelronde 3',
  season: matchDate.startsWith('2026') ? '2025/26' : matchDate.startsWith('2025') ? '2024/25' : '2023/24',
  status: 'played' as const,
  ...more,
})

/** The page of Testdorp FC with those matches. */
const clubPage = (matches: unknown[]) =>
  ({ club: { name: 'Testdorp FC', otherNames: [] }, matches, names: [] }) as unknown as ClubPage

const leagueResult = { awayClub: '', awayGoals: 0, homeClub: '', homeGoals: 0, playedOn: '2026-10-04', round: 1 }

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockResolvedValue(matchData)
  vi.mocked(getLeagueResults).mockReset()
  vi.mocked(getLeagueResults).mockResolvedValue([
    { ...leagueResult, awayClub: 'Testdorp FC', awayGoals: 0, homeClub: 'Voorbeeld United', homeGoals: 2 },
    { ...leagueResult, awayClub: 'Voorbeeld United', awayGoals: 1, homeClub: 'Testdorp FC', homeGoals: 1, round: 2 },
  ])
  vi.mocked(getRecordAddresses).mockReset()
  vi.mocked(getRecordAddresses).mockResolvedValue(new Map())
  vi.mocked(getPublicRecord).mockReset()
  vi.mocked(getPublicRecord).mockResolvedValue(undefined)
  vi.mocked(getPreviewMatch).mockReset()
  vi.mocked(getPreviewMatch).mockImplementation((season, slug) =>
    Promise.resolve(season === '2026/27' && slug === '2026-11-21-testdorp-fc' ? scheduled() : undefined),
  )
  vi.mocked(getClubPage).mockReset()
  vi.mocked(getClubPage).mockResolvedValue(clubPage([]))
  vi.mocked(getStandingsPlaces).mockReset()
  vi.mocked(getStandingsPlaces).mockResolvedValue([])
  vi.mocked(getSquadPersonIds).mockReset()
  vi.mocked(getSquadPersonIds).mockResolvedValue([])
  vi.mocked(getOldAcquaintances).mockReset()
  vi.mocked(getStadiumPlace).mockReset()
  vi.mocked(getStadiumPlace).mockResolvedValue('Testdorp')
  vi.mocked(getClubNews).mockReset()
  vi.mocked(getClubNews).mockResolvedValue([
    headline('Nieuwste kop over Testdorp', '2026-11-19'),
    headline('Oudere kop', '2026-11-10'),
    headline('Derde kop', '2026-11-05'),
    headline('Vierde kop', '2026-10-30'),
  ])
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the Voorbeschouwing of a match that has not begun', () => {
  it('has one h1 with the clubs and an h2 for each card, in the order of a phone', async () => {
    const html = await render()

    expect(html.match(/<h[1-6][^>]*>.*?<\/h[1-6]>/g)?.map((heading) => plain(heading))).toEqual([
      'Testdorp FC – sc Heerenveen',
      'Details',
      'Onderling',
      'Stand',
      'Vorm',
      'Nieuws over Testdorp FC',
    ])
    expect(html.match(/<h1/g)).toHaveLength(1)
    // The header of a match is white, before, during and after it.
    expect(html).toContain('<section class="hf-card" aria-labelledby="titel">')
  })

  it('shows the pill, the dashes, the day with the kick-off, the stadium and the way back', async () => {
    const text = plain(await render())

    expect(text).toContain('Wedstrijden')
    expect(text).toContain('Voorbeschouwing')
    expect(text).toContain('Nog niet gespeeld: Testdorp FC tegen sc Heerenveen')
    expect(text).toContain('za 21 nov · Eredivisie, speelronde 13 · 20:00')
    expect(text).toContain('Stadion Stadion Proeflaan')
    expect(text).not.toMatch(/Eindstand|Tussenstand/u)
  })

  it('shows the referee after the stadium when the match has one, and nothing when it has not', async () => {
    vi.mocked(getPreviewMatch).mockResolvedValue(scheduled({ referee: 'Pieter Maquette' }))

    expect(plain(await render())).toContain('Stadion Stadion Proeflaan Scheidsrechter Pieter Maquette')

    vi.mocked(getPreviewMatch).mockResolvedValue(scheduled({ referee: null }))

    expect(plain(await render())).not.toContain('Scheidsrechter')
  })

  it('says the weekend, as the lists do, for a match without a kick-off, and leaves out an unknown stadium', async () => {
    vi.mocked(getPreviewMatch).mockResolvedValue(
      scheduled({ dateText: '21-22 november 2026', kickoffAt: null, stadium: null }),
    )

    const text = plain(await render())

    expect(text).toContain('weekend 21–22 november · Eredivisie')
    expect(text).not.toContain('Stadion')
  })

  it('writes the weekday and the day when only the day of the match is known', async () => {
    vi.mocked(getPreviewMatch).mockResolvedValue(scheduled({ dateText: null, kickoffAt: null }))

    const html = await render()

    expect(plain(html)).toContain('za 21 nov · Eredivisie')
    expect(html).toContain('<time dateTime="2026-11-21">za 21 nov</time>')
    expect(plain(html)).not.toContain('2026-11-21 ·')
  })

  it('shows at most three headlines with the source and a link to more news about the club', async () => {
    const html = await render()
    const text = plain(html)

    expect(text).toContain('Nieuwste kop over Testdorp')
    expect(text).toContain('Derde kop')
    expect(text).not.toContain('Vierde kop')
    expect(text).toContain('Algemeen Dagblad, ook bij De Gelderlander')
    expect(html).toContain('href="/nieuws/zoeken?q=Testdorp%20FC"')
    expect(text).toContain('Meer nieuws over Testdorp FC')
    // The headline is the link, to the source.
    expect(html).toContain('href="https://ad.test/')
  })

  it('shows the card Stand with both clubs marked and the sentence about the gap', async () => {
    const html = await render()
    const text = plain(html)

    expect(text).toContain('Na speelronde 2')
    expect(text).toContain('Stand, na speelronde 2')
    // The legend of the icons stands under the table (issue 2590).
    expect(html).toMatch(/<\/table>(?:(?!<\/section>).)*class="hf-table-legend"/s)
    expect(legendsOf(html).join()).toContain('doelsaldo')
    expect(html.match(/class="hf-data-table-highlight"/g)).toHaveLength(2)
    expect(text).toContain('sc Heerenveen , onze club')
    expect(text).toContain('Testdorp FC , de tegenstander')
    expect(text).toContain('We staan één plek en vijf punten boven Testdorp FC.')
    expect(html).toContain('href="/wedstrijden#stand"')
  })

  it('shows the card Vorm as a table with a row for each club, ours first', async () => {
    const html = await render()
    const card = html.slice(html.indexOf('id="vorm"'))
    const text = plain(card)

    expect(text).toContain('De laatste vijf in de competitie, de oudste eerst')
    expect(card).toContain('<th scope="row"><span class="hf-form-table-name">sc Heerenveen')
    expect(card).toContain('<th scope="row"><span class="hf-form-table-name">Testdorp FC')
    expect(card.indexOf('<th scope="row"><span class="hf-form-table-name">sc Heerenveen')).toBeLessThan(
      card.indexOf('<th scope="row"><span class="hf-form-table-name">Testdorp FC'),
    )
    // The marks in words, and no points or goals beside them.
    expect(text).toContain('winst, winst, gelijk')
    expect(text).toContain('verlies, gelijk, verlies')
    expect(card.slice(0, card.indexOf('</section>'))).not.toMatch(/hf-numeric|punten|doelpunt/u)
    // Without JavaScript the matches are there, with the opponent and the result.
    expect(text).toMatch(/Voorbeeld United uit 2–2 , 2 tegen 2, gelijkgespeeld 11 okt 2026/u)
    // Only our own matches have a page, and the server sends no arrow.
    expect(card).not.toContain('<button')
  })

  it('links only our own matches in the card Vorm, also in the row of the opponent', async () => {
    const ourMatch = { ...matchData.matches[0]!, competition: 'Eredivisie' as const, goalsAgainst: 1, goalsFor: 2 }
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: [{ ...ourMatch, home: true, matchDate: '2026-09-05', opponent: 'Testdorp FC', round: 'Ronde 3' }],
    })
    vi.mocked(getRecordAddresses).mockResolvedValue(new Map([['Eredivisie|Ronde 3', '/wedstrijden/onze-wedstrijd']]))

    const html = await render()
    const card = html.slice(html.indexOf('id="vorm"'), html.indexOf('</section>', html.indexOf('id="vorm"')))

    expect(card.match(/href="\/wedstrijden\/onze-wedstrijd"/gu)).toHaveLength(2)
    expect(card.match(/<a /gu)).toHaveLength(2)
  })

  it('keeps the card Vorm without links when the match pages cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getRecordAddresses).mockRejectedValue(new Error('no database'))

    const html = await render()
    const card = html.slice(html.indexOf('id="vorm"'), html.indexOf('</section>', html.indexOf('id="vorm"')))

    expect(card).toContain('<th scope="row"><span class="hf-form-table-name">sc Heerenveen')
    expect(card).not.toContain('<a ')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('card Vorm: no database'))
    error.mockRestore()
  })

  it('leaves out the card Stand for a cup match, and the lines of a club without a league result', async () => {
    vi.mocked(getPreviewMatch).mockResolvedValue(scheduled({ competition: 'KNVB Beker', opponent: 'SV Proefdorp' }))
    vi.mocked(getLeagueResults).mockResolvedValue([])

    const text = plain(await render())

    expect(text).not.toContain('Stand')
    expect(text).not.toContain('Na speelronde')
  })

  it('leaves out the card Vorm when neither club has a league result, but keeps the card Stand', async () => {
    vi.mocked(getLeagueResults).mockResolvedValue([])
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: [] })

    const text = plain(await render())

    expect(text).toContain('Stand')
    expect(text).not.toContain('Vorm')
  })

  it('leaves out the card Stand without a table for the season', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, standings: [] })

    expect(plain(await render())).not.toContain('Na speelronde')
  })

  it('shows the card Onderling with every meeting, after Details and before Stand', async () => {
    vi.mocked(getClubPage).mockResolvedValue(
      clubPage([
        playedAway(2, 1, '2026-02-01'),
        playedAway(0, 2, '2025-02-01'),
        playedAway(3, 3, '2024-02-01', [], { home: true }),
      ]),
    )

    const html = await render()
    const card = plain(html.slice(html.indexOf('id="onderling"'), html.indexOf('id="stand"')))

    expect(card).toContain('1 gewonnen · 1 gelijk · 1 verloren')
    expect(card).toContain('Tot nu toe 1 zege op Testdorp FC in 3 duels.')
    expect(card).toContain('Alle wedstrijden sinds 1990/91. Uit: 1 zege in 2 duels.')
    expect(card).toContain('Alles over Testdorp FC')
    expect(html.indexOf('id="details"')).toBeLessThan(html.indexOf('id="onderling"'))
    expect(html.indexOf('id="onderling"')).toBeLessThan(html.indexOf('id="stand"'))
    expect(html).toContain('href="/tegenstanders/testdorp-fc"')
    expect(html).not.toContain('/wedstrijden/zoeken')
    expect(plain(html)).not.toContain('zege daar')
    // The fold names the pages of the seasons the card counts, and no other.
    expect(html).toContain('Eredivisie_2023/24')
    expect(html).not.toContain('Eredivisie_2012/13')
    expect(expectShortcuts(await Shortcuts({ params: params() }), html)).toBe(5)
  })

  it('says that matches of 1991/92 are missing for a club of the Eerste divisie of then', async () => {
    vi.mocked(getStandingsPlaces).mockResolvedValue([
      { club: 'Testdorp FC', competition: 'Eerste divisie', season: '1991/92' },
    ] as unknown as Awaited<ReturnType<typeof getStandingsPlaces>>)
    vi.mocked(getClubPage).mockResolvedValue(clubPage([playedAway(0, 2, '2025-02-01')]))

    const text = plain(await render())

    expect(text).toContain('Van 1991/92 missen we wedstrijden.')
    expect(text).not.toContain('nog geen zege')
  })

  it('says that we never played the club, with no link', async () => {
    const html = await render()

    expect(plain(html)).toContain('Sinds 1990 speelden we niet eerder tegen Testdorp FC.')
    expect(html).not.toContain('href="/tegenstanders/testdorp-fc"')
  })

  it('leaves out the card Onderling when the club or the tables cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(getStandingsPlaces).mockRejectedValue(new Error('boem'))

    expect(await render()).not.toContain('id="onderling"')

    vi.mocked(getStandingsPlaces).mockResolvedValue([])
    vi.mocked(getClubPage).mockRejectedValue(new Error('boem'))

    const html = await render()

    expect(html).not.toContain('id="onderling"')
    expect(html).toContain('id="stand"')
  })

  it('shows the card Onze schutters with the squad apart, between Vorm and Onderling', async () => {
    const goal = (player: string, personId: null | number, more: Record<string, unknown> = {}) => ({
      minute: 10,
      ours: true,
      ownGoal: false,
      penalty: false,
      personFamilyName: personId === null ? null : player.split(' ')[1],
      personFamilyNamePrefix: null,
      personGivenName: personId === null ? null : player.split(' ')[0],
      personId,
      personSlug: personId === null ? null : player.toLowerCase().replace(' ', '-'),
      player,
      playerId: null,
      playerPage: null,
      stoppageMinutes: null,
      ...more,
    })

    vi.mocked(getSquadPersonIds).mockResolvedValue([5])
    vi.mocked(getClubPage).mockResolvedValue(
      clubPage([
        playedAway(3, 1, '2026-02-01', [
          goal('Ada Aalders', 5),
          goal('Ada Aalders', 5),
          goal('Piet Proefman', null),
          goal('Eigen Doelpunt', 6, { ownGoal: true }),
        ]),
        playedAway(1, 0, '2025-02-01', [goal('Bo Bakker', 7)]),
      ]),
    )

    const html = await render()
    const text = plain(html)

    expect(text).toContain('Onze schutters in Testdorp')
    expect(text).toContain('Uit de selectie van nu')
    expect(text).toContain('Het vaakst')
    const card = text.slice(text.indexOf('Onze schutters in'), text.indexOf('Nieuws over'))

    expect(card).toContain('Ada Aalders 2026 2')
    expect(card).toContain('Piet Proefman 2026 1')
    expect(card).not.toContain('Eigen Doelpunt')
    expect(html).toContain('href="/spelers/ada-aalders"')
    expect(html).not.toContain('href="/spelers/piet-proefman"')
    expect(text.indexOf('Vorm')).toBeLessThan(text.indexOf('Onze schutters in'))
    expect(text.indexOf('Onze schutters in')).toBeLessThan(text.indexOf('Nieuws over'))
    // With Onze schutters and Onderling the page has six cards, so the bar links to each.
    expect(expectShortcuts(await Shortcuts({ params: params() }), html)).toBe(6)
    // Bo Bakker is not in the squad, so the box holds Ada alone.
    expect(text.slice(text.indexOf('Uit de selectie van nu'), text.indexOf('Het vaakst'))).not.toContain('Bo Bakker')
  })

  it('leaves out the box of the squad when no scorer is in it, and the card when no goal of ours was scored', async () => {
    vi.mocked(getClubPage).mockResolvedValue(
      clubPage([
        playedAway(0, 2, '2025-02-01', [{ minute: 5, ours: false, ownGoal: false, penalty: false, player: 'Tegen' }]),
      ]),
    )

    expect(plain(await render())).not.toContain('Onze schutters')

    vi.mocked(getClubPage).mockResolvedValue(
      clubPage([
        playedAway(1, 0, '2025-02-01', [
          { minute: 5, ours: true, ownGoal: false, penalty: false, personId: null, player: 'Piet Proefman' },
        ]),
      ]),
    )

    const text = plain(await render())

    expect(text).toContain('Onze schutters in Testdorp')
    expect(text).not.toContain('Uit de selectie van nu')
    expect(text).toContain('Het vaakst')
  })

  it('leaves out the card Nieuws without a headline, with no sentence about it', async () => {
    vi.mocked(getClubNews).mockResolvedValue([])

    const text = plain(await render())

    expect(text).not.toContain('Nieuws over')
    expect(text).not.toContain('Meer nieuws')
  })

  it('has the credit at the end', async () => {
    const text = plain(await render())

    expect(text.indexOf('Wikipedia')).toBeGreaterThan(text.indexOf('Meer nieuws over Testdorp FC'))
  })

  it('names the clubs and the day in the title and no result in the description, and is not indexed', async () => {
    const metadata = await generateMetadata({ params: params() })

    expect(metadata.title).toBe('Voorbeschouwing Testdorp FC – sc Heerenveen, 21 november 2026')
    expect(metadata.description).toBe(
      'De voorbeschouwing van Testdorp FC – sc Heerenveen op 21 november 2026, Eredivisie.',
    )
    expect(metadata.description).not.toMatch(/\d–\d|uitslag/u)
    expect(metadata.robots).toEqual({ index: false })
  })

  it('is "niet gevonden" for a match that has no Voorbeschouwing', async () => {
    await expect(render('2026-27', '2026-11-22-testdorp-fc')).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
    await expect(render('onzin', '2026-11-21-testdorp-fc')).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
    expect(await generateMetadata({ params: params('2026-27', '2026-11-22-testdorp-fc') })).toEqual({})
  })

  it('goes to the record when the match has one, whatever its phase', async () => {
    vi.mocked(getPublicRecord).mockResolvedValue(recordedMatch())
    vi.mocked(getMatchNeighbours).mockResolvedValue({ next: undefined, previous: undefined })

    expect(plain(await render())).toContain('Eindstand')
    expect(getPreviewMatch).not.toHaveBeenCalled()
  })

  it('shows the page for a server error, and says so in the log, when the database fails', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getClubNews).mockRejectedValue(new Error('boem'))

    expect(plain(await render())).toContain('Er ging iets mis')
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Could not read the match preview'))
    expect((await generateMetadata({ params: params() })).robots).toEqual({ index: false })
  })

  it('loads nothing from another domain except the links of the headlines', async () => {
    const html = await render()

    expect(html).not.toMatch(/<(img|script|iframe|link)[^>]*(src|href)="https?:\/\/(?!nl\.wikipedia\.org)/u)
  })
})

describe('the bar "Op deze pagina:"', () => {
  it('is not there with four cards', async () => {
    // Without the card Onderling: Details, Stand, Vorm and In het nieuws.
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(getStandingsPlaces).mockRejectedValue(new Error('boem'))

    expect(expectShortcuts(await Shortcuts({ params: params() }), await render())).toBe(4)
  })

  it('is not there for an address that is not a match', async () => {
    expect(await Shortcuts({ params: params('1234') })).toBeNull()
  })
})

describe('the card Oude bekenden (#2586)', () => {
  const card = {
    article: { readAt: new Date('2026-11-18T12:00:00Z'), title: 'Testdorp FC (voetbalclub)' },
    players: [{ facts: '2012/13 · 2 doelpunten', href: '/spelers/jan-oud', key: '1', rest: 'Jan', surname: 'Oud' }],
    seasons: ['2012/13'],
  }

  it('shows nothing, and no link in the bar, without such a player', async () => {
    expect(plain(await render())).not.toContain('Oude bekenden')
  })

  it('stands after Vorm with a list, a link to the player and the line about what counts', async () => {
    vi.mocked(getOldAcquaintances).mockResolvedValue(card)

    const html = await render()
    const headings = html.match(/<h2[^>]*>.*?<\/h2>/g)?.map((heading) => plain(heading))

    expect(headings?.slice(headings.indexOf('Vorm'), headings.indexOf('Vorm') + 2)).toEqual(['Vorm', 'Oude bekenden'])
    expect(html).toMatch(/<ul[^>]*role="list"[^>]*><li[^>]*><a[^>]*href="\/spelers\/jan-oud"/u)
    expect(plain(html)).toContain(
      'Nu in de selectie van Testdorp FC. Ze zaten in onze eerste selectie of speelden voor ons.',
    )
    expect(plain(html)).toContain('2012/13 · 2 doelpunten')
    expect(html).toContain(
      '<p class="hf-meta hf-text-remark">Doelpunten in alle competities, zonder eigen doelpunten.</p>',
    )
  })

  it('credits the article of the club and the pages of the seasons it names', async () => {
    vi.mocked(getOldAcquaintances).mockResolvedValue(card)

    const html = await render()

    expect(html).toContain('https://nl.wikipedia.org/wiki/Testdorp_FC_(voetbalclub)')
    expect(plain(html)).toContain('Eredivisie 2012/13')
  })

  it('has its link in the bar Op deze pagina', async () => {
    vi.mocked(getOldAcquaintances).mockResolvedValue(card)

    // Details, Onderling, Stand, Vorm, Oude bekenden and In het nieuws: the bar links to each.
    expect(expectShortcuts(await Shortcuts({ params: params() }), await render())).toBe(6)
  })
})
