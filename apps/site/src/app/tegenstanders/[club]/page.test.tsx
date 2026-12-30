import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { matchPageKey } from '#src/match-pages'
import { getMatchSeasons } from '#src/matches'
import { type ClubPage, getClubNews, getClubPage, getClubPlaces, getSourcePages } from '#src/opponents'
import { getMatchPages } from '#src/record-data'
import { legendsOf } from '#src/test-legend'
import { beker, komend, matchSeasons, promovendus, sourcePages, testclub } from '#src/test-opponents'
import { readSearchableMatches } from '#src/theme-data'
import { withoutIcons } from '#src/without-icons'

import ClubOpponentPage, { generateMetadata } from './page'

vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getEditedMatches: () => Promise.resolve(false),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/opponents', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getClubNews: vi.fn(),
  getClubPage: vi.fn(),
  getClubPlaces: vi.fn(),
  getSourcePages: vi.fn(),
}))

vi.mock('#src/record-data', () => ({ getMatchPages: vi.fn() }))
vi.mock('#src/theme-data', () => ({ readSearchableMatches: vi.fn() }))

// The afternoon of Friday 30 October 2026 in the Netherlands.
const now = new Date('2026-10-30T13:40:00Z')

/** The page as it is, with its icons, for the tests about them. */
const renderWithIcons = async (slug = 'testclub', searchParams: Record<string, string | string[]> = {}) =>
  renderToStaticMarkup(
    await ClubOpponentPage({ params: Promise.resolve({ club: slug }), searchParams: Promise.resolve(searchParams) }),
  )

const render = async (...page: Parameters<typeof renderWithIcons>) => withoutIcons(await renderWithIcons(...page))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(readSearchableMatches).mockReset()
  vi.mocked(readSearchableMatches).mockResolvedValue([])
  vi.mocked(getClubPage).mockReset()
  vi.mocked(getClubPage).mockImplementation((slug) =>
    Promise.resolve({ 'beker-united': beker, 'komend-fc': komend, 'nieuw-promovendus': promovendus, testclub }[slug]),
  )
  vi.mocked(getClubNews).mockReset()
  vi.mocked(getClubNews).mockResolvedValue([])
  vi.mocked(getClubPlaces).mockReset()
  vi.mocked(getClubPlaces).mockResolvedValue([])
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getMatchSeasons).mockResolvedValue(matchSeasons)
  vi.mocked(getSourcePages).mockReset()
  vi.mocked(getSourcePages).mockResolvedValue(sourcePages)
  vi.mocked(getMatchPages).mockReset()
  vi.mocked(getMatchPages).mockResolvedValue(new Map())
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

/** The text of some HTML, as a screen reader and a copy have it. */
/** The markup of one grid area: from its cell to the next cell, or to the end of the main. */
const areaOf = (html: string, area: string) => {
  const start = html.indexOf(`style="grid-area:${area}"`)
  const next = html.indexOf('style="grid-area:', start + 1)

  return start === -1 ? '' : html.slice(start, next === -1 ? html.indexOf('</main>') : next)
}

const plain = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

/**
 * The rows of the summary, in the order they are on the page, as [name, figures]: the figures
 * are G, W, G, V, P when the table has points, and S. The minus sign of the goal
 * difference is read as a minus, and the plus as nothing.
 */
const summaryOf = (page: string): [string, number[]][] => {
  // The rows of the table of competitions of the card Uitslagen geteld look the same.
  const html = page.includes('id="uitslagen-geteld"') ? page.slice(0, page.indexOf('id="uitslagen-geteld"')) : page

  return [...html.matchAll(/<tr><th scope="row">([^<]*)<\/th>((?:<td[^>]*>[^<]*<\/td>)+)<\/tr>/g)].map(
    ([, name, cells]) => [
      name ?? '',
      [...(cells ?? '').matchAll(/>([^<]*)<\/td/g)].map(([, cell]) => Number((cell ?? '').replace('\u2212', '-'))),
    ],
  )
}

/**
 * Testclub with the four matches of the Eredivisie twice: eight there and one in the cup, so
 * the card Resultaten sinds has its line. It scored 20 and
 * conceded 7, and 20 and 6 in the Eredivisie.
 */
const grown: ClubPage = {
  ...testclub,
  matches: [...testclub.matches, ...testclub.matches.slice(1).map((match) => ({ ...match, id: match.id + 1000 }))],
}

/** The row header of Totaal in the summary. */
const totalHeader = '<th scope="row">Totaal</th>'

/** The card Uitslagen geteld, from its heading to the end of the card. */
const scoreCardOf = (html: string) => {
  const start = html.indexOf('id="uitslagen-geteld"')
  const end = html.indexOf('</section>', start)

  return start === -1 ? '' : html.slice(start, end)
}

/** How often we won, drew and lost, from the captions of the tables of the score card. */
const sentenceOf = (html: string) => {
  const text = plain(scoreCardOf(html))
  const count = (word: string) => Number(new RegExp(`${word}, (\\d+) keer`).exec(text)?.[1] ?? 0)

  return { drawn: count('Gelijk'), lost: count('Verlies'), won: count('Winst') }
}

/** The competitions of the card, from its table of competitions, as [competition, matches]. */
const competitionsOf = (html: string): [string, number][] => {
  const table = /<table(?:(?!<\/table>).)*Competitie.*?<\/table>/s.exec(scoreCardOf(html))?.[0] ?? ''

  return [...table.matchAll(/<tr><th scope="row">([^<]*)<\/th><td class="hf-numeric">(\d+)<\/td><\/tr>/g)].map(
    ([, name, count]) => [name ?? '', Number(count)],
  )
}

/** The list of the card Wedstrijden, from its first item to its end. */
const listOf = (html: string) => /id="wedstrijden".*?(<ul[^>]*role="list".*?<\/ul>)/s.exec(html)?.[1] ?? ''

/** The items of that list, in order, as HTML. */
const itemsOf = (html: string) => [...listOf(html).matchAll(/<li>(.*?)<\/li>/gs)].map(([, item]) => item ?? '')

/** The lines of the card Wedstrijden as a reader hears them, the newest first. */
const meetingsOf = (html: string) => itemsOf(html).map(plain)

/** The sentence of the row Laatste wedstrijden for a screen reader, if the page has the row. */
const lastMatchesOf = (html: string) =>
  /<span class="hf-visually-hidden">(Laatste wedstrijden: [^<]*)<\/span>/.exec(html)?.[1]

/** The letters of the row, as they are shown: the oldest left and the newest right. */
const lettersOf = (html: string) =>
  [
    ...(/<span aria-hidden="true" class="hf-mark-row-marks">(.*?)<\/span>/.exec(html)?.[1] ?? '').matchAll(
      /<b [^>]*>(.)<\/b>/g,
    ),
  ]
    .map(([, letter]) => letter)
    .join('')

describe('the page of a club', () => {
  describe('with a list of names of its own', () => {
    const names = [
      { name: 'Oude Testclub', note: null, startDay: null, startSeason: null },
      {
        name: 'Testclub',
        note: 'De KNVB keurde de naam Testclub goed op 5 juni 2012.',
        startDay: null,
        startSeason: '2012/13',
      },
    ]

    it('has the name of the club as the h1, and "Eerder: …" under it from the list, with the period', async () => {
      vi.mocked(getClubPage).mockResolvedValue({ ...testclub, names })

      const html = await render()

      expect(html).toMatch(/<h1[^>]*>Testclub<\/h1>/)
      expect(html).toContain('Eerder: Oude Testclub t/m 2011/12')
    })

    it('does not put the spellings of Wikipedia under the heading any more, with a list or without', async () => {
      vi.mocked(getClubPage).mockResolvedValue({ ...testclub, names })

      expect(await render()).not.toContain('Testclub 1900')
      vi.mocked(getClubPage).mockResolvedValue(testclub)
      expect(await render()).not.toContain('Eerder:')
      expect(await render()).not.toContain('Testclub 1900')
    })

    it('shows the note with its name in a fold, as text', async () => {
      vi.mocked(getClubPage).mockResolvedValue({ ...testclub, names })

      const html = await render()
      const fold = html.slice(html.indexOf('<details'), html.indexOf('</details>'))

      expect(fold).toContain('Over de namen')
      expect(plain(fold.slice(fold.indexOf('<ul')))).toBe(
        't/m 2011/12 Oude Testclub vanaf 2012/13 Testclub De KNVB keurde de naam Testclub goed op 5 juni 2012.',
      )
    })

    it('has no fold when no name has a note, and none with one name', async () => {
      vi.mocked(getClubPage).mockResolvedValue({
        ...testclub,
        names: names.map((name) => ({ ...name, note: null })),
      })
      expect(await render()).not.toContain('Over de namen')

      vi.mocked(getClubPage).mockResolvedValue({ ...testclub, names: [{ ...names[1]! }] })

      const html = await render()

      expect(html).not.toContain('Over de namen')
      expect(html).not.toContain('Eerder:')
    })

    it('shows a note as text, never as markup', async () => {
      vi.mocked(getClubPage).mockResolvedValue({
        ...testclub,
        names: [{ ...names[0]! }, { ...names[1]!, note: '<b>vet</b>"><script>alert(1)</script>' }],
      })

      const html = await render()

      expect(html).not.toContain('<b>vet</b>')
      expect(html).not.toContain('<script>alert(1)')
      expect(html).toContain('&lt;b&gt;vet&lt;/b&gt;')
    })

    it('stays editorial: no intro, no photo, no request to a third party, and the credit of Wikipedia stays', async () => {
      vi.mocked(getClubPage).mockResolvedValue({ ...testclub, names })

      const html = await render()

      expect(html).not.toContain('<img')
      expect(html).not.toMatch(/(?:src|srcset)="https?:/)
      expect(html).toContain('Bronnen')
      expect(html).toContain('wikipedia.org')
    })

    it('names every earlier name of the list when the last one is not the name in the heading', async () => {
      vi.mocked(getClubPage).mockResolvedValue({
        ...testclub,
        names: [...names, { name: 'Nieuwste Testclub', note: null, startDay: '2025-06-01', startSeason: null }],
      })

      expect(await render()).toContain(
        'Eerder: Oude Testclub t/m 2011/12, Testclub 2012/13 tot 1 jun 2025, Nieuwste Testclub vanaf 1 jun 2025',
      )
    })
  })

  describe('the card with the places of the club and ours', () => {
    const places = [
      { competition: 'Eredivisie' as const, ours: 8, season: '2025/26', theirs: 16 },
      { competition: 'Eredivisie' as const, ours: 4, season: '2022/23', theirs: 11 },
    ]
    const card = (html: string) => {
      const start = html.indexOf('id="plek-in-de-competitie"')

      return start === -1 ? '' : plain(html.slice(start, html.indexOf('</section>', start)))
    }

    it('is under Uitslagen geteld, with the club in the heading and the Eredivisie alone as its last line', async () => {
      vi.mocked(getClubPlaces).mockResolvedValue(places)

      const html = await render()

      expect(html.indexOf('id="plek-in-de-competitie"')).toBeGreaterThan(html.indexOf('id="uitslagen-geteld"'))
      expect(html.indexOf('id="plek-in-de-competitie"')).toBeLessThan(html.indexOf('id="doelpuntenmakers"'))
      expect(card(html)).toContain('De plek van Testclub en de onze')
      expect(card(html)).toContain('Eindstand van 2025/26 8 16 Eindstand van 2022/23 4 11')
      expect(card(html).endsWith('Alleen de Eredivisie')).toBe(true)
    })

    it('is the same with the switch on all the matches and on the Eredivisie', async () => {
      vi.mocked(getClubPlaces).mockResolvedValue(places)

      expect(card(await render('testclub', { competitie: 'eredivisie' }))).toBe(card(await render()))
      expect(card(await render())).not.toBe('')
    })

    it('is not there without a season in which both were in the table', async () => {
      expect(await render()).not.toContain('plek-in-de-competitie')
    })
  })

  it('has the name of the club as the h1, and no "Eerder" line for a club without a list', async () => {
    const html = await render()

    expect(html).toMatch(/<h1[^>]*>Testclub<\/h1>/)
    expect(html).not.toContain('Eerder:')
    expect(await render('beker-united')).not.toContain('Eerder:')
  })

  it('has the summary, with the name of the club in the heading, and Thuis and Uit with Totaal under them', async () => {
    const html = await render()

    expect(html).toMatch(/<h2[^>]*id="onze-uitslagen"[^>]*>.*Onze uitslagen tegen Testclub/)
    expect(
      [
        ...html
          .slice(0, html.indexOf('id="uitslagen-geteld"'))
          .matchAll(/<th [^>]*scope="col"[^>]*>(?:<span title="[^"]*"><span class="hf-visually-hidden">([^<]*)<)?/g),
      ].map(([, header]) => header),
    ).toEqual([undefined, 'gespeeld', 'winst', 'gelijk', 'verlies', 'doelsaldo'])
    expect(legendsOf(html)[0]).toBe('gespeeld, winst, gelijk, verlies, doelsaldo')
    // Gespeeld, winst, gelijk, verlies, doelsaldo: Thuis, Uit and Totaal.
    expect(summaryOf(html)).toEqual([
      ['Thuis', [2, 2, 0, 0, 5]],
      ['Uit', [3, 1, 1, 1, 1]],
      ['Totaal', [5, 3, 1, 1, 6]],
    ])
    expect(html).toContain(`<tfoot><tr>${totalHeader}`)
    expect(html).not.toMatch(/<tbody>(?:(?!<\/tbody>).)*Totaal/)
  })

  it('starts the rows with Thuis, Uit and Totaal as text, without an icon or an empty place', async () => {
    const html = await renderWithIcons()

    for (const name of ['Thuis', 'Uit', 'Totaal']) {
      expect(html).toContain(`<th scope="row">${name}</th>`)
    }
    expect(html).not.toContain('hf-record-table-icon')
  })

  it('writes the goal difference with its sign', async () => {
    vi.mocked(getClubPage).mockResolvedValue({
      ...testclub,
      matches: [0, 1, 2, 3].map((id) => ({ ...testclub.matches[0]!, id })),
    })

    expect(plain(await render())).toMatch(/Thuis 0 0 0 0 0 Uit 4 0 0 4 \u22124 Totaal 4 0 0 4 \u22124/)
  })

  it('colours the wins, draws and losses like the results, and not the other figures', async () => {
    const html = await render()
    const row = html.slice(html.indexOf(totalHeader))
    const classes = [...row.slice(0, row.indexOf('</tr>')).matchAll(/<td class="([^"]*)"/g)].map(([, name]) => name)

    expect(classes).toEqual([
      'hf-numeric',
      'hf-numeric hf-match-win hf-more-narrowest',
      'hf-numeric hf-match-draw hf-more-narrowest',
      'hf-numeric hf-match-loss hf-more-narrowest',
      'hf-numeric',
    ])
  })

  it('has no column for points with all the matches, because the cup gives none', async () => {
    const html = await render()

    expect(html).not.toContain('Punten')
    expect(html).not.toContain('title="Punten"')
  })

  it('has a bold column of points with the Eredivisie, 3 for a win and 1 for a draw', async () => {
    const html = await render('testclub', { competitie: 'eredivisie' })

    expect(html).toContain('<span title="Punten"><span class="hf-visually-hidden">punten</span></span>')
    expect(summaryOf(html).map(([name, figures]) => [name, figures.at(-2)])).toEqual([
      ['Thuis', 6],
      ['Uit', 4],
      ['Totaal', 10],
    ])
    expect(html).toContain('<td class="hf-numeric hf-key">10</td>')
    expect(legendsOf(html)[0]).toBe('gespeeld, winst, gelijk, verlies, punten, doelsaldo')
  })

  it.each([[undefined], ['eredivisie']])(
    'has a Totaal that is Thuis plus Uit, and won, drawn and lost that add up to played, for ?competitie=%s',
    async (competitie) => {
      const rows = Object.fromEntries(
        summaryOf(await render('testclub', competitie === undefined ? {} : { competitie })),
      )
      const [total, home, away] = ['Totaal', 'Thuis', 'Uit'].map((row): number[] => rows[row] ?? [])

      expect(total!.length).toBeGreaterThanOrEqual(5)
      expect(total).toEqual(total!.map((_, column) => (home![column] ?? NaN) + (away![column] ?? NaN)))

      for (const figures of [total, home, away]) {
        const [played, won, drawn, lost] = figures ?? []

        expect((won ?? NaN) + (drawn ?? NaN) + (lost ?? NaN)).toBe(played)
      }
    },
  )

  it('has the biggest win and the biggest loss under the summary, each a short line without a figure', async () => {
    const html = await render()

    expect(html).toContain('<dt class="hf-meta">Grootste zege</dt><dd><p><span class="hf-short-match">')
    expect(html).toContain('<dt class="hf-meta">Grootste nederlaag</dt><dd><p><span class="hf-short-match">')
    expect(plain(html.slice(html.indexOf('Grootste zege')))).toMatch(
      /^Grootste zege Testclub thuis 3–0 , 3 tegen 0, gewonnen 24 okt 2025 ?Grootste nederlaag/,
    )
  })

  it('has no line for a biggest loss when we never lost, in the Eredivisie', async () => {
    const html = await render('testclub', { competitie: 'eredivisie' })

    expect(html).toContain('Grootste zege')
    expect(html).not.toContain('Grootste nederlaag')
  })

  it('has the button for an image on the summary, with the credit of Wikipedia under the image', async () => {
    expect(await render()).toContain('hf-card-shareable')
  })

  it('has the row Laatste wedstrijden directly under the heading of Wedstrijden, above the list', async () => {
    const html = await render()
    const card = html.slice(html.indexOf('id="wedstrijden"'))

    expect(card.indexOf('hf-mark-row')).toBeGreaterThan(-1)
    expect(card.indexOf('hf-mark-row')).toBeLessThan(card.indexOf('<ul'))
    expect(card.slice(0, card.indexOf('hf-mark-row'))).not.toContain('<li')
  })

  it('shows the latest five as letters from our side, the oldest left, and says them in words', async () => {
    const html = await render()

    // The cup loss of 20 September 2026 is the newest, and so the last letter.
    expect(lettersOf(html)).toBe('WWGWV')
    expect(lastMatchesOf(html)).toBe('Laatste wedstrijden: winst, winst, gelijk, winst, verlies')
  })

  it('has no row with the Eredivisie, where there are only four meetings, and not for a single one', async () => {
    expect(lastMatchesOf(await render('testclub', { competitie: 'eredivisie' }))).toBeUndefined()
    expect(await render('beker-united')).not.toContain('hf-mark-row')
  })

  it('has the row for the choice: one with all the matches, and none with the Eredivisie alone', async () => {
    const withMore = {
      ...testclub,
      matches: [
        ...testclub.matches,
        { ...testclub.matches[1]!, goalsAgainst: 0, goalsFor: 1, id: 99, matchDate: '2022-10-01' },
      ],
    }

    vi.mocked(getClubPage).mockResolvedValue(withMore)

    // Five in the Eredivisie now: 3–0, 1–1, 2–0, 4–2 and the extra 1–0, the newest first. With
    // all the matches the cup loss is the newest, and the extra match is the sixth: not shown.
    expect(lettersOf(await render('testclub', { competitie: 'eredivisie' }))).toBe('WWWGW')
    expect(lettersOf(await render())).toBe('WWGWV')
  })

  it('lists every meeting as a Match, the newest first, with the day and its year, the competition and the result', async () => {
    expect(meetingsOf(await render())).toEqual([
      'KNVB Beker · Speelronde 1 · 20 sep 2026 Testclub 1–0 n.v. (0–0) 1 tegen 0, na verlenging; na 90 minuten 0 tegen 0 sc Heerenveen 112’ minuut 112, Voorbeeld , Testclub',
      'Eredivisie · Speelronde 2 · 24 okt 2025 sc Heerenveen 3–0 3 tegen 0 Testclub 12’ minuut 12, Vroeg str. , strafschop , sc Heerenveen ; · 40’ minuut 40, Midden , sc Heerenveen ; · 77’ minuut 77, Laat , sc Heerenveen',
      'Eredivisie · Speelronde 3 · 1 mrt 2025 Oude Testclub 1–1 1 tegen 1 sc Heerenveen',
      'Eredivisie · Speelronde 4 · 9 nov 2024 sc Heerenveen 2–0 2 tegen 0 Testclub',
      'Eredivisie · Speelronde 5 · 2 apr 2023 Testclub 2–4 2 tegen 4 sc Heerenveen',
    ])
  })

  it('has only Match in the list of the card Wedstrijden, and a short line for each selection in Onze uitslagen', async () => {
    const html = await render()

    expect(itemsOf(html)).toHaveLength(5)
    expect(itemsOf(html).every((item) => item.startsWith('<div class="hf-match"'))).toBe(true)
    // The two selections of the summary are no Match, and the list has five.
    expect(html.match(/<div class="hf-match"/g)).toHaveLength(5)
  })

  it('has no line with the season above a match: the day shows the year and the line the competition', async () => {
    const html = await render()
    const list = listOf(html)

    expect(list).not.toContain('2025/26')
    expect(list).not.toContain('2024/25')
    expect(list).not.toMatch(/<li><p class="hf-meta">/)
    expect(meetingsOf(html)).toSatisfy((lines: string[]) => lines.every((line) => / 20\d\d /.test(line)))
  })

  it('shows what Uitslagen shows of a played match: the scorers, extra time and the words of the abbreviations', async () => {
    const html = await render()
    const list = listOf(html)

    expect(list).toContain('hf-match-goals')
    expect(list).toContain('<abbr title="Na verlenging">n.v.</abbr>')
    expect(list).toContain('<abbr title="Strafschop">str.</abbr>')
    // The result is heard as "3 tegen 0", and the legend under the list gives the full words.
    expect(list).toContain('3 tegen 0')
    expect(
      plain(
        html.slice(
          html.indexOf('</ul>', html.indexOf('id="wedstrijden"')),
          html.indexOf('</section>', html.indexOf('id="wedstrijden"')),
        ),
      ),
    ).toBe('n.v. na verlenging str. strafschop')
  })

  it('keeps the list a list for a screen reader', async () => {
    expect(listOf(await render())).toMatch(/^<ul role="list">/)
  })

  it('says how many matches it is based on and since which season we have them', async () => {
    expect(await render()).toContain('Sinds 2022/23')
  })

  it('has the switch, with the choice Alles current, because the cup was played', async () => {
    const html = await render()

    expect(html).toMatch(/<a aria-current="page"[^>]*href="\/tegenstanders\/testclub"[^>]*><span[^>]*>Alles/)
    expect(html).toContain('href="/tegenstanders/testclub?competitie=eredivisie"')
  })

  it('counts the Eredivisie alone with ?competitie=eredivisie, and says so', async () => {
    const html = await render('testclub', { competitie: 'eredivisie' })

    expect(meetingsOf(html)).toHaveLength(4)
    expect(meetingsOf(html).join(' ')).not.toContain('KNVB Beker')
    expect(html).toContain('Alleen de Eredivisie, sinds 2022/23')
    expect(html).toContain('in de Eredivisie, thuis, uit en in totaal')
  })

  it('says that we have not played the club in the Eredivisie when the only match was in the cup', async () => {
    const html = await render('beker-united', { competitie: 'eredivisie' })

    expect(html).toContain('In de Eredivisie hebben we nog niet tegen deze club gespeeld.')
    expect(html).not.toContain('<table')
    expect(html).toMatch(/<a [^>]*href="\/tegenstanders\/beker-united"[^>]*><span[^>]*>Alles/)
  })

  it('says that we don’t know the result of a club we only have such matches of (issue 2667)', async () => {
    const [cupTie] = beker.matches
    const unknown = { ...cupTie!, goalsAgainst: null, goalsFor: null, status: 'result_unknown' as const }
    const europe = { ...unknown, competition: 'UEFA Cup' as const, id: unknown.id + 1 }

    vi.mocked(getClubPage).mockResolvedValue({ ...beker, matches: [europe] })

    expect(await render('beker-united')).toContain('We speelden tegen deze club, maar we kennen de uitslag niet.')
    expect(await render('beker-united')).not.toContain('nog niet tegen deze club')
    expect(await render('beker-united', { competitie: 'europa' })).toContain(
      'In Europa speelden we tegen deze club, maar we kennen de uitslag niet.',
    )

    vi.mocked(getClubPage).mockResolvedValue({ ...beker, matches: [europe, unknown] })

    expect(await render('beker-united')).toContain('We speelden tegen deze club, maar we kennen de uitslagen niet.')
    // The choice that has such a match is offered.
    expect(await render('beker-united')).toContain('href="/tegenstanders/beker-united?competitie=europa"')
    expect(await render('beker-united', { competitie: 'eredivisie' })).toContain(
      'In de Eredivisie hebben we nog niet tegen deze club gespeeld.',
    )
  })

  it('shows the summary for that same club with all the matches, a single cup tie', async () => {
    expect(plain(await render('beker-united'))).toContain(
      'We speelden 1 keer tegen Beker United: 0 gewonnen, 0 gelijk en 1 verloren. Doelpunten: 0 voor en 2 tegen.',
    )
  })

  it('has no switch for a club that was not met in the cup', async () => {
    vi.mocked(getClubPage).mockResolvedValue({ ...testclub, matches: testclub.matches.slice(1) })

    expect(await render()).not.toContain('Welke wedstrijden')
  })

  describe('the choice Alle, Thuis and Uit on the card Wedstrijden', () => {
    it('has the three choices under the heading, Alle current, as links that work without JavaScript', async () => {
      const html = await render()
      const card = html.slice(html.indexOf('id="wedstrijden"'))

      expect(card).toContain('aria-label="Waar we speelden"')
      expect(card).toMatch(/<a aria-current="page"[^>]*href="\/tegenstanders\/testclub"[^>]*><span[^>]*>Alle</)
      expect(card).toContain('href="/tegenstanders/testclub?waar=thuis"')
      expect(card).toContain('href="/tegenstanders/testclub?waar=uit"')
    })

    it('has no icons on Alle, Thuis and Uit', async () => {
      const html = await renderWithIcons('testclub', { waar: 'thuis' })
      const card = html.slice(html.indexOf('aria-label="Waar we speelden"'))
      const links = [...card.matchAll(/<a [^>]*>(?:(?!<\/a>).)*<\/a>/g)].slice(0, 3).map(([link]) => link)

      expect(links.map((link) => plain(link))).toEqual(['Alle', 'Thuis', 'Uit'])
      expect(links.join('')).not.toContain('<svg')
    })

    it('shows only the matches at home with ?waar=thuis, and says so above the list', async () => {
      const html = await render('testclub', { waar: 'thuis' })

      expect(meetingsOf(html)).toHaveLength(2)
      expect(meetingsOf(html).every((line) => line.includes('sc Heerenveen') && !line.startsWith('KNVB'))).toBe(true)
      expect(html).toContain('Alleen de thuiswedstrijden')
    })

    it('shows only the matches away with ?waar=uit', async () => {
      const html = await render('testclub', { waar: 'uit' })

      expect(meetingsOf(html)).toHaveLength(3)
      expect(html).toContain('Alleen de uitwedstrijden')
    })

    it('counts an unknown value as Alle', async () => {
      const html = await render('testclub', { waar: 'onzin' })

      expect(meetingsOf(html)).toHaveLength(5)
      expect(html).not.toContain('Alleen de thuiswedstrijden')
    })

    it('keeps the competition in the links of a choice, and goes back to the first page', async () => {
      const html = await render('testclub', { competitie: 'eredivisie' })

      expect(html).toContain('href="/tegenstanders/testclub?competitie=eredivisie&amp;waar=thuis"')
      expect(html).toContain('href="/tegenstanders/testclub?competitie=eredivisie"')
    })

    it('has the row Laatste wedstrijden of the choice, and none when the choice has fewer than five matches', async () => {
      expect(lettersOf(await render())).toBe('WWGWV')
      expect(lastMatchesOf(await render('testclub', { waar: 'thuis' }))).toBeUndefined()
    })

    it('has no choice for a club with matches on one side only, and shows all of them', async () => {
      const html = await render('nieuw-promovendus', { waar: 'thuis' })

      expect(html).not.toContain('Waar we speelden')
      expect(html).toContain('Speelronde 20')
    })
  })

  it('credits the pages of the seasons of the meetings only', async () => {
    const html = await render()

    expect(html).toContain('Eredivisie 2022/23')
    expect(html).toContain('Eredivisie 2026/27')
    expect(html).not.toContain('Eredivisie 2023/24')
  })

  it('keeps two columns of the same width, unlike the list of the clubs', async () => {
    expect(await render()).toMatch(
      /^<main class="hf-page-main hf-page-main-grid" style="[^"]*--hf-page-columns:var\(--hf-page-columns-equal\)/,
    )
  })

  it('has Wedstrijden on the white surface in the main column, the summary before it and the stadiums beside it', async () => {
    const html = await render()
    const main = areaOf(html, 'main')
    const summary = areaOf(html, 'summary')
    const sidebar = areaOf(html, 'side')

    expect(main).toMatch(
      /<section class="hf-card" aria-labelledby="wedstrijden">|<section aria-labelledby="wedstrijden" class="hf-card">/,
    )
    expect(main).not.toContain('id="onze-uitslagen"')
    expect(summary).toMatch(
      /class="hf-card hf-card-soft[^"]*"[^>]*aria-labelledby="onze-uitslagen"|aria-labelledby="onze-uitslagen"[^>]*class="hf-card hf-card-soft/,
    )
    // The summary stands before the matches in the source, so it is the first card on a phone.
    expect(html.indexOf('id="onze-uitslagen"')).toBeLessThan(html.indexOf('id="wedstrijden"'))
    expect(sidebar).not.toContain('id="onze-uitslagen"')
    expect(sidebar.indexOf('id="uitslagen-geteld"')).toBeLessThan(sidebar.indexOf('id="stadion"'))
    expect(sidebar.indexOf('id="stadion"')).toBeLessThan(sidebar.indexOf('Bronnen'))
    expect(main).not.toContain('hf-card-warm')
  })

  it('has the card Uitslagen geteld on the soft surface in the side section, as on Wedstrijden', async () => {
    const html = await render()
    const sidebar = areaOf(html, 'side')

    expect(html).toMatch(/<h2[^>]*id="uitslagen-geteld"[^>]*>.*Uitslagen geteld/)
    expect(sidebar).toMatch(
      /class="hf-card hf-card-soft[^"]*"[^>]*aria-labelledby="uitslagen-geteld"|aria-labelledby="uitslagen-geteld"[^>]*class="hf-card hf-card-soft/,
    )
    // The page has no link to the heading, so the heading is no anchor (they are a promise).
    expect(html).not.toContain('href="#uitslagen-geteld"')
    // The bar is hidden from a screen reader, which gets the sentence and the tables.
    expect(plain(scoreCardOf(html))).toMatch(/4–2 , winst 1×/)
  })

  it('counts the scores like the row Totaal of the summary, for both choices of the switch', async () => {
    for (const searchParams of [{}, { competitie: 'eredivisie' }]) {
      const html = await render('testclub', searchParams)
      // The figures of Totaal are G, W, G, V and D (and P with the Eredivisie, after V).
      const [, won, drawn, lost] = summaryOf(html).find(([name]) => name === 'Totaal')![1]

      expect(sentenceOf(html)).toEqual({ drawn, lost, won })
    }
  })

  it('counts a cup tie that a shoot-out decided as a loss, and only the cup with all the matches', async () => {
    const cup = testclub.matches[0]!

    vi.mocked(getClubPage).mockResolvedValue({
      ...testclub,
      matches: [
        { ...cup, goalsAgainst: 1, goalsFor: 1, penaltiesAgainst: 5, penaltiesFor: 4 },
        ...testclub.matches.slice(1),
      ],
    })

    expect(sentenceOf(await render())).toEqual({ drawn: 1, lost: 1, won: 3 })
    expect(sentenceOf(await render('testclub', { competitie: 'eredivisie' }))).toEqual({ drawn: 1, lost: 0, won: 3 })
  })

  it('changes the figures of the card with the switch, and gives the line under it the number of matches only', async () => {
    const all = scoreCardOf(await render())
    const league = scoreCardOf(await render('testclub', { competitie: 'eredivisie' }))

    expect(sentenceOf(all)).toEqual({ drawn: 1, lost: 1, won: 3 })
    expect(plain(all)).toContain('3 gewonnen, 1 gelijk en 1 verloren.')
    expect(plain(all)).not.toContain(' kennen we ')
    expect(sentenceOf(league)).toEqual({ drawn: 1, lost: 0, won: 3 })
    expect(plain(league)).not.toContain('Verlies')
    expect(plain(league)).not.toContain(' kennen we ')

    for (const card of [all, league]) {
      expect(card).not.toContain('keer gewonnen')
      expect(card).not.toContain('sinds')
      expect(card).not.toContain('in de Eredivisie')
    }
    // The line with the number of matches is the introduction of the card.
    expect(plain(all)).toContain('5 wedstrijden. Onze doelpunten eerst')
    expect(plain(league)).toContain('4 wedstrijden. Onze doelpunten eerst')
  })

  it('heads each table with its outcome and keer, and names it with the count', async () => {
    const card = scoreCardOf(await render())
    const headers = [...card.matchAll(/<th [^>]*scope="col"[^>]*>(.*?)<\/th>/g)].map(([, header]) =>
      plain(header ?? ''),
    )

    expect(headers.slice(0, 6)).toEqual(['Winst', 'keer', 'Gelijk', 'keer', 'Verlies', 'keer'])
    expect(card).toContain('<caption class="hf-visually-hidden">Winst, 3 keer</caption>')
  })

  it('has the card from four played matches on, without a line about what is unknown', async () => {
    vi.mocked(getClubPage).mockResolvedValue({ ...testclub, matches: testclub.matches.slice(1) })

    const card = plain(scoreCardOf(await render()))

    expect(card).toContain('Winst, 3 keer')
    expect(card).not.toContain(' kennen we ')
  })

  describe('the competitions and the goals', () => {
    const goalsOf = (html: string) => {
      const text = plain(scoreCardOf(html))
      const found = /Doelpunten: (\d+) voor, (\d+) tegen\./.exec(text)

      return found === null ? undefined : { against: Number(found[2]), for: Number(found[1]) }
    }

    it('has a table with a row for each competition, the most matches on top, that follows the switch', async () => {
      expect(competitionsOf(await render())).toEqual([
        ['Eredivisie', 4],
        ['KNVB Beker', 1],
      ])
      // Four matches of one competition: a table of one row says nothing, so there is none.
      expect(competitionsOf(await render('testclub', { competitie: 'eredivisie' }))).toEqual([])
    })

    it('has the table after the tables of the outcomes and before the line, with a caption and column headers', async () => {
      const card = scoreCardOf(await render())
      const table = card.slice(card.lastIndexOf('<table'))

      expect(table).toContain('<caption class="hf-visually-hidden">De competities van deze wedstrijden')
      expect(table).toContain('<th scope="col">Competitie</th>')
      expect(table).toContain('<span class="hf-visually-hidden">gespeeld</span>')
      expect(card.indexOf('Winst')).toBeLessThan(card.lastIndexOf('<table'))
    })

    it('adds the competitions up to the matches of the card', async () => {
      const html = await render()
      const { drawn, lost, won } = sentenceOf(html)

      expect(competitionsOf(html).reduce((sum, [, count]) => sum + count, 0)).toBe(5)
      expect(drawn + lost + won).toBe(5)
    })

    it('puts the competitions with the same number in the order of the site', async () => {
      const [cup] = testclub.matches
      const league = testclub.matches.at(1)!

      vi.mocked(getClubPage).mockResolvedValue({
        ...testclub,
        matches: [
          { ...league, competition: 'Play-offs Europa League' },
          { ...cup!, competition: 'Europa League' },
          { ...league, competition: 'Play-offs Conference League', matchDate: '2025-05-01' },
          { ...league, competition: 'KNVB Beker', matchDate: '2025-04-01' },
          { ...league, competition: 'Eredivisie', matchDate: '2025-03-01' },
          { ...league, competition: 'Eredivisie', matchDate: '2025-02-01' },
        ],
      })

      expect(competitionsOf(await render())).toEqual([
        ['Eredivisie', 2],
        ['KNVB Beker', 1],
        ['Play-offs Conference League', 1],
        ['Europa League', 1],
        ['Play-offs Europa League', 1],
      ])
    })

    it('has no table of competitions for one competition, however many matches', async () => {
      vi.mocked(getClubPage).mockResolvedValue({ ...testclub, matches: grown.matches.slice(1) })

      expect(competitionsOf(await render())).toEqual([])
    })

    it('has a second bar with the goals scored and conceded of the same matches, for both choices', async () => {
      vi.mocked(getClubPage).mockResolvedValue(grown)

      const all = await render()
      const league = await render('testclub', { competitie: 'eredivisie' })

      // Twice 3–0, 1–1, 2–0 and 4–2 in the Eredivisie, and 0–1 in the cup.
      expect(goalsOf(all)).toEqual({ against: 7, for: 20 })
      expect(goalsOf(league)).toEqual({ against: 6, for: 20 })
      expect(scoreCardOf(all).match(/<div aria-hidden="true" class="hf-split-bar /g)).toHaveLength(2)
      expect(plain(scoreCardOf(all))).toMatch(/Doelpunten\s.*voor\s*tegen/)
    })

    it('says the goals as text for a screen reader, right after their bar and before the tables', async () => {
      vi.mocked(getClubPage).mockResolvedValue(grown)

      const card = scoreCardOf(await render())
      const sentence = card.indexOf('<p class="hf-visually-hidden">Doelpunten: 20 voor, 7 tegen.</p>')

      expect(sentence).toBeGreaterThan(card.lastIndexOf('hf-split-bar-legend'))
      expect(sentence).toBeLessThan(card.indexOf('<table'))
    })
  })

  it('has the card for a club with played matches and matches to come, and none for a club we have not played', async () => {
    expect(await render('nieuw-promovendus')).not.toContain('uitslagen-geteld')
    expect(await render()).toContain('uitslagen-geteld')
    expect(await render('beker-united', { competitie: 'eredivisie' })).not.toContain('uitslagen-geteld')
  })

  it('has the card Stadions on the strong surface, with each name and when we saw it, for a club that changed', async () => {
    const html = await render()
    const card = html.slice(
      html.indexOf('aria-labelledby="stadion"') - 40,
      html.indexOf('</ul>', html.indexOf('aria-labelledby="stadion"')),
    )

    expect(card).toContain('hf-card-strong')
    expect(card).toMatch(/<h2[^>]*id="stadion"[^>]*>.*Stadions/)
    expect(card).toContain('<a class="hf-heading-link" href="#stadion"')
    expect(plain(card.slice(card.indexOf('<ul')))).toBe('t/m 2022/23 Oud Testpark vanaf 2024/25 Nieuw Testpark')
    // The card is the heading and the list: no line about Wikipedia or about days. The credit
    // at the foot of the page says where the names come from.
    expect(html).not.toContain('Zo noemt Wikipedia')
    expect(html).not.toContain('De dagen zijn die van onze wedstrijden')
    expect(html.indexOf('Bronnen')).toBeGreaterThan(html.indexOf('aria-labelledby="stadion"'))
    // The card holds the names we saw, not these: they are in the lines of the matches only.
    expect(card).not.toContain('Neutraal Stadion')
    expect(card).not.toContain('Abe Lenstra Stadion')
  })

  it('has the card Stadion with the name alone for a club with one name, and no periods', async () => {
    vi.mocked(getClubPage).mockResolvedValue({ ...testclub, matches: testclub.matches.slice(0, 4) })

    const html = await render()
    const card = html.slice(
      html.indexOf('aria-labelledby="stadion"'),
      html.indexOf('</ul>', html.indexOf('aria-labelledby="stadion"')),
    )

    expect(card).toMatch(/<h2[^>]*id="stadion"[^>]*>.*Stadion</)
    expect(plain(card.slice(card.indexOf('<ul')))).toBe('Nieuw Testpark')
    expect(html).not.toContain('Zo noemt Wikipedia')
  })

  describe('with a list of stadiums of its own', () => {
    const own = [
      { name: 'AFAS Stadion', note: null, startDay: null, startSeason: null },
      {
        name: 'Cars Jeans Stadion',
        note: 'Tijdelijk in Den Haag, na de instorting van het dak.',
        startDay: '2019-08-10',
        startSeason: null,
      },
      { name: 'AFAS Stadion', note: null, startDay: null, startSeason: '2020/21' },
    ]
    const cardOf = (html: string) =>
      html.slice(
        html.indexOf('aria-labelledby="stadion"'),
        html.indexOf('</ul>', html.indexOf('aria-labelledby="stadion"')),
      )

    it('shows only that list, with the period of each name and the note under its name', async () => {
      vi.mocked(getClubPage).mockResolvedValue({ ...testclub, stadiums: own })

      const html = await render()
      const card = cardOf(html)

      expect(plain(card.slice(card.indexOf('<ul')))).toBe(
        'tot 10 aug 2019 AFAS Stadion 10 aug 2019 t/m 2019/20 Cars Jeans Stadion Tijdelijk in Den Haag, na de instorting van het dak. vanaf 2020/21 AFAS Stadion',
      )
      expect(card).not.toContain('Oud Testpark')
      expect(card).not.toContain('Nieuw Testpark')
    })

    it('shows the note as plain text, without markup from the note', async () => {
      vi.mocked(getClubPage).mockResolvedValue({
        ...testclub,
        stadiums: [
          own[0] ?? own[0],
          { ...own[1], note: '<b>Vet</b> & <a href="https://example.test">link</a>' },
        ] as typeof own,
      })

      const card = cardOf(await render())

      expect(card).toContain('&lt;b&gt;Vet&lt;/b&gt; &amp; &lt;a href=')
      expect(card).not.toContain('<b>Vet')
      expect(card).not.toContain('href="https://example.test"')
    })

    it('has the card for a club we only visited in the cup, with the choice Eredivisie too', async () => {
      vi.mocked(getClubPage).mockResolvedValue({ ...beker, stadiums: [own[0] as (typeof own)[0]] })

      const all = await render('beker-united')
      const league = await render('beker-united', { competitie: 'eredivisie' })

      expect(plain(cardOf(all).slice(cardOf(all).indexOf('<ul')))).toBe('AFAS Stadion')
      expect(plain(cardOf(league).slice(cardOf(league).indexOf('<ul')))).toBe('AFAS Stadion')
      expect(league).toContain('aria-label="Het stadion"')
    })

    it('has the card for a club with a list and no match away', async () => {
      vi.mocked(getClubPage).mockResolvedValue({
        ...testclub,
        matches: testclub.matches.filter((item) => item.home),
        stadiums: [own[0] as (typeof own)[0]],
      })

      expect(plain(cardOf(await render()).slice(cardOf(await render()).indexOf('<ul')))).toBe('AFAS Stadion')
    })

    it('names the side section of a club with matches to come after the stadium and the source', async () => {
      vi.mocked(getClubPage).mockResolvedValue({ ...promovendus, stadiums: [own[0] as (typeof own)[0]] })

      const html = await render('nieuw-promovendus')

      expect(html).toContain('aria-label="Het stadion en de bron"')
      expect(html.indexOf('id="stadion"')).toBeLessThan(html.indexOf('Bronnen'))
    })
  })

  it('has the same stadiums with the choice Eredivisie', async () => {
    const html = await render('testclub', { competitie: 'eredivisie' })

    expect(html).toContain('Oud Testpark')
    expect(html).toContain('Nieuw Testpark')
  })

  it('has no card Stadion for a club we only visited in the cup, or without a stadium', async () => {
    expect(await render('beker-united')).not.toContain('id="stadion"')

    vi.mocked(getClubPage).mockResolvedValue({
      ...testclub,
      matches: testclub.matches.map((item) => ({ ...item, stadium: null })),
    })

    expect(await render()).not.toContain('id="stadion"')
  })

  it('names the side section after what it holds: the stadium only when there is a card for it', async () => {
    expect(await render()).toContain('aria-label="Meer cijfers, het stadion en de bron"')

    vi.mocked(getClubPage).mockResolvedValue({
      ...testclub,
      matches: testclub.matches.map((item) => ({ ...item, stadium: null })),
    })

    expect(await render()).toContain('aria-label="Meer cijfers en de bron"')
  })

  it('has no cards and no side section for a club with the choice Eredivisie when we only met it in the cup', async () => {
    const html = await render('beker-united', { competitie: 'eredivisie' })

    expect(html).not.toContain('hf-page-section')
    expect(html).not.toContain('hf-card')
  })

  it('is the page "niet gevonden" for a slug that no club has', async () => {
    await expect(render('bestaat-niet')).rejects.toHaveProperty('digest', expect.stringContaining('404'))
  })

  it.each([['onzin'], ['Eredivisie'], ['']])('is the page "niet gevonden" for the choice %j', async (competitie) => {
    await expect(render('testclub', { competitie })).rejects.toHaveProperty('digest', expect.stringContaining('404'))
  })

  it('is the page "niet gevonden" for a choice given twice', async () => {
    await expect(render('testclub', { competitie: ['eredivisie', 'eredivisie'] })).rejects.toHaveProperty(
      'digest',
      expect.stringContaining('404'),
    )
  })

  it('shows the error page, and says why in the log, when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getClubPage).mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:3306'))

    expect(await render()).toContain('Er ging iets mis')
    expect(error).toHaveBeenCalledWith(
      'Could not read the opponent testclub for /tegenstanders: connect ECONNREFUSED 127.0.0.1:3306',
    )
  })

  it('has the title, the description and the canonical address of the club', async () => {
    expect(await generateMetadata({ params: Promise.resolve({ club: 'testclub' }) })).toMatchObject({
      alternates: { canonical: 'https://sc.heerenveen.org/tegenstanders/testclub' },
      title: 'sc Heerenveen tegen Testclub',
    })
  })

  it('has no metadata of its own for a slug that no club has, and noindex for a page that failed', async () => {
    expect(await generateMetadata({ params: Promise.resolve({ club: 'bestaat-niet' }) })).toEqual({})

    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getClubPage).mockRejectedValue(new Error('no database'))

    expect(await generateMetadata({ params: Promise.resolve({ club: 'testclub' }) })).toMatchObject({
      robots: { index: false },
    })
  })
})

describe('the matches that are still to come on the page of a club', () => {
  /** The lines of the matches to come: a `Match` that has no result, or is called off. */
  const linesOf = (html: string) =>
    itemsOf(html)
      .filter((item) => /hf-match-(versus|postponed|cancelled)/.test(item))
      .map(plain)

  it('lists them first in the list of the card, the furthest away first, as Match with the competition in the line', async () => {
    const html = await render('komend-fc')
    const lines = linesOf(html)

    expect(lines).toHaveLength(3)
    // The days run from later to earlier down the list: the next match is the last one to come.
    expect(lines[0]).toMatch(/Eredivisie · Speelronde 15.*Komend FC.*za 5 dec 20:30/)
    expect(lines[1]).toMatch(/KNVB Beker · Achtste finale.*Komend FC.*wo 18 nov 20:45/)
    // Called off: the day is not known, so the line says so instead of a time.
    expect(lines[2]).toContain('Uitgesteld')
    expect(lines[2]).toContain('Eredivisie · Speelronde 11')
    expect(html).toContain('<time dateTime="2026-12-05T19:30:00.000Z"')
  })

  it('has the lines of Match without Thuis, Uit, a season or a score', async () => {
    const lines = linesOf(await render('komend-fc')).join(' ')

    expect(lines).not.toMatch(/Thuis|Uit /)
    expect(lines).not.toContain('2026/27')
    expect(lines).not.toContain('hf-match-goals')
  })

  it('has no subheadings: the matches to come and the played ones are one list, the ones to come first', async () => {
    const html = await render('komend-fc')
    const headings = [...html.matchAll(/<h([23])[^>]*>(?:<[^>]*>)*([^<]*)/g)].map(([, level, text]) => [level, text])

    expect(headings).toEqual([
      ['2', 'Onze uitslagen tegen Komend FC'],
      ['2', 'Wedstrijden'],
    ])
    expect(html).not.toContain('Komende wedstrijden')
    expect(html).not.toContain('Gespeelde wedstrijden')
    expect(listOf(html).match(/<ul/g)).toHaveLength(1)
    expect(itemsOf(html)).toHaveLength(4)
  })

  it('shows one match that is to come, for a club with a single one', async () => {
    vi.mocked(getClubPage).mockResolvedValue({
      ...komend,
      matches: komend.matches.slice(0, 1).concat(komend.matches[3]!),
    })

    expect(linesOf(await render('komend-fc'))).toHaveLength(1)
  })

  it('leaves out a cup tie with ?competitie=eredivisie, like the played matches', async () => {
    const lines = linesOf(await render('komend-fc', { competitie: 'eredivisie' }))

    expect(lines).toHaveLength(2)
    expect(lines.join(' ')).not.toContain('KNVB Beker')
  })

  it('is unchanged for a club with nothing to come: no match line of Match in the list', async () => {
    const html = await render()

    expect(linesOf(html)).toEqual([])
    // The only subheading is the one of the goals in Uitslagen geteld.
    expect(html.match(/<h3[^>]*>.*?<\/h3>/g)?.map(plain)).toEqual(['Doelpunten'])
  })

  it('does not count a match that has begun without a result as to come, but keeps one that is called off', async () => {
    vi.setSystemTime(new Date('2026-12-05T19:35:00Z'))

    const lines = linesOf(await render('komend-fc'))

    // The cup tie and the match of 5 December have begun; only the postponed one is left.
    expect(lines).toHaveLength(1)
    expect(lines[0]).toContain('Uitgesteld')
  })

  it('shows the switch for the competition when only the matches to come are in the cup', async () => {
    vi.mocked(getClubPage).mockResolvedValue({ ...komend, matches: komend.matches.slice(0, 2) })

    expect(await render('komend-fc')).toContain('>Alles<')
  })

  it('has the card with only the matches to come, no sentence, and only the credit for a club we have not played', async () => {
    const html = await render('nieuw-promovendus')

    expect(linesOf(html)).toHaveLength(1)
    expect(itemsOf(html)).toHaveLength(1)
    expect(html).not.toContain('We hebben nog niet tegen deze club gespeeld')
    expect(html).not.toContain('id="onze-uitslagen"')
    expect(html).not.toContain('id="stadion"')
    expect(html).toContain('aria-label="De bron"')
    expect(html).toContain('Eredivisie 2026/27')
  })

  it('has no sentence for a club we have not played in the Eredivisie when a match to come is there', async () => {
    const html = await render('nieuw-promovendus', { competitie: 'eredivisie' })

    expect(linesOf(html)).toHaveLength(1)
    expect(html).not.toContain('nog niet tegen deze club gespeeld')
  })

  it('credits the seasons of the matches to come as well', async () => {
    vi.mocked(getClubPage).mockResolvedValue({ ...komend, matches: komend.matches.slice(0, 1) })

    expect(await render('komend-fc')).toContain('Eredivisie 2026/27')
  })

  it('has no match to come for a club we only met in the cup', async () => {
    expect(linesOf(await render('beker-united'))).toEqual([])
  })
})

describe('the card Doelpuntenmakers on the page of a club', () => {
  // The matches of testclub: the cup tie (a goal of the opponent), the league match 3–0 with
  // the scorers Vroeg (a penalty), Midden and Laat, and three league matches without scorers.
  const [cup, scored, ...others] = testclub.matches

  const withMatches = (matches: typeof testclub.matches) =>
    vi.mocked(getClubPage).mockResolvedValue({ ...testclub, matches })

  const cardOf = (html: string) => {
    const start = html.indexOf('id="doelpuntenmakers"')

    return start === -1 ? '' : html.slice(start, html.indexOf('</section>', start))
  }

  it('is there from five played matches with a result, with the heading of the club, and not with four', async () => {
    withMatches([cup!, scored!, ...others])
    expect(await render()).toContain('>Doelpuntenmakers tegen Testclub</h2>')

    withMatches([scored!, ...others])
    expect(await render()).not.toContain('id="doelpuntenmakers"')

    withMatches([cup!, scored!, ...others, { ...others[0]!, id: 900 }])
    expect(await render()).toContain('>Doelpuntenmakers tegen Testclub</h2>')
  })

  it('does not count a match that is still to come or has no result', async () => {
    const coming = {
      ...others[0]!,
      goals: [],
      goalsAgainst: null,
      goalsFor: null,
      id: 901,
      status: 'scheduled' as const,
    }
    const noResult = { ...coming, id: 902, status: 'played' as const }

    withMatches([coming, noResult, scored!, ...others])
    expect(await render()).not.toContain('id="doelpuntenmakers"')

    withMatches([coming, noResult, cup!, scored!, ...others])
    expect(await render()).toContain('id="doelpuntenmakers"')
  })

  it('stays with both choices of the switch, and the list counts the matches of the choice', async () => {
    // Five matches, of which three were in the Eredivisie: the 3–0 and two without scorers.
    const asCup = (match: (typeof others)[number]) => ({ ...match, competition: 'KNVB Beker' as const })
    const goalOfCup = { ...scored!.goals[0]!, penalty: false, player: 'Beker' }

    withMatches([asCup(others[0]!), { ...asCup(others[1]!), goals: [goalOfCup] }, scored!, others[2]!, cup!])

    const all = cardOf(await render())
    const league = cardOf(await render('testclub', { competitie: 'eredivisie' }))

    expect(plain(all)).toContain('4 spelers hebben gescoord')
    expect(plain(all)).toContain('Van 2 van de 5 wedstrijden kennen we de doelpuntenmakers niet.')
    expect(plain(all)).toContain('Beker')
    expect(plain(league)).toContain('3 spelers hebben gescoord')
    expect(plain(league)).toContain('Van 1 van de 2 wedstrijden kennen we de doelpuntenmakers niet.')
    expect(plain(league)).not.toContain('Beker')
  })

  it('has the sentence and no table when the chosen matches have no scorers', async () => {
    withMatches([cup!, ...others, { ...others[0]!, id: 903 }].map((match) => ({ ...match, goals: [] })))

    const html = cardOf(await render('testclub', { competitie: 'eredivisie' }))

    expect(plain(html)).toContain('We hebben geen doelpuntenmakers van deze wedstrijden.')
    expect(html).not.toContain('<table')
  })

  it('is in the side section after Uitslagen geteld and before the stadium, soft, with the button for an image', async () => {
    withMatches([cup!, scored!, ...others])

    const html = await render()
    const card = html.slice(html.lastIndexOf('<section', html.indexOf('id="doelpuntenmakers"')))

    expect(html.indexOf('id="uitslagen-geteld"')).toBeLessThan(html.indexOf('id="doelpuntenmakers"'))
    expect(html.indexOf('id="doelpuntenmakers"')).toBeLessThan(html.indexOf('id="stadion"'))
    expect(card).toMatch(/^<section class="hf-card hf-card-soft hf-card-shareable"/)
    expect(plain(html)).toContain('Doelpuntenmakers van sc Heerenveen tegen Testclub')
  })
})

describe('the card Resultaten sinds', () => {
  const cardOf = (html: string) => {
    const start = html.indexOf('aria-labelledby="resultaten-sinds"')
    const end = html.indexOf('</section>', start)

    return start === -1 ? '' : html.slice(start, end)
  }

  // Eight places in a row from 2022/23 to 2025/26 and one in 2026/27: the line has two points.
  const clone = (id: number, goals: [number, number], matchDate: string, season: string) => ({
    ...testclub.matches[3]!,
    goalsAgainst: goals[1],
    goalsFor: goals[0],
    id,
    matchDate,
    season,
  })
  const long: ClubPage = {
    club: { id: 9, name: 'Reeks FC', otherNames: [], slug: 'reeks-fc', wikipediaPage: null },
    matches: [
      ...testclub.matches,
      clone(900, [0, 1], '2023-03-05', '2022/23'),
      clone(901, [1, 1], '2023-09-02', '2023/24'),
      clone(902, [2, 1], '2024-03-02', '2023/24'),
      clone(903, [1, 0], '2026-02-01', '2025/26'),
      clone(904, [3, 1], '2026-08-15', '2026/27'),
    ],
    names: [],
    stadiums: [],
  }

  beforeEach(() => {
    vi.mocked(getClubPage).mockImplementation((slug) =>
      Promise.resolve(
        { 'beker-united': beker, 'komend-fc': komend, 'nieuw-promovendus': promovendus, 'reeks-fc': long, testclub }[
          slug
        ],
      ),
    )
  })

  it('has the first season we have matches of in the heading, as an anchor, in the side cards after the summary and before the card Uitslagen geteld', async () => {
    const html = await render()

    // The oldest season of the seasons we have is 2022/23.
    expect(html).toMatch(/<h2[^>]*id="resultaten-sinds"[^>]*>[\s\S]*Resultaten sinds 2022/)
    expect(html).toContain('href="#resultaten-sinds"')
    expect(html.indexOf('id="onze-uitslagen"')).toBeLessThan(html.indexOf('id="resultaten-sinds"'))
    expect(html.indexOf('id="resultaten-sinds"')).toBeLessThan(html.indexOf('id="uitslagen-geteld"'))
  })

  it('starts with the first season of all the matches we have, not that of the club', async () => {
    vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2018/19'])
    const card = cardOf(await render())

    expect(card).toContain('Resultaten sinds 2018')
    expect(card).toContain('--hf-bar-chart-slots:18')
    expect([...card.matchAll(/class="hf-bar-chart-number[^"]*"[^>]*>(\d+)</g)].map(([, year]) => year)).toEqual([
      '18',
      '23',
    ])
  })

  it('is on the white surface, which the soft card above it and the warm card below it are not', async () => {
    expect(cardOf(await render())).not.toMatch(/hf-card-(soft|warm|strong|transparent)/)
  })

  it('has no button for an image', async () => {
    expect(cardOf(await render())).not.toContain('hf-card-shareable')
  })

  it('has two places for each season up to the season of now, hidden from a screen reader', async () => {
    const card = cardOf(await render())

    // 2022/23 up to and including 2026/27 is five seasons.
    expect(card).toContain('hf-form-timeline')
    expect(card).toContain('--hf-bar-chart-slots:10')
    expect(card).toMatch(/<div[^>]*aria-hidden="true"[^>]*class="hf-bar-chart/)
    expect(card).toContain('Seizoen')
  })

  it('has the key and "Alleen de Eredivisie." in one paragraph and no other text', async () => {
    const html = await render()
    const card = cardOf(html)

    // The key, and the line at the end of the card with what limits the data.
    expect(card.match(/<p /g)).toHaveLength(2)
    expect(plain(card)).toContain('W winst (3 punten), G gelijk (1), V verlies (0).')
    expect(plain(card)).toContain('Alleen de Eredivisie')
    expect(card).not.toContain('href="#wedstrijden"')
    expect(plain(card)).not.toMatch(/De lijn|gespeelde wedstrijden|De hele lijst/)
  })

  it('gives the last played match the point of the line', async () => {
    // The page helper takes the drawing of the line out, so the dot at its last point shows it.
    // Reeks FC has its last match in the ninth place.
    expect(cardOf(await render('reeks-fc'))).toMatch(/hf-bar-chart-trend-dot[^>]*--hf-bar-chart-across:85/)
  })

  it('does not follow the switch: it has the same bars with all the matches and with the Eredivisie alone', async () => {
    const all = cardOf(await render('reeks-fc'))
    const league = cardOf(await render('reeks-fc', { competitie: 'eredivisie' }))

    expect(all.match(/<span class="hf-bar-chart-bar/g)).toHaveLength(9)
    expect(league.match(/<span class="hf-bar-chart-bar/g)).toHaveLength(9)
  })

  it('does not count the cup tie of Testclub as a bar', async () => {
    expect(cardOf(await render()).match(/<span class="hf-bar-chart-bar/g)).toHaveLength(4)
  })

  it('is not there for a club with fewer than four matches in the Eredivisie, and says nothing about it', async () => {
    for (const slug of ['beker-united', 'komend-fc']) {
      const html = await render(slug)

      expect(html).not.toContain('resultaten-sinds')
      expect(html).not.toContain('Resultaten sinds')
    }
  })

  it('is not there for a club with matches to come and none played', async () => {
    expect(await render('nieuw-promovendus')).not.toContain('resultaten-sinds')
  })
})

describe('the card Wedstrijden of a club that is paged', () => {
  const template = testclub.matches[1] as ClubPage['matches'][number]

  /** A club with `count` matches in the Eredivisie, the newest first (Ronde `count` first). */
  const clubWith = (count: number, extra: ClubPage['matches'] = []): ClubPage => ({
    ...testclub,
    matches: [
      ...extra,
      ...Array.from({ length: count }, (_, index) => ({
        ...template,
        id: 1000 + index,
        matchDate: new Date(Date.UTC(2020, 0, 1) + (count - index) * 86_400_000).toISOString().slice(0, 10),
        round: `Ronde ${count - index}`,
      })),
    ],
  })

  const show = (count: number, extra: ClubPage['matches'] = []) =>
    vi
      .mocked(getClubPage)
      .mockImplementation((slug) => Promise.resolve(slug === 'testclub' ? clubWith(count, extra) : undefined))

  /** The rounds in the list, in order. */
  const roundsOf = (html: string) => meetingsOf(html).map((line) => /Ronde (\d+)/.exec(line)?.[1])

  const paging = (html: string) => /<nav[^>]*aria-label="Paginering van de wedstrijden".*?<\/nav>/s.exec(html)?.[0]

  it.each([
    [10, 1, 10],
    [11, 2, 10],
    [21, 3, 10],
  ])('takes %i matches over %i pages of ten at most, and has no paging for ten', async (count, pages) => {
    show(count)

    const html = await render()

    expect(roundsOf(html)).toHaveLength(10)
    expect(roundsOf(html)[0]).toBe(String(count))
    expect(paging(html) === undefined).toBe(pages === 1)

    if (pages > 1) {
      expect(plain(paging(html) ?? '')).toContain(`Pagina 1 van ${pages}`)
    }
  })

  it('shows the next ten, still the newest first, on page 2, and the rest on the last page', async () => {
    show(21)

    expect(roundsOf(await render('testclub', { pagina: '2' }))).toEqual(
      ['11', '10', '9', '8', '7', '6', '5', '4', '3', '2'].map(String),
    )

    const last = await render('testclub', { pagina: '3' })

    expect(roundsOf(last)).toEqual(['1'])
    expect(plain(paging(last) ?? '')).toContain('Pagina 3 van 3')
    expect(paging(last)).not.toContain('Volgende')
  })

  it('has the row Laatste wedstrijden and the matches to come on the first page only', async () => {
    show(30, [{ ...(komend.matches[0] as ClubPage['matches'][number]), opponent: 'Testclub' }])

    const first = await render()
    const second = await render('testclub', { pagina: '2' })

    expect(lastMatchesOf(first)).toBeDefined()
    expect(itemsOf(first)).toHaveLength(11)
    expect(first).toContain('hf-match-versus')
    expect(lastMatchesOf(second)).toBeUndefined()
    expect(itemsOf(second)).toHaveLength(10)
    expect(second).not.toContain('hf-match-versus')
  })

  it('is the page "niet gevonden" after the last page, and for a page that is not a number', async () => {
    show(11)

    for (const pagina of ['3', '0', 'abc', ['1', '2']]) {
      await expect(render('testclub', { pagina })).rejects.toHaveProperty('digest', expect.stringContaining('404'))
    }
    await expect(render('testclub', { pagina: '2' })).resolves.toContain('Ronde 1')
  })

  it('has no page 2 when the club has ten matches or fewer', async () => {
    show(10)

    await expect(render('testclub', { pagina: '2' })).rejects.toHaveProperty('digest', expect.stringContaining('404'))
  })

  it('keeps the choice in the links of the paging, and counts the pages by it', async () => {
    show(12, [{ ...(testclub.matches[0] as ClubPage['matches'][number]), id: 999 }])

    const all = await render('testclub', { pagina: '2' })

    // 12 league matches and one in the cup: 13 played, two pages in either choice.
    expect(paging(all)).toContain('href="/tegenstanders/testclub"')

    const league = await render('testclub', { competitie: 'eredivisie' })

    expect(paging(league)).toContain('href="/tegenstanders/testclub?competitie=eredivisie&amp;pagina=2"')

    const leagueTwo = await render('testclub', { competitie: 'eredivisie', pagina: '2' })

    expect(paging(leagueTwo)).toContain('href="/tegenstanders/testclub?competitie=eredivisie"')
  })

  it('counts the pages by the choice: ten league matches and a cup tie are two pages, but one with the Eredivisie', async () => {
    show(10, [testclub.matches[0] as ClubPage['matches'][number]])

    expect(paging(await render())).toBeDefined()
    expect(paging(await render('testclub', { competitie: 'eredivisie' }))).toBeUndefined()
    await expect(render('testclub', { competitie: 'eredivisie', pagina: '2' })).rejects.toHaveProperty(
      'digest',
      expect.stringContaining('404'),
    )
  })
})

describe('the card Nieuws over <club> on the page of a club', () => {
  const headline = (title: string, more: Partial<Awaited<ReturnType<typeof getClubNews>>[number]> = {}) => ({
    paywalled: false,
    publishedAt: new Date('2026-10-29T10:00:00Z'),
    sourceName: 'De Testkrant',
    title,
    url: `https://testkrant.test/${encodeURIComponent(title)}`,
    ...more,
  })

  const cardOf = (html: string) => {
    const start = html.indexOf('id="nieuws"')

    return start === -1 ? '' : html.slice(html.lastIndexOf('<section', start), html.indexOf('</section>', start))
  }

  it('is not there, with no sentence, for a club without headlines', async () => {
    const html = await render()

    expect(html).not.toContain('id="nieuws"')
    expect(html).not.toContain('Nieuws over')
  })

  it('has the heading of the club and the headlines as they are given, newest first, with the source and the time', async () => {
    vi.mocked(getClubNews).mockResolvedValue([
      headline('Nieuwste kop', { publishedAt: new Date('2026-10-30T12:00:00Z') }),
      headline('Oudere kop'),
    ])

    const card = cardOf(await render())

    expect(plain(card)).toContain('Nieuws over Testclub')
    expect(card.indexOf('Nieuwste kop')).toBeGreaterThan(-1)
    expect(card.indexOf('Nieuwste kop')).toBeLessThan(card.indexOf('Oudere kop'))
    expect(card).toContain('href="https://testkrant.test/Nieuwste%20kop"')
    expect(plain(card)).toContain('De Testkrant')
  })

  it('shows only the headline, the link, the source and the time: no intro, no photo and no button for an image', async () => {
    vi.mocked(getClubNews).mockResolvedValue([headline('Een kop')])

    const card = cardOf(await render())

    expect(card).not.toContain('<img')
    expect(card).not.toContain('<button')
    expect(card).not.toContain('Alle nieuws')
  })

  it('shows a paywall as the rest of the site does', async () => {
    vi.mocked(getClubNews).mockResolvedValue([headline('Achter de muur', { paywalled: true })])

    expect(plain(cardOf(await render()))).toContain('voor abonnees')
  })

  it('is in the side section after the cards with figures and before the stadium', async () => {
    vi.mocked(getClubNews).mockResolvedValue([headline('Een kop')])
    vi.mocked(getClubPage).mockResolvedValue({
      ...testclub,
      stadiums: [{ name: 'Testlaan', note: null, startDay: null, startSeason: null }],
    })

    const html = await render()

    expect(html.indexOf('id="doelpuntenmakers"')).toBeLessThan(html.indexOf('id="nieuws"'))
    expect(html.indexOf('id="nieuws"')).toBeLessThan(html.indexOf('id="stadion"'))
    expect(html.indexOf('id="nieuws"')).toBeLessThan(html.indexOf('Wikipedia'))
  })

  it('is on the page of a club with a match to come and none played, too', async () => {
    vi.mocked(getClubNews).mockResolvedValue([headline('Een kop')])

    const html = await render('nieuw-promovendus')

    expect(plain(html)).toContain('Nieuws over Nieuw Promovendus')
    expect(html).toContain('aria-label="Het nieuws en de bron"')
  })

  it('does not take the headlines away from the page when the reading of them is the cached empty list', async () => {
    vi.mocked(getClubNews).mockResolvedValue([])

    expect(await render()).toContain('>Doelpuntenmakers tegen Testclub</h2>')
  })
})

describe('the card Toeschouwers tegen <club> on the page of a club', () => {
  // Every played match of testclub made a home match, with the numbers given in the order of
  // the matches; the others have no number.
  const withCrowds = (crowds: (null | number)[], page: ClubPage = testclub) => {
    const played = page.matches.filter((match) => match.status === 'played')

    vi.mocked(getClubPage).mockResolvedValue({
      ...page,
      matches: page.matches.map((match) => {
        const index = played.indexOf(match)

        return index === -1 ? match : { ...match, attendance: crowds[index] ?? null, home: true }
      }),
    })

    return played.length
  }

  const cardOf = (html: string) => {
    const start = html.indexOf('id="toeschouwers"')

    return start === -1 ? '' : html.slice(html.lastIndexOf('<section', start), html.indexOf('</section>', start))
  }

  it('is not there, with no sentence, when no home match has a known number', async () => {
    withCrowds([])

    const html = await render()

    expect(html).not.toContain('id="toeschouwers"')
    expect(html).not.toContain('Toeschouwers tegen')
    expect(html).not.toContain('Naar alle toeschouwers')
  })

  it('is there with a sentence when the only known number is zero', async () => {
    withCrowds([0])

    const card = cardOf(await render())

    expect(plain(card)).toContain('tegen Testclub zonder publiek.')
    expect(card).toContain('href="/wedstrijden/rondom/alle#toeschouwers"')
  })

  it('has the heading of the club, the average, the largest number with its season and the button for an image, and no sentence about an estimate', async () => {
    const homes = withCrowds([24000, 20000, null, 18000, 17000])
    const card = cardOf(await render())
    const text = plain(card)

    expect(homes).toBeGreaterThanOrEqual(4)
    expect(text).toContain('Toeschouwers tegen Testclub')
    // The two sentences stand in one paragraph.
    expect(card).toMatch(
      /<p>Gemiddeld <strong[^>]*>19\.750<\/strong> toeschouwers per thuiswedstrijd\. Het meest: <strong[^>]*>24\.000<\/strong>, in het seizoen \d{4}\/\d{2}\.<\/p>/,
    )
    expect(text).not.toContain('schatting')
    expect(text).toContain(`Van ${homes - 4} van de ${homes} thuiswedstrijden kennen we het aantal toeschouwers niet.`)
    expect(card).toContain('hf-card-shareable')
    expect(card).toContain('href="/wedstrijden/rondom/alle#toeschouwers"')
    expect(plain(card)).toContain('Naar alle toeschouwers')
  })

  it('links to the visitors of all seasons with the choice of the page', async () => {
    withCrowds([24000, 20000, 18000, 16000])

    const card = cardOf(await render('testclub', { competitie: 'eredivisie' }))

    expect(card).toContain('href="/wedstrijden/rondom/alle?competitie=eredivisie#toeschouwers"')
  })

  it('has bars in the green of a count, not in the grey of the other club', async () => {
    withCrowds([24000, 20000, 18000, 16000])
    const card = cardOf(await render())

    expect(card).toContain('hf-chart-tone-plain')
    expect(card).not.toContain('hf-chart-tone-neutral')
  })

  it('counts a match without an audience as known, and says nothing with every number', async () => {
    const homes = withCrowds([24000, 0])
    const missing = `Van ${homes - 2} van de ${homes} thuiswedstrijden kennen we het aantal toeschouwers niet.`

    expect(plain(cardOf(await render()))).toContain(missing)

    withCrowds(Array.from({ length: homes }, (_, index) => (index === 0 ? 24000 : 0)))

    expect(plain(cardOf(await render()))).not.toContain('kennen we')
  })

  it('keeps the table in an uitklapper, with a quiet dash for an unknown number', async () => {
    withCrowds([24000, null, 20000, 18000, 16000])

    const card = cardOf(await render())

    expect(card).toContain('<details')
    expect(card).toContain('<summary>Per thuiswedstrijd')
    expect(card).toContain('<table')
    expect(plain(card)).toContain('niet bekend')
    expect(plain(card)).toContain('Een streepje: van die wedstrijd kennen we het aantal niet.')
    expect(plain(card)).toContain('24.000')
  })

  it('hides the chart from a screen reader', async () => {
    withCrowds([24000, 20000, 18000, 16000])

    expect(cardOf(await render())).toMatch(
      /aria-hidden="true"[^>]*class="hf-bar-chart|class="hf-bar-chart[^>]*aria-hidden="true"/,
    )
  })

  it('follows the choice: with the Eredivisie the table has no column for the competition', async () => {
    withCrowds([24000, 20000, 18000, 16000])

    expect(plain(cardOf(await render('testclub')))).toContain('Competitie')
    expect(plain(cardOf(await render('testclub', { competitie: 'eredivisie' })))).not.toContain('Competitie')
  })

  it('is after the places and before Doelpuntenmakers, and has no card on a club we only play away', async () => {
    withCrowds([24000, 20000, 18000, 16000])
    vi.mocked(getClubPlaces).mockResolvedValue([
      { competition: 'Eredivisie' as const, ours: 3, season: '2025/26', theirs: 9 },
    ])

    const html = await render()

    expect(html.indexOf('id="plek-in-de-competitie"')).toBeLessThan(html.indexOf('id="toeschouwers"'))
    expect(html.indexOf('id="toeschouwers"')).toBeLessThan(html.indexOf('id="doelpuntenmakers"'))

    vi.mocked(getClubPage).mockResolvedValue({
      ...testclub,
      matches: testclub.matches.map((match) => ({ ...match, attendance: 20000, home: false })),
    })

    expect(await render()).not.toContain('id="toeschouwers"')
  })
})

describe('the points against a club over seasons that gave two for a win', () => {
  // The same matches of Testclub, with the oldest one moved to a season with two points.
  const early: ClubPage = {
    ...testclub,
    matches: testclub.matches.map((match) =>
      match.season === '2022/23' ? { ...match, matchDate: '1994-04-02', season: '1993/94' } : match,
    ),
  }
  const cardOf = (html: string, id: string) => {
    const start = html.indexOf(`aria-labelledby="${id}"`)

    return plain(html.slice(start, html.indexOf('</section>', start)))
  }

  beforeEach(() => {
    vi.mocked(getClubPage).mockResolvedValue(early)
    vi.mocked(getMatchSeasons).mockResolvedValue([...matchSeasons, '1993/94'])
  })

  it('counts three for a win in Onze uitslagen, and says so under the table', async () => {
    const card = cardOf(await render('testclub', { competitie: 'eredivisie' }), 'onze-uitslagen')

    // Three wins and a draw in the Eredivisie are 10 points.
    expect(card).toMatch(/Totaal 4 3 1 0 10 /)
    expect(card).toContain('Punten: 3 voor winst en 1 voor gelijk, ook tot en met 1994/95.')
  })

  it('says nothing about points on Onze uitslagen with the cup, which has no column for them', async () => {
    expect(cardOf(await render(), 'onze-uitslagen')).not.toContain('Punten:')
  })

  it('says after the key of Resultaten sinds that a win counts 3 points there', async () => {
    expect(cardOf(await render(), 'resultaten-sinds')).toContain(
      'V verlies (0). Winst telt hier 3 punten, ook tot en met 1994/95.',
    )
  })

  it('says it on neither card when every meeting is of a season with three', async () => {
    vi.mocked(getClubPage).mockResolvedValue(testclub)

    const html = await render('testclub', { competitie: 'eredivisie' })

    expect(plain(html)).not.toContain('ook tot en met')
    expect(cardOf(html, 'resultaten-sinds')).not.toContain('Winst telt hier')
  })
})

describe('the biggest win and loss of a club and the pages of the matches', () => {
  // The biggest win is of 2025/26, a season that is over; the biggest loss is the cup tie.
  const win = testclub.matches.find((match) => match.goalsFor === 3 && match.goalsAgainst === 0)!
  const href = '/wedstrijden/2025-26/2025-10-24-testclub'
  const recordsOf = (html: string) => {
    const from = html.indexOf('Grootste zege')

    return html.slice(from, html.indexOf('</section>', from))
  }

  it('links the match that has a page and leaves the other plain text', async () => {
    vi.mocked(getMatchPages).mockResolvedValue(new Map([[matchPageKey(win), { href, live: false, preview: false }]]))
    const records = recordsOf(await render())

    expect(vi.mocked(getMatchPages).mock.calls[0]?.[0]).toContainEqual(win)
    expect(records.match(/<a class="hf-short-match-link"/g)).toHaveLength(1)
    expect(records.indexOf(`href="${href}"`)).toBeGreaterThan(-1)
    expect(records.indexOf(`href="${href}"`)).toBeLessThan(records.indexOf('Grootste nederlaag'))
  })

  it('has no links without a page of either match', async () => {
    expect(recordsOf(await render())).not.toContain('hf-short-match-link')
  })
})

describe('the page of a club we played a few times', () => {
  // `count` matches of the Eredivisie at home, 1–0 each, with a known crowd for the first
  // `crowds` of them.
  const played = (count: number, crowds = 0): ClubPage => ({
    ...testclub,
    matches: Array.from({ length: count }, (_, index) => ({
      ...testclub.matches[3]!,
      attendance: index < crowds ? 10_000 + index : null,
      id: 2000 + index,
      matchDate: `2024-11-${String(20 - index).padStart(2, '0')}`,
    })),
  })

  const cardOf = (html: string, id: string) => {
    const start = html.indexOf(`id="${id}"`)

    return start === -1 ? '' : html.slice(html.lastIndexOf('<section', start), html.indexOf('</section>', start))
  }

  const renderPlayed = async (count: number, crowds = 0, searchParams: Record<string, string> = {}) => {
    vi.mocked(getClubPage).mockResolvedValue(played(count, crowds))

    return render('testclub', searchParams)
  }

  it.each([1, 3])('says the record of %i matches in one sentence, with what it rests on', async (count) => {
    const html = await renderPlayed(count)
    const card = cardOf(html, 'onze-uitslagen')

    expect(plain(card)).toContain(
      `We speelden ${count} keer tegen Testclub: ${count} gewonnen, 0 gelijk en 0 verloren. Doelpunten: ${count * 2} voor en 0 tegen.`,
    )
    expect(plain(card)).toContain('Sinds 2022/23')
    expect(card).not.toContain('<table')
    expect(card).not.toContain('<dl')
    expect(card).not.toContain('hf-card-shareable')
    expect(card).not.toContain('Toon meer')
    expect(html).not.toContain('uitslagen-geteld')
  })

  it.each([4, 8])(
    'has the table of %i matches, and the results with a bar for the matches and the goals',
    async (count) => {
      const html = await renderPlayed(count)
      const card = cardOf(html, 'uitslagen-geteld')

      expect(cardOf(html, 'onze-uitslagen')).toContain('<table')
      expect(card.match(/class="hf-split-bar /g)).toHaveLength(2)
      expect(card).toContain(`>Doelpunten: ${count * 2} voor, 0 tegen.</p>`)
      expect(card).not.toContain('De competities van deze wedstrijden')
    },
  )

  it('links each score to the search, for this club and the chosen competition', async () => {
    const won = { clubSlug: 'testclub', competition: 'eredivisie', goalsAgainst: 0, goalsFor: 2 }
    vi.mocked(readSearchableMatches).mockResolvedValue([won, won, { ...won, clubSlug: 'sparta' }] as Awaited<
      ReturnType<typeof readSearchableMatches>
    >)

    const card = cardOf(await renderPlayed(4, 0, { competitie: 'eredivisie' }), 'uitslagen-geteld')

    expect(card).toContain('href="/wedstrijden/zoeken?tegen=testclub&amp;')
    expect(card).toContain(', toon de 2 wedstrijden met 2–0, winst')
  })

  it('takes the chosen competition to the page with every score of a long card', async () => {
    const page = played(13)
    vi.mocked(getClubPage).mockResolvedValue({
      ...page,
      matches: page.matches.map((match, index) => ({ ...match, goalsFor: index + 1 })),
    })
    const league = { competitie: 'eredivisie' }

    expect(await render('testclub')).toContain('href="/tegenstanders/testclub/uitslagen"')
    expect(await render('testclub', league)).toContain('href="/tegenstanders/testclub/uitslagen?competitie=eredivisie"')
  })

  it('has no card of the results with three matches', async () => {
    expect(await renderPlayed(3)).not.toContain('uitslagen-geteld')
  })

  it.each([
    [4, false],
    [7, false],
    [8, true],
  ])('has the line of the average from eight matches on: %i matches, line %s', async (count, line) => {
    const card = cardOf(await renderPlayed(count), 'resultaten-sinds')

    expect(card).toContain('hf-form-timeline')
    expect(card.includes('hf-bar-chart-trend')).toBe(line)
  })

  it('says each known crowd in a sentence with three of them, without a chart or a button for an image', async () => {
    vi.mocked(getClubPage).mockResolvedValue({
      ...played(5, 3),
      matches: played(5, 3).matches.map((match, index) => (index === 1 ? { ...match, attendance: 0 } : match)),
    })

    const card = cardOf(await render(), 'toeschouwers')

    // Two numbers above zero and a match without an audience.
    expect(plain(card)).toContain(
      'Op 20 november 2024 kwamen 10.000 toeschouwers naar onze thuiswedstrijd tegen Testclub.',
    )
    expect(plain(card)).toContain('Op 19 november 2024 speelden we thuis tegen Testclub zonder publiek.')
    expect(plain(card)).toContain('Van 2 van de 5 thuiswedstrijden kennen we het aantal toeschouwers niet.')
    expect(plain(card)).not.toContain('Gemiddeld')
    expect(card).not.toContain('hf-bar-chart')
    expect(card).not.toContain('<details')
    expect(card).not.toContain('hf-card-shareable')
  })

  it('has no chart with exactly three known crowds', async () => {
    const card = cardOf(await renderPlayed(5, 3), 'toeschouwers')

    expect(card.match(/toeschouwers naar onze thuiswedstrijd/g)).toHaveLength(3)
    expect(card).not.toContain('hf-bar-chart')
  })

  it('keeps the chart with four known crowds', async () => {
    const card = cardOf(await renderPlayed(5, 4), 'toeschouwers')

    expect(card).toContain('hf-bar-chart')
    expect(plain(card)).toContain('Gemiddeld')
    expect(card).toContain('<details')
  })

  it('takes the limit after the choice: six matches, three of them in the Eredivisie', async () => {
    const all = played(6)

    vi.mocked(getClubPage).mockResolvedValue({
      ...all,
      matches: all.matches.map((match, index) => (index < 3 ? { ...match, competition: 'KNVB Beker' } : match)),
    })

    expect(await render()).toContain('uitslagen-geteld')

    const league = await render('testclub', { competitie: 'eredivisie' })

    expect(plain(cardOf(league, 'onze-uitslagen'))).toContain('We speelden 3 keer tegen Testclub')
    expect(plain(cardOf(league, 'onze-uitslagen'))).toContain('Alleen de Eredivisie, sinds 2022/23')
    expect(league).not.toContain('uitslagen-geteld')
  })

  it('names the sidebar without "meer cijfers" when it has no card with figures', async () => {
    expect(await renderPlayed(1)).toContain('aria-label="De bron"')
  })
})
