import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getMatchData, getMatchSeasons, getRecordSeasons } from '#src/matches'
import { loadSeasonRoster } from '#src/players-without-matches-data'
import { getSeasonRecordFigures, seasonHasRecords } from '#src/season-record-figures'
import { matchData } from '#src/test-matches'
import { figuresData, noRecords, onlyCardFigures } from '#src/test-record-figures'
import { withoutIcons } from '#src/without-icons'

import SeasonAllPlayersPage, { generateMetadata as seasonMetadata } from '../[seizoen]/alle-spelers/page'
import CurrentAllPlayersPage, { generateMetadata } from './page'

// Only the queries are replaced: the page, its table and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
  getRecordSeasons: vi.fn(),
}))
vi.mock('#src/players-without-matches-data', () => ({ loadSeasonRoster: vi.fn() }))
vi.mock('#src/season-record-figures', () => ({ getSeasonRecordFigures: vi.fn(), seasonHasRecords: vi.fn() }))

// The afternoon of Friday 23 October 2026 in the Netherlands, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

const played = matchData.matches.find((item) => item.status === 'played')!

type SearchParams = Record<string, string | string[] | undefined>

const goal = (player: string, minute: number): PublicMatch['goals'][number] => ({
  minute,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: null,
  personFamilyNamePrefix: null,
  personGivenName: null,
  personId: null,
  personSlug: null,
  player,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
})

const ownGoal = { ...goal('Eigen Doelpunt', 10), ownGoal: true }

/** The season 2026/27 with one played match, with these goals. */
const withGoals = (goals: PublicMatch['goals']) => ({
  ...matchData,
  matches: [{ ...played, goals, goalsFor: goals.length }],
  season: '2026/27',
})

const earlier = (season: string) => ({
  ...matchData,
  matches: [{ ...played, goals: [] as PublicMatch['goals'] }],
  season,
})

const render = async (searchParams: SearchParams = {}) =>
  withoutIcons(renderToStaticMarkup(await CurrentAllPlayersPage({ searchParams: Promise.resolve(searchParams) })))

const renderSeason = async (seizoen: string, searchParams: SearchParams = {}) =>
  withoutIcons(
    renderToStaticMarkup(
      await SeasonAllPlayersPage({
        params: Promise.resolve({ seizoen }),
        searchParams: Promise.resolve(searchParams),
      }),
    ),
  )

/** The digest of the error that `notFound()` and `redirect()` throw, which Next.js answers. */
const digestOf = async (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => (error as { digest?: string }).digest,
  )

/** The names of the players in the order of the rows. */
const namesOf = (html: string) =>
  [...html.matchAll(/<th[^>]*scope="row"[^>]*>(.*?)<\/th>/gs)].map(([, cell]) =>
    cell!.replaceAll(/<[^>]*>/g, '').trim(),
  )

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockImplementation(async (season = '2026/27') =>
    season === '2026/27' ? { ...matchData, season } : earlier(season),
  )
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2005/06'])
  vi.mocked(getRecordSeasons).mockReset()
  vi.mocked(getRecordSeasons).mockResolvedValue(['2005/06', '2026/27'])
  vi.mocked(getSeasonRecordFigures).mockReset()
  vi.mocked(getSeasonRecordFigures).mockResolvedValue(figuresData)
  vi.mocked(seasonHasRecords).mockReset()
  vi.mocked(seasonHasRecords).mockResolvedValue(true)
  vi.mocked(loadSeasonRoster).mockReset()
  vi.mocked(loadSeasonRoster).mockResolvedValue({ completeness: undefined, players: [] })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /spelers/speeltijd/alle-spelers', () => {
  it('has the link back, the heading as the only h1 and the choices', async () => {
    const html = await render()

    expect(html.match(/<h1[^>]*>.*?<\/h1>/g)).toEqual(['<h1 class="hf-heading-1">Alle spelers, alle cijfers</h1>'])
    expect(html).not.toContain('staan in de wedstrijdgegevens')
    expect(html).toMatch(/<a [^>]*href="\/spelers\/speeltijd#speeltijd-per-speler"[^>]*>.*?Speeltijd 2026\/27/s)
    expect(html).toMatch(/<form [^>]*action="\/spelers\/speeltijd\/alle-spelers\/kies"/)
    expect(html).not.toContain('Alle seizoenen')
  })

  it('has the table with the fifteen columns, row numbers and the minutes as the order it starts in', async () => {
    const html = await render()
    const headers = [...html.matchAll(/<th[^>]*scope="col"[^>]*>(.*?)<\/th>/gs)].map(([, cell]) =>
      cell!
        .replaceAll(/<[^>]*>/g, ' ')
        .replaceAll(/\s+/g, ' ')
        .trim(),
    )

    expect(headers).toEqual([
      '# nummer',
      'Speler',
      'gespeeld',
      'minuten',
      'aandeel speeltijd',
      'volle wedstrijden',
      'basis',
      'gewisseld',
      'ingevallen',
      'doelpunten als invaller',
      'doelpunten',
      'assists',
      'doelpunten en assists',
      'minuten per doelpunt',
      'geel',
      'rood',
      'de nul',
    ])
    expect(html).toMatch(/<th[^>]*aria-sort="descending"[^>]*>.*?minuten/s)
    // Vos and Mees have the same minutes: the one with the earlier surname stands first.
    // The last three scored in a match without a line-up only (#2834).
    expect(namesOf(html)).toEqual(['Luca Oyen', 'Pim Mees', 'Sander Vos', 'Jan Bank', 'Kopie', 'Nepper', 'Proefman'])
    // Kees Reserve stayed on the bench: named under the table, in either order of the rows.
    for (const page of [html, await render({ sorteer: 'assists' })]) {
      expect(page.replaceAll(/<[^>]*>/g, '')).toContain(
        'Van deze spelers kennen we nog geen wedstrijden: Kees Reserve.',
      )
    }
  })

  it('says in a sentence that Totaal and Minuten per doelpunt are missing and dashes the cells', async () => {
    const html = await render()
    const text = html.replaceAll(/<[^>]*>/g, ' ').replaceAll(/\s+/g, ' ')

    expect(text).toContain('De andere cijfers komen uit 12 van de 14 wedstrijden, die met een opstelling.')
    expect(text).toContain('Het totaal van doelpunten en assists staat er niet')
    expect(html).toContain('niet bekend')
    expect(html).toContain('geen keeper')
  })

  it.each([
    ['assists', 'doelpunten#assists', 'Doelpunten'],
    ['totaal', 'doelpunten#betrokken', 'Doelpunten'],
    ['doelpunten-als-invaller', 'doelpunten#invallers-die-scoorden', 'Doelpunten'],
    ['minuten-per-doelpunt', 'doelpunten#doelpuntenmakers', 'Doelpunten'],
    ['minuten', 'speeltijd#minuten', 'Speeltijd'],
    ['geel', 'speeltijd#kaarten', 'Speeltijd'],
    ['nul', 'speeltijd#doelmannen', 'Speeltijd'],
    ['volle-wedstrijden', 'speeltijd#negentig-minuten', 'Speeltijd'],
    ['gewisseld', 'speeltijd#starters', 'Speeltijd'],
    ['ingevallen', 'speeltijd#finishers', 'Speeltijd'],
    // A column that no card links to, and a value that is no column.
    ['gespeeld', 'speeltijd#speeltijd-per-speler', 'Speeltijd'],
    ['onzin', 'speeltijd#speeltijd-per-speler', 'Speeltijd'],
  ])('links back from ?sorteer=%s to /spelers/%s', async (sorteer, card, page) => {
    const html = await render({ competitie: 'eredivisie', sorteer })
    const [path, anchor] = card.split('#')

    expect(html).toMatch(
      new RegExp(`<a [^>]*href="/spelers/${path}\\?competitie=eredivisie#${anchor}"[^>]*>.*?${page} 2026/27`, 's'),
    )
  })

  it('links back to the page without an anchor when the season has no card Assists (#2707)', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue({
      ...figuresData,
      players: figuresData.players.map((player) => ({ ...player, assists: 0 })),
    })

    const html = await render({ sorteer: 'assists' })

    expect(html).toMatch(/<a [^>]*href="\/spelers\/doelpunten"[^>]*>.*?Doelpunten 2026\/27/s)
    expect(html).not.toContain('doelpunten#assists')
  })

  it('gives the order of the address to the season picker, also without JavaScript', async () => {
    const inputs = (html: string) =>
      [...html.matchAll(/<input [^>]*type="hidden"[^>]*>/g)].map(([tag]) => [
        /name="([^"]*)"/.exec(tag)?.[1],
        /value="([^"]*)"/.exec(tag)?.[1],
      ])

    expect(inputs(await render({ richting: 'omgekeerd', sorteer: 'assists' }))).toEqual([
      ['sorteer', 'assists'],
      ['richting', 'omgekeerd'],
    ])
    expect(inputs(await render())).toEqual([])
    expect(inputs(await render({ sorteer: '//evil.example' }))).toEqual([])
    // The table says it, tied to the picker by its id.
    expect(await render({ sorteer: 'assists' })).toContain('<input form="seizoen-kiezen" type="hidden"')
    expect(await render()).toMatch(/<form [^>]*id="seizoen-kiezen"/)
  })

  it('keeps the order for the next season on a page without a table', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue(noRecords)

    vi.mocked(getMatchData).mockResolvedValue(withGoals([]))

    const html = await render({ sorteer: 'assists' })

    expect(html).toMatch(/<input type="hidden" name="sorteer" value="assists"\/>/)
  })

  it('starts on the column of ?sorteer=, the least first for minutes per goal', async () => {
    const html = await render({ sorteer: 'assists' })

    expect(html).toMatch(/<th[^>]*aria-sort="descending"[^>]*>.*?assists/s)
    // Vos and Bank have the same assists: the earlier surname stands first.
    expect(namesOf(html).slice(0, 2)).toEqual(['Jan Bank', 'Sander Vos'])
  })

  it.each(['onzin', 'totaal'])('starts on the minutes for ?sorteer=%s', async (sorteer) => {
    expect(namesOf(await render({ sorteer }))[0]).toBe('Luca Oyen')
    expect(await render({ sorteer })).toMatch(/<th[^>]*aria-sort="descending"[^>]*>.*?minuten/s)
  })

  it('starts on minutes per goal, the least first, for ?sorteer=minuten-per-doelpunt', async () => {
    const html = await render({ sorteer: 'minuten-per-doelpunt' })

    expect(html).toMatch(/<th[^>]*aria-sort="ascending"[^>]*>.*?minuten per doelpunt/s)
    expect(namesOf(html)[0]).toBe('Luca Oyen')
  })

  it('starts on the minutes for a column that is missing in this season', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue({ ...figuresData, known: 3 })

    const html = await render({ sorteer: 'minuten-per-doelpunt' })

    expect(html).toMatch(/<th[^>]*aria-sort="descending"[^>]*>.*?minuten/s)
    expect(html).toContain('Minuten per doelpunt staat er niet: de wedstrijdgegevens dekken minder dan de helft')
  })

  it('starts on the minutes for a ?sorteer= that is given twice', async () => {
    expect(await render({ sorteer: ['assists', 'goals'] })).toMatch(/<th[^>]*aria-sort="descending"[^>]*>.*?minuten/s)
  })

  it('counts the choice of competition and reads the whole season for Totaal', async () => {
    await render({ competitie: 'eredivisie' })

    expect(getSeasonRecordFigures).toHaveBeenCalledWith('2026/27', 'league')
    expect(getSeasonRecordFigures).toHaveBeenCalledWith('2026/27', 'all')
  })

  it('is "niet gevonden" for a competition that is not known or is given twice', async () => {
    expect(await digestOf(CurrentAllPlayersPage({ searchParams: Promise.resolve({ competitie: 'onzin' }) }))).toMatch(
      /NEXT_HTTP_ERROR_FALLBACK;404/,
    )
    expect(
      await digestOf(CurrentAllPlayersPage({ searchParams: Promise.resolve({ competitie: ['eredivisie', 'beker'] }) })),
    ).toMatch(/NEXT_HTTP_ERROR_FALLBACK;404/)
  })

  it('says what Speeltijd says for a season without a record, a scorer or a card', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue(noRecords)
    vi.mocked(getMatchData).mockResolvedValue(withGoals([]))

    const html = await render()

    expect(html).toContain('Van 2026/27 hebben we geen opstellingen, minuten of assists.')
    expect(html).toContain('Doelpunten van 2026/27')
    expect(html).not.toContain('<table')
    // Speeltijd has no card then, so the link back has no anchor (#2824).
    expect(html).toContain('href="/spelers/speeltijd"')
    expect(html).not.toContain('speeltijd#')
  })

  describe('for a choice without any line-up (#2824)', () => {
    const scorers = () => {
      vi.mocked(getMatchData).mockResolvedValue(
        withGoals([goal('Jan Kaart', 3), goal('Piet Pieters', 8), goal('Piet Pieters', 9), ownGoal]),
      )
    }

    it('has the scorers and the carded players, with goals and cards alone, the most goals first', async () => {
      vi.mocked(getSeasonRecordFigures).mockResolvedValue(onlyCardFigures)
      scorers()

      const html = await render()

      expect(namesOf(html)).toEqual(['Piet Pieters', 'Jan Kaart'])
      expect(html).toContain(
        'De spelers van sc Heerenveen in het seizoen 2026/27 met een doelpunt of een kaart, in alle competities',
      )
      expect(html).not.toContain('Alle spelers die speelden')
      expect(html.match(/<th [^>]*scope="col"/g)).toHaveLength(5)
      expect(html).toMatch(/<th[^>]*aria-sort="descending"[^>]*>.*?doelpunten/s)
      expect(html).toContain('Van deze wedstrijden hebben we geen opstellingen.')
      expect(html).toContain('Niet van elke wedstrijd van dit seizoen kennen we de kaarten.')
      expect(html).not.toContain('Eigen Doelpunt')
      expect(html).toContain('href="/spelers/speeltijd#kaarten"')
    })

    it('sorts on the column of ?sorteer=', async () => {
      vi.mocked(getSeasonRecordFigures).mockResolvedValue(onlyCardFigures)
      scorers()

      const html = await render({ sorteer: 'geel' })

      expect(namesOf(html)).toEqual(['Jan Kaart', 'Piet Pieters'])
      expect(html).toMatch(/<th[^>]*aria-sort="descending"[^>]*>(?:(?!<\/th>).)*geel/s)
    })

    it('has the column of the goals alone without a card, and does not name who did not play', async () => {
      vi.mocked(getSeasonRecordFigures).mockResolvedValue(noRecords)
      scorers()

      const html = await render({ sorteer: 'rood' })

      expect(namesOf(html)).toEqual(['Piet Pieters', 'Jan Kaart'])
      expect(html.match(/<th [^>]*scope="col"/g)).toHaveLength(3)
      expect(html).not.toContain('kennen we de kaarten')
      expect(html).not.toContain('geen wedstrijden')
      expect(loadSeasonRoster).not.toHaveBeenCalled()
      expect(html).not.toContain('speeltijd#')
    })

    it('says of how many matches we do not know the scorers', async () => {
      vi.mocked(getSeasonRecordFigures).mockResolvedValue(noRecords)
      const data = withGoals([goal('Jan Jansen', 5)])
      vi.mocked(getMatchData).mockResolvedValue({
        ...data,
        matches: [...data.matches, { ...data.matches[0]!, goals: [], goalsFor: 2 }],
      })

      expect(await render()).toContain('Van 1 van de 2 wedstrijden kennen we de doelpuntenmakers niet.')
    })

    it('goes back to Speeltijd per speler when the season has line-ups elsewhere', async () => {
      vi.mocked(getSeasonRecordFigures).mockResolvedValue({ ...noRecords, seasonHasRecords: true })
      scorers()

      expect(await render()).toContain('href="/spelers/speeltijd#speeltijd-per-speler"')
    })
  })

  describe('for a choice with line-ups of only some matches (#2834)', () => {
    /** Jan Bank scores in a match without a line-up, and so does somebody with no record. */
    const partly = () => {
      vi.mocked(getSeasonRecordFigures).mockResolvedValue({ ...figuresData, players: [figuresData.players[0]!] })
      vi.mocked(getMatchData).mockResolvedValue(withGoals([goal('Luca Oyen', 3), goal('Piet Pieters', 8)]))
    }

    /** The cells of the row of the player, after the name. */
    const cellsOf = (html: string, name: string) =>
      [...html.matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)]
        .map(([, row]) =>
          [...row!.matchAll(/<t[dh][^>]*>(.*?)<\/t[dh]>/gs)].map(([, cell]) => cell!.replaceAll(/<[^>]*>/g, '').trim()),
        )
        .find((cells) => cells.includes(name))!
        .slice(2)

    it('counts the goals of every match and gives a scorer without a line-up a row of dashes', async () => {
      partly()

      const html = await render()

      expect(namesOf(html)).toContain('Piet Pieters')
      // Gespeeld, minuten and the other figures are unknown; the goal is 1 and the cards 0.
      expect(cellsOf(html, 'Piet Pieters').slice(0, 2)).toEqual(['–niet bekend', '–niet bekend'])
      expect(cellsOf(html, 'Piet Pieters')[8]).toBe('1')
      expect(cellsOf(html, 'Piet Pieters').slice(12, 14)).toEqual(['0', '0'])
    })

    it('says under the table what counts which matches', async () => {
      partly()

      const text = (await render()).replaceAll(/<[^>]*>/g, ' ')

      expect(text).toContain(
        'Doelpunten en kaarten tellen ook de wedstrijden zonder opstelling. De andere cijfers komen uit 12 van de 14 wedstrijden, die met een opstelling.',
      )
      expect(text).toContain('Minuten per doelpunt telt alleen de wedstrijden met een opstelling.')
      expect(text).not.toContain('Op basis van')
    })

    it('says nothing of it when every match has a line-up', async () => {
      vi.mocked(getSeasonRecordFigures).mockResolvedValue({ ...figuresData, known: 14 })
      vi.mocked(getMatchData).mockResolvedValue(withGoals([goal('Piet Pieters', 8)]))

      const html = await render()

      expect(namesOf(html)).not.toContain('Piet Pieters')
      expect(html).not.toContain('zonder opstelling')
      expect(html).not.toContain('Minuten per doelpunt telt alleen')
    })
  })

  it('has the table with the cards, sorted on geel, for a season with only cards (#2730)', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue(onlyCardFigures)
    vi.mocked(getMatchData).mockResolvedValue(withGoals([]))

    const html = await render({ sorteer: 'geel' })

    expect(namesOf(html)).toEqual(['Jan Kaart'])
    expect(html).toContain('Niet van elke wedstrijd van dit seizoen kennen we de kaarten.')
    expect(html).not.toContain('Op basis van 0')
    expect(html).toContain('href="https://nl.wikipedia.org/wiki/Sc_Heerenveen_in_het_seizoen_2026/27_(mannen)"')
    expect(html).toContain('href="/spelers/speeltijd#kaarten"')
    // Without ?sorteer= the link back goes to the card Kaarten too: the season has no other.
    expect(await render()).toContain('href="/spelers/speeltijd#kaarten"')
  })

  it('credits no page of Wikipedia when every card comes from a record (#2834)', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue({
      ...figuresData,
      unrecorded: { carded: new Set(), fromRecordsOnly: true, unattributed: { red: 0, yellow: 0 } },
    })

    expect(await render()).not.toContain('Sc_Heerenveen_in_het_seizoen_2026/27_(mannen)')
  })

  it('says the sentence of the theme pages for a season without a played match', async () => {
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: [{ ...played, goalsAgainst: null, goalsFor: null, status: 'scheduled' }],
      season: '2026/27',
    })

    expect(await render()).toContain('Van 2026/27 is nog geen wedstrijd gespeeld.')
  })

  it('shows the table of a single player without sorting, a starting order or groups', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue({
      ...figuresData,
      known: 14,
      players: [figuresData.players[0]!],
    })

    const html = await render()

    expect(html).not.toContain('staat in de wedstrijdgegevens')
    expect(html).toContain('Luca')
    expect(html).not.toContain('aria-sort')
    expect(html).not.toContain('Kolommen')
    expect(html).toMatch(/<td[^>]*data-table-row-number[^>]*>1<\/td>/)

    const describedBy = /<table[^>]*aria-describedby="([^"]+)"/.exec(html)?.[1]

    expect(describedBy).toBeDefined()
    expect(html.indexOf(`id="${describedBy}"`)).toBeGreaterThan(html.indexOf('</table>'))
  })

  it('says that there are no players when the records have none', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue({ ...figuresData, known: 14, players: [] })

    const html = await render()

    expect(html).toContain('Er staan nog geen spelers in de wedstrijdgegevens.')
    expect(html).not.toContain('<table')
  })

  it('shows the error page when the records cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getSeasonRecordFigures).mockRejectedValue(new Error('connect ECONNREFUSED'))

    expect(await render()).toContain('/spelers/speeltijd/alle-spelers')
  })

  it('promises goals and cards alone to search engines for a season without line-ups', async () => {
    vi.mocked(seasonHasRecords).mockResolvedValue(false)

    const metadata = await seasonMetadata({ params: Promise.resolve({ seizoen: '2005-06' }) })

    expect(metadata.description).toContain('De spelers van sc Heerenveen in 2005/06 met een doelpunt of een kaart')
    expect(metadata.description).not.toMatch(/minuten|wissels|assists/)
    expect(metadata.openGraph?.description).toBe(metadata.description)
  })

  it('has the title, the description and the canonical address of the page', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Alle spelers, alle cijfers 2026/27')
    expect(metadata.alternates?.canonical).toMatch(/\/spelers\/speeltijd\/alle-spelers$/)
    expect(metadata.description).toContain('Alle spelers van sc Heerenveen')
  })
})

describe('the page /spelers/speeltijd/<season>/alle-spelers', () => {
  it('has the table of the season, with the season in the link back and the caption', async () => {
    const html = await renderSeason('2005-06')

    expect(getSeasonRecordFigures).toHaveBeenCalledWith('2005/06', 'all')
    expect(html).toContain('in het seizoen 2005/06')
    expect(html).toMatch(
      /<a [^>]*href="\/spelers\/speeltijd\/2005-06#speeltijd-per-speler"[^>]*>.*?Speeltijd 2005\/06/s,
    )
  })

  it('names the season in the line when the records have no player', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue({ ...figuresData, known: 14, players: [] })

    expect(await renderSeason('2005-06')).toContain('In de wedstrijdgegevens van 2005/06 staan geen spelers.')
  })

  it('is "niet gevonden" for a season we have no matches of and for an address that is no season', async () => {
    for (const seizoen of ['2099-00', '2010-11', 'onzin', 'alle']) {
      expect(await digestOf(renderSeason(seizoen))).toMatch(/NEXT_HTTP_ERROR_FALLBACK;404/)
    }
  })

  it('sends the current season to the address without a season', async () => {
    expect(await digestOf(renderSeason('2026-27'))).toContain('/spelers/speeltijd/alle-spelers')
  })

  it('has the canonical address of the season in its metadata', async () => {
    const metadata = await seasonMetadata({ params: Promise.resolve({ seizoen: '2005-06' }) })

    expect(metadata.title).toBe('Alle spelers, alle cijfers 2005/06')
    expect(metadata.alternates?.canonical).toMatch(/\/spelers\/speeltijd\/2005-06\/alle-spelers$/)
  })
})

describe('the sentence about minutes nobody knows', () => {
  it('stands under the table of all players', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue({
      ...figuresData,
      players: figuresData.players.map((player) => ({ ...player, unknownMinutes: [7] })),
    })

    expect(await render()).toContain('Van 1 wedstrijd kennen we niet alle minuten.')
  })
})
