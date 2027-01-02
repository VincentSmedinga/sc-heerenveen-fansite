import type { SearchableMatch } from '@fansite/db/match-search'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { refereeNamesOf } from '#src/match-search'
import { findScorerMatches, getSearchWorld } from '#src/match-search-data'
import { getAllTimeMatches } from '#src/matches'
import { getRecordAddresses } from '#src/record-data'
import { dots } from '#src/test-dots'
import { withoutIcons } from '#src/without-icons'

import MatchSearchPage, { generateMetadata } from './page'

// Only the reading of the database is replaced: the search, the filters and the lines are real.
vi.mock('#src/match-search-data', () => ({ findScorerMatches: vi.fn(), getSearchWorld: vi.fn() }))
vi.mock('#src/record-data', () => ({ getRecordAddresses: vi.fn() }))
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllTimeMatches: vi.fn(async () => []),
  getEditedMatches: vi.fn(async () => false),
  // The matches behind the credit.
  getMatchSources: vi.fn(async () => [
    { dataSource: 'oude-fansite', editorEntered: false, previousSources: null, season: '2002/03' },
  ]),
}))
vi.mock('#src/opponents', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getSourcePages: vi.fn(async () => [
    {
      kind: 'standings',
      language: 'nl',
      readAt: new Date('2026-10-25T12:00:00Z'),
      season: '2002/03',
      title: 'Eredivisie 2002/03',
    },
  ]),
  getSquadSourcePages: vi.fn(async () => [
    { readAt: new Date('2026-10-25T12:00:00Z'), season: '2002/03', title: 'Selectie van dat seizoen' },
  ]),
}))

let nextId = 1

// Every match and club is made up.
function made(values: Partial<SearchableMatch>): SearchableMatch {
  const id = nextId++

  return {
    afterNinetyAgainst: null,
    afterNinetyFor: null,
    clubCountry: null,
    clubId: 1,
    clubName: 'Testdorp FC',
    clubSlug: 'testdorp-fc',
    competition: 'Eredivisie',
    dataSource: 'wikipedia',
    dateText: null,
    extraTime: false,
    goalsAgainst: 1,
    goalsFor: 2,
    home: true,
    id,
    kickoffAt: null,
    matchDate: '2001-09-01',
    neutral: false,
    note: null,
    opponent: 'Testdorp FC',
    penaltiesAgainst: null,
    penaltiesFor: null,
    referee: null,
    refereeCountry: null,
    refereeFamilyName: null,
    refereeGivenName: null,
    round: `Speelronde ${id}`,
    season: '2001/02',
    stadium: null,
    status: 'played',
    ...values,
  }
}

const few = [
  made({ goalsAgainst: 1, goalsFor: 2, matchDate: '2001-09-01' }),
  made({
    clubName: 'Voorbeeld United',
    clubSlug: 'voorbeeld-united',
    goalsAgainst: 1,
    goalsFor: 1,
    home: false,
    matchDate: '2001-09-07',
    opponent: 'Voorbeeld United',
  }),
]

const world = (matches: SearchableMatch[]) => ({
  clubs: [
    { name: 'Testdorp FC', slug: 'testdorp-fc' },
    { name: 'Voorbeeld United', slug: 'voorbeeld-united' },
  ],
  countries: [...new Set(matches.flatMap((match) => (match.clubCountry === null ? [] : [match.clubCountry])))],
  matches,
  referees: refereeNamesOf(matches),
  seasons: ['2001/02', '2002/03'],
})

type Query = Record<string, string | string[] | undefined>

async function render(query: Query = {}) {
  return withoutIcons(renderToStaticMarkup(await MatchSearchPage({ searchParams: Promise.resolve(query) })))
}

/** The name of each row of the filters and whether it is open, in the order of the page. */
const rowsOf = (html: string) =>
  [
    ...html.matchAll(
      /<details class="hf-disclosure"( open="")?><summary>(?:<span class="hf-disclosure-label">)?([^<]*)/gu,
    ),
  ].map((row) => [row[2], row[1] !== undefined] as const)

beforeEach(() => {
  nextId = 1
  vi.mocked(getSearchWorld).mockResolvedValue(world(few))
  vi.mocked(getRecordAddresses).mockResolvedValue(new Map())
  vi.mocked(findScorerMatches).mockResolvedValue(new Set([few[0]!.id]))
})

afterEach(() => {
  vi.mocked(getSearchWorld).mockReset()
  vi.restoreAllMocks()
})

describe('the page Zoeken in wedstrijden', () => {
  it('leaves the filters off paper, where the chosen ones stand above the results', async () => {
    const html = await render()

    expect(html).toMatch(/<section class="hf-page-section hf-screen-only"[^>]*aria-label="Filters"/u)
  })

  it('has the heading, a GET form to its own address with a label for every filter, and no results without a choice', async () => {
    const html = await render()

    expect(html).toContain('>Zoeken in wedstrijden</h1>')
    expect(html).toMatch(/<form[^>]*action="\/wedstrijden\/zoeken#resultaten"[^>]*method="get"/u)
    for (const label of [
      'Tegenstander',
      'Land van de tegenstander',
      'Scheidsrechter',
      'Van',
      'Tot',
      'Doelpuntenmaker',
      'Wij',
      'Zij',
      'Toon wedstrijden',
    ]) {
      expect(html).toContain(label)
    }
    for (const legend of [
      'Seizoenen',
      'Thuis of uit',
      'Competitie',
      'Uitslag',
      'Strafschoppen',
      'Dag',
      'Exacte uitslag',
    ]) {
      expect(html).toContain(`>${legend}</legend>`)
    }
    expect(html).toContain('2 clubs, op naam. Typ de eerste letters om te springen.')
    expect(html).toContain('href="/wedstrijden/zoeken">Wis alles</a>')
    // Side by side where there is room, not in columns of one width, which broke the text.
    expect(html).toMatch(/<div class="hf-form-actions"><button[^]*?Toon wedstrijden[^]*?Wis alles<\/a><\/div>/u)
    expect(html).toContain('>Begin met een vraag</h2>')
    expect(html).not.toContain('Bron:')
    // The page shows matches and no squad, so the fold names no page of a squad.
    expect(html).toContain('Eredivisie_2002/03')
    expect(html).not.toContain('Selectie_van_dat_seizoen')
    expect(html).not.toContain('id="resultaten"')
    // One level: eleven rows, and only Tegenstander and Seizoenen are open.
    expect(html).not.toContain('Meer filters')
    expect(html).not.toContain('<summary>Filters')
    expect(rowsOf(html)).toEqual([
      ['Tegenstander', true],
      ['Land van de tegenstander', false],
      ['Scheidsrechter', false],
      ['Seizoenen', true],
      ['Competitie', false],
      ['Thuis of uit', false],
      ['Uitslag', false],
      ['Strafschoppen', false],
      ['Doelpuntenmaker', false],
      ['Dag', false],
      ['Exacte uitslag', false],
    ])
  })

  it('filters on the country of the opponent, with a count behind each country and the choice in the address', async () => {
    const abroad = [
      made({ clubCountry: 'NL', goalsAgainst: 1, goalsFor: 2, matchDate: '2001-09-01' }),
      made({
        clubCountry: 'DE',
        clubName: 'Voorbeeld United',
        clubSlug: 'voorbeeld-united',
        matchDate: '2001-09-07',
        opponent: 'Voorbeeld United',
      }),
      made({ clubCountry: null, clubName: 'Proef Boys', clubSlug: 'proef-boys', matchDate: '2001-09-14' }),
    ]

    vi.mocked(getSearchWorld).mockResolvedValue(world(abroad))

    const html = await render({ land: 'DE' })

    expect(html).toContain('<option value="">Elk land</option>')
    expect(html).toContain('Duitsland (1)')
    expect(html).toContain('Nederland (1)')
    expect(html).not.toContain('Onbekend')
    expect(html).toMatch(/<option value="DE" selected="">Duitsland \(1\)/u)
    expect(html).toContain('>1 wedstrijd</h2>')
    expect(html).toContain('Alle wedstrijden tegen clubs uit Duitsland, sinds 2001/02.')
    expect(html).toMatch(
      /<summary><span class="hf-disclosure-label">Land van de tegenstander<\/span><span class="hf-disclosure-value">[^]*?Duitsland/u,
    )
    expect(html).toContain('href="/wedstrijden/zoeken"')
  })

  it('filters on the referee, with a count behind each name, a label, a hint and the choice in the address', async () => {
    const refereed = [
      made({ goalsAgainst: 1, goalsFor: 2, matchDate: '2001-09-01', referee: 'Karin Proefstad' }),
      made({ matchDate: '2001-09-07', referee: 'Karin Proefstad' }),
      made({ matchDate: '2001-09-14', referee: 'Pieter Maquette' }),
      made({ matchDate: '2001-09-21', referee: null, refereeFamilyName: null }),
    ]

    vi.mocked(getSearchWorld).mockResolvedValue(world(refereed))

    const html = await render({ scheidsrechter: 'Karin Proefstad' })

    expect(html).toContain('<option value="">Elke scheidsrechter</option>')
    expect(html).toContain('Pieter Maquette (1)')
    expect(html).toMatch(/<option value="Karin Proefstad" selected="">Karin Proefstad \(2\)/u)
    expect(html).toMatch(/<label[^>]*for="scheidsrechter"[^>]*>Scheidsrechter/u)
    expect(html).toContain('2 scheidsrechters, op achternaam. Typ de eerste letters om te springen.')
    expect(html).toContain('Van 1 van de 4 wedstrijden kennen we de scheidsrechter niet.')
    expect(html).toContain('>2 wedstrijden</h2>')
    expect(html).toContain('Alle wedstrijden, onder scheidsrechter Karin Proefstad, sinds 2001/02.')
    expect(html).toMatch(
      /<summary><span class="hf-disclosure-label">Scheidsrechter<\/span><span class="hf-disclosure-value">[^]*?Karin Proefstad/u,
    )
    expect(html).toContain('href="/wedstrijden/zoeken"')
  })

  it('drops a referee that does not occur, as it drops an unknown club', async () => {
    const html = await render({ scheidsrechter: 'Bestaat Niet' })

    expect(html).toMatch(/<option value="" selected="">Elke scheidsrechter/u)
    expect(html).not.toContain('onder scheidsrechter')
    expect(html).not.toContain('niet gevonden')
  })

  it('has a count behind each value, and Wis alles', async () => {
    const html = await render()

    expect(html).toContain('Testdorp FC (1)')
    expect(html).toContain('hf-checkbox-group-count">1<')
    expect(html).not.toContain('Eerste divisie')
  })

  it('shows the results of a choice: the count, the sentence, a chip, the record and the match as a line', async () => {
    const html = await render({ tegen: 'testdorp-fc' })

    expect(html).toContain('<h2 class="hf-heading-2" id="resultaten">1 wedstrijd</h2>')
    expect(html).toContain('Alle wedstrijden tegen Testdorp FC, sinds 2001/02.')
    expect(html).toMatch(
      /<a href="\/wedstrijden\/zoeken" aria-label="Testdorp FC weghalen" class="hf-chip">Testdorp FC/u,
    )
    expect(html).not.toContain('required')
    // Each count has the colour of its outcome; without those spans the line is one text.
    const uncoloured = html.replaceAll(/<span class="hf-chart-tone-\w+ hf-chart-tone-text">([^<]*)<\/span>/g, '$1')

    expect(uncoloured).toContain(dots('1 gewonnen · 0 gelijk · 0 verloren · doelpunten 2–1'))
    // The range and the order are left out for now.
    expect(html).not.toContain('1–1 van 1')
    expect(html).not.toContain('Volgorde')
    expect(html).toContain(
      '<h3 class="hf-heading-3"><a href="/wedstrijden/2001-02"><span class="hf-visually-hidden">Wedstrijden van </span>2001/02</a></h3>',
    )
    expect(html).toContain('href="/tegenstanders/testdorp-fc">Alles over Testdorp FC bij Tegenstanders</a>')
    // A search leaves the rows as they are, and the closed row says what is chosen.
    expect(
      rowsOf(html)
        .filter(([, open]) => open)
        .map(([name]) => name),
    ).toEqual(['Tegenstander', 'Seizoenen'])
    expect(html).toMatch(
      /<summary><span class="hf-disclosure-label">Tegenstander<\/span><span class="hf-disclosure-value"><span class="hf-visually-hidden">, <\/span>Testdorp FC</u,
    )
    expect(html).not.toContain('<summary>Filters')
  })

  it('links a match that has a record to its page', async () => {
    vi.mocked(getRecordAddresses).mockResolvedValue(
      new Map([[`Eredivisie|${few[0]!.round}`, '/wedstrijden/2001-02/2001-09-01-testdorp-fc']]),
    )

    expect(await render({ tegen: 'testdorp-fc' })).toContain('href="/wedstrijden/2001-02/2001-09-01-testdorp-fc"')
  })

  describe('with rounds that have the same name in two seasons', () => {
    const twoSeasons = () => [
      made({ goalsFor: 5, matchDate: '2001-09-01', round: 'Speelronde 1', season: '2001/02' }),
      made({ goalsFor: 3, matchDate: '2002-09-01', round: 'Speelronde 1', season: '2002/03' }),
      made({ goalsFor: 2, matchDate: '2002-09-08', round: 'Speelronde 2', season: '2002/03' }),
    ]
    const own = '/wedstrijden/2001-02/2001-09-01-testdorp-fc'
    const other = '/wedstrijden/2002-03/2002-09-01-testdorp-fc'

    beforeEach(() => {
      vi.mocked(getSearchWorld).mockResolvedValue(world(twoSeasons()))
      vi.mocked(getRecordAddresses).mockImplementation(async (season) =>
        season === '2001/02'
          ? new Map([['Eredivisie|Speelronde 1', own]])
          : new Map([['Eredivisie|Speelronde 1', other]]),
      )
    })

    it('links each match to the page of its own season, ordered by goal difference', async () => {
      const html = await render({ tegen: 'testdorp-fc', uitslag: 'gewonnen', volgorde: 'doelsaldo' })

      expect(html).toContain(`href="${own}"`)
      expect(html).toContain(`href="${other}"`)
      expect(html.indexOf(own)).toBeLessThan(html.indexOf(other))
    })

    it('links each match to the page of its own season, newest first across the season boundary', async () => {
      const html = await render({ tegen: 'testdorp-fc', volgorde: 'nieuwste' })

      expect(html).toContain(`href="${own}"`)
      expect(html).toContain(`href="${other}"`)
      expect(html.indexOf(other)).toBeLessThan(html.indexOf(own))
    })

    it('gives no link to a match without a record, not even the address of another match with that round', async () => {
      vi.mocked(getRecordAddresses).mockImplementation(async (season) =>
        season === '2001/02' ? new Map([['Eredivisie|Speelronde 1', own]]) : new Map(),
      )

      const html = await render({ tegen: 'testdorp-fc', volgorde: 'nieuwste' })

      expect(html).toContain(`href="${own}"`)
      expect(html).not.toContain(other)
      expect(html.match(/class="hf-match-link"/gu)).toHaveLength(1)
    })
  })

  it('has 25 matches to a page, with pagination that keeps the choices', async () => {
    vi.mocked(getSearchWorld).mockResolvedValue(
      world(
        Array.from({ length: 30 }, (_, index) => made({ matchDate: `2001-09-${String(index + 1).padStart(2, '0')}` })),
      ),
    )
    const html = await render({ uitslag: 'gewonnen' })

    expect(html).toContain('>30 wedstrijden</h2>')
    expect(html).toContain('Pagina 1 van 2')
    expect(html).toContain('href="/wedstrijden/zoeken?uitslag=gewonnen&amp;pagina=2"')
    expect((html.match(/class="hf-match/gu) ?? []).length).toBeGreaterThanOrEqual(25)
    expect(await render({ pagina: '2', uitslag: 'gewonnen' })).toContain('Pagina 2 van 2')
  })

  it('says "Geen wedstrijden" when nothing fits, and offers each choice to leave out with its count', async () => {
    const html = await render({ tegen: 'voorbeeld-united', uitslag: 'gewonnen' })

    expect(html).toContain('>Geen wedstrijden</h2>')
    expect(html).toContain('Laat één keuze weg:')
    expect(html).toContain('Zonder gewonnen')
    expect(html).toContain('1 wedstrijd')
    // Leaving out the club still gives a win: there is a way out.
    expect(html).toContain('Zonder Voorbeeld United')
    expect(html).not.toContain('hf-outcome-line')
  })

  it('ignores what is not known and gives the page, not an error', async () => {
    const html = await render({
      competitie: 'onzin',
      dag: 'sinterklaas',
      tegen: 'bestaat-niet',
      van: '1850/51',
      wij: '1000',
    })

    expect(html).toContain('>Begin met een vraag</h2>')
    expect(html).not.toContain('id="resultaten"')
  })

  it('shows the message at the field for a goalscorer that is out of bounds, and asks the database nothing for it', async () => {
    const html = await render({ doelpuntenmaker: 'a' })

    expect(html).toContain('Schrijf woorden van minstens 2 tekens.')
    expect(findScorerMatches).not.toHaveBeenCalled()
    // The row with the error opens on its own.
    expect(
      rowsOf(html)
        .filter(([, open]) => open)
        .map(([name]) => name),
    ).toEqual(['Tegenstander', 'Seizoenen', 'Doelpuntenmaker'])
  })

  it('asks the database for the matches of a goalscorer', async () => {
    const html = await render({ doelpuntenmaker: 'Van Aken' })

    expect(findScorerMatches).toHaveBeenCalledWith(['Van', 'Aken'])
    expect(html).toContain('>1 wedstrijd</h2>')
    expect(html).toContain('Doelpunt van Van Aken')
  })

  it('says noindex in its metadata, also with a search', async () => {
    const metadata = await generateMetadata({ searchParams: Promise.resolve({ tegen: 'testdorp-fc' }) })

    expect(metadata.robots).toEqual({ follow: false, index: false })
    expect(metadata.title).toBe('Zoeken in wedstrijden')
  })

  it('shows the error page in the HTML, with a line in the log that says nothing of the search', async () => {
    vi.mocked(getSearchWorld).mockRejectedValue(new Error('connection refused'))
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const html = await render({ doelpuntenmaker: 'geheim' })

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/zoeken?doelpuntenmaker=geheim"')
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Could not search for /wedstrijden/zoeken'))
    expect(JSON.stringify(log.mock.calls)).not.toContain('geheim')
    expect((await generateMetadata({ searchParams: Promise.resolve({}) })).title).toContain('Er ging iets mis')
  })

  describe('without a choice (#1151)', () => {
    afterEach(() => {
      vi.useRealTimers()
    })

    it('shows the questions with their numbers, each a link to a search, and not the results', async () => {
      const html = await render()

      expect(html).toContain('<h2 class="hf-heading-2">Begin met een vraag</h2>')
      expect(html).toMatch(/<ul class="hf-question-grid hf-cards" role="list" aria-label="Begin met een vraag">/u)
      expect(html).toContain('href="/wedstrijden/zoeken?uitslag=gewonnen&amp;volgorde=doelsaldo"')
      expect(html).toContain('>2–1</span>')
      expect(html).not.toContain('id="resultaten"')
    })

    it('shows the matches of the date of today in earlier years, in the date of the Netherlands', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      // 23:30 UTC on 31 August is already 1 September in Amsterdam.
      vi.setSystemTime(new Date('2027-08-31T23:30:00Z'))
      const html = await render()

      expect(html).toContain('>Op deze dag: 1 september</h2>')
      expect(html).toContain('<span class="hf-short-match">Testdorp FC thuis ')
      expect(html).toContain('href="/wedstrijden/zoeken?maand=9"')
      expect(html).toMatch(
        /href="\/wedstrijden\/zoeken\?maand=9"[^>]*>(<[^>]+>)*(De wedstrijd|Alle \d+ wedstrijden) in /u,
      )
    })

    it('leaves the card out on a date without matches', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date('2027-12-25T10:00:00Z'))

      expect(await render()).not.toContain('Op deze dag')
    })

    it('shows neither the questions nor the card with a choice, but the results', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date('2027-09-01T10:00:00Z'))
      const html = await render({ waar: 'thuis' })

      expect(html).not.toContain('Begin met een vraag')
      expect(html).not.toContain('Op deze dag')
      expect(html).toContain('id="resultaten"')
    })

    it('shows a month without error, and a date that does not exist as no choice', async () => {
      expect(await render({ maand: '9' })).toContain('>2 wedstrijden</h2>')
      expect(await render({ maand: '13', op: '40' })).toContain('Begin met een vraag')
    })
  })

  it('keeps what the form has no field for in the form, and has a chip for it', async () => {
    const html = await render({ clubs: ['testdorp-fc', 'voorbeeld-united'], doelpunten: '3', volgorde: 'doelsaldo' })

    for (const [name, value] of [
      ['clubs', 'testdorp-fc'],
      ['clubs', 'voorbeeld-united'],
      ['doelpunten', '3'],
      ['volgorde', 'doelsaldo'],
    ]) {
      expect(html).toMatch(new RegExp(`<input[^>]*type="hidden"[^>]*name="${name}"[^>]*value="${value}"`, 'u'))
    }
    expect(html).toContain('Testdorp FC en Voorbeeld United')
    expect(html).toContain('Ten minste 3 doelpunten')
    expect(html).toContain('Op doelsaldo')
    // The order has no season headings.
    expect(html).not.toContain('<h3')
    expect(html).not.toContain('<summary>Filters')
  })
})

describe('the addresses of the matches (#2406)', () => {
  it('are read one season at a time, also for two visits at once', async () => {
    const seasons = ['2001/02', '2002/03', '2003/04']
    let busy = 0
    let most = 0

    vi.mocked(getSearchWorld).mockResolvedValue(world(seasons.map((season) => made({ season }))))
    vi.mocked(getRecordAddresses).mockReset()
    vi.mocked(getRecordAddresses).mockImplementation(async () => {
      most = Math.max(most, ++busy)
      await new Promise((resolve) => setTimeout(resolve, 1))
      busy -= 1

      return new Map()
    })

    await Promise.all([render({ tegen: 'testdorp-fc' }), render({ tegen: 'testdorp-fc', thuisuit: 'thuis' })])

    expect(getRecordAddresses).toHaveBeenCalledTimes(6)
    expect(most).toBe(1)
  })
})

describe('what the page says we do not know', () => {
  const goals = [{ ours: true }]

  it('counts the matches without a referee at the field and without scorers under the list', async () => {
    vi.mocked(getSearchWorld).mockResolvedValue(world(few) as never)
    vi.mocked(getAllTimeMatches).mockResolvedValue([
      { competition: 'Eredivisie', goals: [], goalsFor: 2, status: 'played' },
      { competition: 'Eredivisie', goals, goalsFor: 1, status: 'played' },
    ] as never)

    const html = await render()

    expect(html).toContain('om te springen. Van 2 van de 2 wedstrijden kennen we de scheidsrechter niet.')
    expect(html).toContain('Van 1 van de 2 wedstrijden kennen we de doelpuntenmakers niet.')
  })

  it('says neither when we know them all', async () => {
    const referee = { referee: 'A. Proef', refereeFamilyName: 'Proef' }

    vi.mocked(getSearchWorld).mockResolvedValue(world(few.map((match) => ({ ...match, ...referee }))) as never)
    vi.mocked(getAllTimeMatches).mockResolvedValue([
      { competition: 'Eredivisie', goals, goalsFor: 1, status: 'played' },
    ] as never)

    const html = await render()

    expect(html).not.toContain('kennen we de scheidsrechter niet')
    expect(html).not.toContain('kennen we de doelpuntenmakers niet')
  })
})
