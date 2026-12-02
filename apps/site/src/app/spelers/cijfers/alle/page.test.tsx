import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllTimeMatch } from '#src/all-time-players'

import {
  getAllTimeMatches,
  getEditedMatches,
  getMatchSeasons,
  getMatchSource,
  getPersonBirthDates,
  getPersonSeasons,
  getPersonTraits,
  getReportSeasons,
  getSquadPeople,
} from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { getReportAddresses } from '#src/report-data'
import { matchSeasons, sourcePages } from '#src/test-opponents'
import { withoutIcons } from '#src/without-icons'

import AllSeasonsPlayerFiguresPage, { generateMetadata } from './page'

// Only the queries are replaced: the page is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllTimeMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
  getMatchSource: vi.fn(),
  getPersonBirthDates: vi.fn(),
  getPersonSeasons: vi.fn(),
  getPersonTraits: vi.fn(),
  getReportSeasons: vi.fn(),
  getSquadPeople: vi.fn(),
}))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))
vi.mock('#src/report-data', () => ({ getReportAddresses: vi.fn() }))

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
  goals,
  goalsAgainst: goals.filter((item) => !item.ours).length,
  goalsFor: goals.filter((item) => item.ours).length,
  home: true,
  matchDate: `${season.slice(0, 4)}-09-12`,
  opponent: 'FC Proef',
  round: 'Speelronde 1',
  season,
  status: 'played',
  ...options,
})

/**
 * Twelve scorers with 12 down to 1 goals, one goal a match, so there are places beyond the
 * first ten and no hattrick among them.
 */
const manyScorers = Array.from({ length: 12 }, (_, round) =>
  match(
    '1998/99',
    Array.from({ length: 12 - round }, (_, index) => goal(`Speler${String.fromCharCode(65 + index)}`)),
    { matchDate: `1998-09-${String(round + 1).padStart(2, '0')}`, round: `Speelronde ${round + 20}` },
  ),
)

const matches: AllTimeMatch[] = [
  ...manyScorers,
  // A hattrick in a season with line-ups, and one in a season without, with a penalty each.
  match('2003/04', [goal('Drie'), goal('Drie'), goal('Drie', { penalty: true })], { round: 'Speelronde 9' }),
  match('2005/06', [goal('Vijf'), goal('Vijf'), goal('Vijf'), goal('Vijf'), goal('Vijf')], {
    home: false,
    opponent: 'HZVV',
  }),
  // A match with a score and no scorers: we don't know them.
  match('2000/01', [], { goalsFor: 2 }),
  match('2001/02', [goal('Beker')], { competition: 'KNVB Beker' }),
]

const render = async (searchParams: Record<string, string | string[] | undefined> = {}) =>
  withoutIcons(renderToStaticMarkup(await AllSeasonsPlayerFiguresPage({ searchParams: Promise.resolve(searchParams) })))

/** The digest of the error that `notFound()` throws, which Next.js answers. */
const digestOf = async (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => (error as { digest?: string }).digest,
  )

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllTimeMatches).mockResolvedValue(matches)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(matchSeasons)
  vi.mocked(getMatchSource).mockResolvedValue('wikipedia')
  vi.mocked(getPersonBirthDates).mockResolvedValue(new Map())
  vi.mocked(getPersonSeasons).mockResolvedValue(new Map())
  vi.mocked(getPersonTraits).mockResolvedValue(new Map())
  vi.mocked(getSquadPeople).mockResolvedValue(new Map())
  vi.mocked(getReportSeasons).mockResolvedValue(['2003/04', '2004/05', '2005/06', '2026/27'])
  vi.mocked(getReportAddresses).mockResolvedValue(
    new Map([['Eredivisie|Speelronde 9', '/wedstrijden/2003-04/2003-09-12-fc-proef']]),
  )
  vi.mocked(getSourcePages).mockResolvedValue(sourcePages)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page with all seasons, /spelers/cijfers/alle', () => {
  it('has the heading Cijfers van de spelers and a picker that has Alle seizoenen first and chosen', async () => {
    const html = await render()
    const options = [...html.matchAll(/<option value="([^"]+)"( selected="")?>([^<]+)<\/option>/g)].map(
      ([, value, selected, label]) => [value, label, selected !== undefined],
    )

    expect(html).toContain('<h1 class="hf-heading-1">Cijfers van de spelers</h1>')
    expect(html).toContain('action="/spelers/cijfers/kies"')
    expect(options[0]).toEqual(['alle', 'Alle seizoenen', true])
    expect(options.slice(1).every(([, , selected]) => selected === false)).toBe(true)
    expect(options).toHaveLength(matchSeasons.length + 1)
  })

  it('has the card Topscorers sinds 1990/91 in the main column, with the years and the first ten places', async () => {
    const html = await render()
    const main = html.slice(html.indexOf('style="grid-area:main"'), html.indexOf('style="grid-area:side"'))

    expect(main).toContain('aria-labelledby="topscorers-sinds-1990-91"')
    expect(main).toContain('Topscorers sinds 1998/99')
    expect(main).toContain('<th class="hf-top-scorers-years-column" scope="col">Jaren</th>')
    expect(main).toContain('De top 10 van 15 spelers die scoorden')
    expect(main).toContain('Speler')
  })

  it('does not say "de top 10" when everybody who scored is in the table, though they share places', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([
      match(
        '2003/04',
        ['Alfa', 'Beta', 'Gamma', 'Delta', 'Eta', 'Zeta', 'Theta', 'Iota', 'Kappa', 'Lambda'].map((name) => goal(name)),
      ),
    ])

    const html = await render()

    expect(html).toContain('<p>10 spelers hebben gescoord</p>')
    expect(html).not.toContain('De top 10 van')
    expect(html).not.toContain('Toon de top 25')
  })

  it('puts the places 11 to 25 in the same table, behind a button, and nobody twice', async () => {
    const html = await render()
    const card = html.slice(0, html.indexOf('clubtopscorer-per-seizoen'))

    expect(card.match(/<table/g)).toHaveLength(1)
    expect(card).toContain('nth-child(n + 11)')
    expect(card).toMatch(/<button[^>]*aria-expanded="false"[^>]*>Toon de top 25<\/button>/)
    expect(card.match(/>SpelerA</g)?.length).toBe(1)
  })

  it('has the card Clubtopscorer per seizoen under the topscorers, with a link for each season', async () => {
    const html = await render()
    const main = html.slice(html.indexOf('style="grid-area:main"'), html.indexOf('style="grid-area:side"'))
    const card = main.slice(main.indexOf('aria-labelledby="clubtopscorer-per-seizoen"'))

    expect(main.indexOf('id="topscorers-sinds-1990-91"')).toBeLessThan(main.indexOf('id="clubtopscorer-per-seizoen"'))
    expect(card).toContain('De clubtopscorer van 4 seizoenen')
    expect(card).toContain('<a href="/spelers/cijfers/2005-06"><span class="hf-data-table-whole">2005/06</span></a>')
    expect(card).toContain('Vijf')
    expect(card.indexOf('2005/06')).toBeLessThan(card.indexOf('2003/04'))
  })

  it('has the card Clubtopscorer per seizoen with a footnote for a season with unknown scorers', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([
      match('2000/01', [goal('Een')]),
      match('2000/01', [], { goalsFor: 2 }),
    ])

    const html = await render()

    const note = 'Van een deel van de wedstrijden van dit seizoen kennen we de doelpuntenmakers niet.'

    // The asterisk is for the eye; a screen reader hears the footnote after the goals.
    expect(html).toContain(`1<span aria-hidden="true">*</span><span class="hf-visually-hidden">, ${note}</span></td>`)
    // The footnote explains the table, so it stands in the block of its list, above a button,
    // and its asterisk there is hidden from a screen reader too.
    expect(html).toMatch(
      new RegExp(
        `<div class="hf-show-all[^>]*>(?:(?!</section>).)*</table></div><p class="hf-meta hf-bar-legend"[^>]*><span class="hf-table-footnote"><span aria-hidden="true">\\*</span> ${note}</span></p>`,
        's',
      ),
    )
  })

  it('has every season in one table that can sort, with a button when there are more than five', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue(
      Array.from({ length: 7 }, (_, index) => match(`${1995 + index}/${String(96 + index).slice(-2)}`, [goal('Een')])),
    )

    const html = await render()
    const card = html.slice(html.indexOf('aria-labelledby="clubtopscorer-per-seizoen"'))
    const table = /<table.*?<\/table>/s.exec(card)?.[0] ?? ''

    expect(table.match(/<tr>/g)).toHaveLength(8)
    expect(card).toMatch(/<button[^>]*aria-expanded="false"[^>]*>Toon alle 7 seizoenen<\/button>/)
  })

  it('has no card Clubtopscorer per seizoen when nobody has scored', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([])

    expect(await render()).not.toContain('clubtopscorer-per-seizoen')
  })

  it('says for how many matches we do not know the scorers', async () => {
    expect(await render()).toMatch(/Van [\d.]+ van de [\d.]+ wedstrijden kennen we de doelpuntenmakers niet\./)
  })

  it('has the soft cards Hattricks and Strafschoppen benut in the side column, not Alle spelers, Assists or Minuten', async () => {
    const html = await render()
    const side = html.slice(html.indexOf('style="grid-area:side"'))

    expect(side).toContain('aria-labelledby="hattricks"')
    expect(side).toContain('aria-labelledby="strafschoppen"')
    expect(html).not.toMatch(
      /id="(alle-spelers|assists|minuten|invallers-die-scoorden|volle-wedstrijden|vaakst-gewisseld|vaakst-ingevallen|doelpuntenmakers|bijzondere-doelpunten)"/,
    )
    expect(side.indexOf('id="hattricks"')).toBeLessThan(side.indexOf('id="strafschoppen"'))
  })

  it('has the soft card Records on top of the side column, with the player and the match or the season', async () => {
    const html = await render()
    const side = html.slice(html.indexOf('style="grid-area:side"'))
    const card = /<section[^>]*aria-labelledby="records".*?<\/section>/s.exec(side)?.[0] ?? ''
    const lines = [...card.matchAll(/<dt class="hf-meta">([^<]+)<\/dt>/g)].map(([, name]) => name)

    expect(side.indexOf('id="records"')).toBeLessThan(side.indexOf('id="hattricks"'))
    expect(card).toContain('hf-card-soft')
    // No birth dates are known, so there is no youngest and no oldest scorer.
    expect(lines).toEqual([
      'Meeste doelpunten in één seizoen',
      'Meeste doelpunten in één wedstrijd',
      'Snelste doelpunt',
    ])
    expect(card).toContain('5 doelpunten')
    expect(card).toContain('Vijf')
    expect(card).toContain('minuut 10')
    expect(card).toContain('Spelers zonder geboortedag tellen niet mee')
  })

  it('has the youngest and the oldest scorer when birth dates are known, as an age and never a date', async () => {
    const drie = goal('Drie').personId ?? 0

    vi.mocked(getPersonBirthDates).mockResolvedValue(new Map([[drie, '1986-05-20']]))

    const html = await render()

    expect(html).toContain('Jongste doelpuntenmaker')
    expect(html).toContain('Oudste doelpuntenmaker')
    expect(html).toContain('17 jaar en 115 dagen')
    expect(html).not.toContain('1986')
  })

  it('links the match of a record when it has a page', async () => {
    const drie = goal('Drie').personId ?? 0

    vi.mocked(getPersonBirthDates).mockResolvedValue(new Map([[drie, '1986-05-20']]))

    const html = await render()
    const card = /<section[^>]*aria-labelledby="records".*?<\/section>/s.exec(html)?.[0] ?? ''

    expect(card).toContain('<a href="/wedstrijden/2003-04/2003-09-12-fc-proef">')
  })

  it('leaves the card Records out when no goal gives a record, as the bar does', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([match('2001/02', [], { goalsFor: 2 })])

    expect(await render()).not.toContain('id="records"')
  })

  it('lists every hattrick behind a closed block, with the match as a link when it has a page', async () => {
    const html = await render()
    const block = /<details[^>]*><summary>Alle 2 hattricks.*?<\/details>/s.exec(html)?.[0] ?? ''

    expect(block).toContain('sc Heerenveen 3–0 FC Proef')
    expect(block).toContain('<a href="/wedstrijden/2003-04/2003-09-12-fc-proef">sc Heerenveen 3–0 FC Proef</a>')
    expect(block).toContain('HZVV 0–5 sc Heerenveen')
    expect(block).not.toContain('href="/wedstrijden/2005-06')
    expect(block).toContain('(5 doelpunten)')
    expect(block).toContain('12 september 2003')
  })

  it('asks only for the pages of the seasons that have a hattrick and line-ups', async () => {
    await render()

    expect(getReportAddresses).toHaveBeenCalledWith('2003/04')
    expect(getReportAddresses).toHaveBeenCalledWith('2005/06')
    expect(getReportAddresses).toHaveBeenCalledTimes(2)
  })

  it('shows the hattricks without links when the pages of the matches cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getReportAddresses).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await render()

    expect(html).toContain('sc Heerenveen 3–0 FC Proef')
    expect(html).not.toContain('href="/wedstrijden/2003-04')
    expect(error).toHaveBeenCalled()
  })

  it('gives the total of the penalties under the top five', async () => {
    expect(await render()).toContain('1 strafschop benut sinds 1998/99')
  })

  it('says why there is no list of matches, minutes or assists, with the seasons from the data', async () => {
    expect(await render()).toContain(
      'Wedstrijden, minuten en assists per speler kennen we alleen van 2003/04 tot en met 2005/06 en vanaf 2026/27. Daarom heeft deze pagina er geen lijst aller tijden van.',
    )
  })

  it('has the credit of Wikipedia last in the side column', async () => {
    const html = await render()

    expect(html.indexOf('hf-wikipedia-credit')).toBeGreaterThan(html.indexOf('id="strafschoppen"'))
  })

  it('has the soft card Meeste seizoenen in de selectie under Strafschoppen benut, with the years and what it counts', async () => {
    vi.mocked(getPersonSeasons).mockResolvedValue(
      new Map([
        [1, ['1993/94', '1994/95', '1995/96']],
        [2, ['1999/00']],
      ]),
    )
    vi.mocked(getSquadPeople).mockResolvedValue(
      new Map([
        [1, { familyName: 'Hansma', familyNamePrefix: null, givenName: 'Johan', personId: 1, slug: 'johan-hansma' }],
        [2, { familyName: 'Vonk', familyNamePrefix: null, givenName: 'Hans', personId: 2, slug: null }],
      ]),
    )

    const html = await render()
    const side = html.slice(html.indexOf('style="grid-area:side"'))
    const card = side.slice(side.indexOf('aria-labelledby="meeste-seizoenen-in-de-selectie"'))

    expect(card).toMatch(/^aria-labelledby="meeste-seizoenen-in-de-selectie"[^>]*>/)
    expect(side.indexOf('id="strafschoppen"')).toBeLessThan(side.indexOf('id="meeste-seizoenen-in-de-selectie"'))
    expect(card).toContain('href="/spelers/johan-hansma"')
    expect(card).toContain('1993–1996')
    expect(card).toContain('Het aantal seizoenen waarin de speler in de selectie stond, niet zijn wedstrijden.')
  })

  it('has the soft cards Doelpunten per linie and Doelpunten per land after the squad card, and follows the choice', async () => {
    const idOf = (name: string) => [...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0)

    vi.mocked(getPersonTraits).mockResolvedValue(
      new Map([
        [idOf('Drie'), { country: 'NL', line: 'aanvaller' }],
        [idOf('Vijf'), { country: 'DK', line: 'middenvelder' }],
      ]),
    )

    const html = await render()
    const side = html.slice(html.indexOf('style="grid-area:side"'))
    const line = /<section[^>]*aria-labelledby="doelpunten-per-linie".*?<\/section>/s.exec(side)?.[0] ?? ''
    const country = /<section[^>]*aria-labelledby="doelpunten-per-land".*?<\/section>/s.exec(side)?.[0] ?? ''

    expect(side.indexOf('id="strafschoppen"')).toBeLessThan(side.indexOf('id="doelpunten-per-linie"'))
    expect(side.indexOf('id="doelpunten-per-linie"')).toBeLessThan(side.indexOf('id="doelpunten-per-land"'))
    expect(line).toContain('hf-card-soft')
    expect(line).toContain('Middenvelders')
    expect(line).toMatch(/Aanvallers.*hf-bar-list-value">3</s)
    expect(country).toContain('Denemarken')
    expect(country).toContain('Nederland')
    expect(country).toContain('Het land van de doelpuntenmaker.')
    // The 79 goals of the other scorers have no person we know.
    expect(country).toContain('Van 79 van de 87 doelpunten kennen we het land van de doelpuntenmaker niet.')

    expect(await render({ competitie: 'beker' })).not.toContain('id="doelpunten-per-linie"')
  })

  it('leaves the cards Doelpunten per linie and Doelpunten per land out when no line or country is known', async () => {
    const html = await render()

    expect(html).not.toContain('doelpunten-per-linie')
    expect(html).not.toContain('doelpunten-per-land')
  })

  it('does not follow the choice of competition', async () => {
    vi.mocked(getPersonSeasons).mockResolvedValue(new Map([[1, ['1993/94']]]))
    vi.mocked(getSquadPeople).mockResolvedValue(
      new Map([[1, { familyName: 'Hansma', familyNamePrefix: null, givenName: 'Johan', personId: 1, slug: null }]]),
    )

    expect(await render({ competitie: 'beker' })).toContain('Hansma')
  })

  it('leaves the card Meeste seizoenen in de selectie out when no squad is known', async () => {
    expect(await render()).not.toContain('meeste-seizoenen-in-de-selectie')
  })

  it('leaves out a card that has nothing to say', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([match('2003/04', [goal('Alfa')])])

    const html = await render()

    expect(html).toContain('id="topscorers-sinds-1990-91"')
    expect(html).not.toContain('id="hattricks"')
    expect(html).not.toContain('id="strafschoppen"')
  })

  it('has a sentence instead of the card when nobody scored', async () => {
    vi.mocked(getAllTimeMatches).mockResolvedValue([])

    const html = await render()

    expect(html).toContain('We hebben nog geen doelpuntenmakers. Kijk straks nog eens.')
    expect(html).not.toContain('id="topscorers-sinds-1990-91"')
  })

  describe('the choice of competition', () => {
    it('counts the Eredivisie alone with ?competitie=eredivisie: a goal in the cup is left out', async () => {
      const all = await render()
      const html = await render({ competitie: 'eredivisie' })

      expect(all).toContain('surname">Beker<')
      expect(html).not.toContain('surname">Beker<')
      expect(html).toContain('in de Eredivisie')
      expect(html).toContain('href="/spelers/cijfers/alle?competitie=beker"')
    })

    it('counts the cup alone with ?competitie=beker', async () => {
      const html = await render({ competitie: 'beker' })

      expect(html).toContain('<p>1 speler heeft gescoord</p>')
      expect(html).toContain('in de KNVB Beker')
    })

    it('is "niet gevonden" for a choice that is not known', async () => {
      expect(await digestOf(render({ competitie: 'onzin' }))).toContain('404')
      expect(await digestOf(render({ competitie: ['eredivisie', 'eredivisie'] }))).toContain('404')
    })

    it('falls back to every match when the matches have none of that competition', async () => {
      vi.mocked(getAllTimeMatches).mockResolvedValue([match('2003/04', [goal('Alfa')])])

      expect(await render({ competitie: 'europa' })).toContain('<p>1 speler heeft gescoord</p>')
    })
  })

  describe('when the database cannot be read', () => {
    it('shows the error page, with a link to try again, and logs why', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

      vi.mocked(getAllTimeMatches).mockRejectedValue(new Error('connect ECONNREFUSED'))

      const html = await render()

      expect(html).toContain('/spelers/cijfers/alle')
      expect(html).not.toContain('id="topscorers-sinds-1990-91"')
      expect(error).toHaveBeenCalledWith(expect.stringContaining('connect ECONNREFUSED'))
    })
  })
})

describe('the metadata of /spelers/cijfers/alle', () => {
  it('has a title that says all seasons, and its own canonical address', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Cijfers van de spelers, alle seizoenen')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/cijfers/alle')
  })

  it('is not indexed when the page failed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getAllTimeMatches).mockRejectedValue(new Error('down'))

    expect((await generateMetadata()).robots).toEqual({ index: false })
  })
})
