import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllMatch } from '#src/matches'

import { getAllMatches, getAwayStadiumMatches, getEditedMatches, getMatchSeasons } from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { bareMatches, themeMatches } from '#src/test-theme-matches'
import { withoutIcons } from '#src/without-icons'

import AllSeasonsAroundPage, { generateMetadata } from './page'

// Only the queries are replaced: the counting is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getAwayStadiumMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))

// The three matches of 2025/26, and five of an older season with one referee: with those he has
// enough matches for the top of the card, and the other referee of 2025/26 has not. One away
// match of that season had more visitors than any home match.
const older: AllMatch[] = Array.from({ length: 5 }, (_, index) => ({
  ...themeMatches[1]!,
  attendance: 40000 + index,
  home: true,
  matchDate: `2001-09-0${index + 1}`,
  opponent: `Ouwe Bekende ${index + 1}`,
  referee: 'Jan Voorbeeld',
  season: '2001/02',
}))
const away: AllMatch = {
  ...older[0]!,
  attendance: 50000,
  home: false,
  matchDate: '2001-10-01',
  opponent: 'Uit Testclub',
  referee: null,
  refereeCountry: null,
  refereeFamilyName: null,
  refereeGivenName: null,
}
const matches: AllMatch[] = [...older, away, ...themeMatches]

const render = async (searchParams: Record<string, string | string[]> = {}) =>
  withoutIcons(renderToStaticMarkup(await AllSeasonsAroundPage({ searchParams: Promise.resolve(searchParams) })))

const keyFiguresOf = (html: string) =>
  [...(html.match(/<ul aria-label="Kerngetallen".*?<\/ul>/s)?.[0] ?? '').matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(
    ([, item]) => item?.replaceAll(/<[^>]*>/g, ''),
  )

const cardOf = (html: string, id: string) => {
  const from = html.indexOf(`id="${id}"`)

  return html.slice(from, html.indexOf('</section>', from))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue(matches)
  vi.mocked(getAwayStadiumMatches).mockResolvedValue([])
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2001/02'])
  vi.mocked(getSourcePages).mockResolvedValue([
    { kind: 'results', language: 'nl', readAt: new Date('2026-10-23T10:00:00Z'), season: '2025/26', title: 'x' },
  ] as never)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/rondom/alle', () => {
  it('has the theme as its only h1, Toeschouwers and Scheidsrechters, and no Formaties', async () => {
    const html = await render()
    const headings = [...html.matchAll(/<h([1-6])[^>]*?(?: id="([^"]+)")?>/g)].map(
      ([, level, id]) => `${level} ${id ?? ''}`,
    )
    const sections = [...html.matchAll(/<section class="hf-page-section" style="[^"]+" aria-label="([^"]+)">/g)]

    expect(headings).toEqual(['1 ', '2 toeschouwers', '2 scheidsrechters-in-nederland'])
    expect(sections.map(([, label]) => label)).toEqual(['De toeschouwers en de scheidsrechters in Nederland'])
    expect(html).not.toContain('--hf-page-columns-equal')
    expect(html).toContain('<h1 class="hf-heading-1">Rondom</h1>')
    expect(html).toMatch(/<option value="alle" selected="">Alle seizoenen<\/option>/)
    expect(html).toContain('action="/wedstrijden/rondom/kies"')
    expect(html).not.toContain('Op deze dag')
  })

  const european: AllMatch = {
    ...older[0]!,
    competition: 'UEFA Cup',
    matchDate: '2004-09-16',
    referee: 'Test Fluiter',
    refereeCountry: 'AT',
    refereeFamilyName: 'Fluiter',
    refereeGivenName: 'Test',
    season: '2004/05',
  }

  it('has Toeschouwers first, above the referees of the Netherlands, with those of Europe beside them', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([...matches, european])

    const html = await render()
    const ids = [...html.matchAll(/<h2[^>]*? id="([^"]+)"/g)].map(([, id]) => id)

    expect(ids).toEqual(['toeschouwers', 'scheidsrechters-in-nederland', 'scheidsrechters-in-europa'])
    expect(cardOf(html, 'scheidsrechters-in-europa')).toContain('Oostenrijk, ')
  })

  /** `count` away matches in the stadium with this number, which ended 1–0 for us. */
  const inStadium = (number: number, count: number, competition = 'Eredivisie') =>
    Array.from({ length: count }, () => ({
      competition,
      goalsAgainst: 0,
      goalsFor: 1,
      name: `Stadion ${number}`,
      penaltiesAgainst: null,
      penaltiesFor: null,
      place: `Plaats ${number}`,
      season: '2001/02',
      stadiumId: number,
    }))

  it('has Stadions in the second column under the referees of Europe, with the top of ten and a link to all of them', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([...matches, european])
    vi.mocked(getAwayStadiumMatches).mockResolvedValue(
      Array.from({ length: 12 }, (_, index) => inStadium(index + 1, 12 - index)).flat(),
    )

    const html = await render()
    const ids = [...html.matchAll(/<h2[^>]*? id="([^"]+)"/g)].map(([, id]) => id)
    const card = cardOf(html, 'stadions')

    expect(ids).toEqual(['toeschouwers', 'scheidsrechters-in-nederland', 'scheidsrechters-in-europa', 'stadions'])
    expect(card.match(/<tr>/g)).toHaveLength(11)
    expect(card).toContain('Stadion 10, Plaats 10')
    expect(card).not.toContain('Stadion 11,')
    expect(card.replaceAll(/<[^>]*>/g, '')).toContain('Alle 12 stadions')
    expect(card).toContain('href="/wedstrijden/rondom/stadions"')
  })

  it('has no card Stadions without an away match with a stadium, and counts the choice of competition', async () => {
    expect(await render()).not.toContain('id="stadions"')

    vi.mocked(getAwayStadiumMatches).mockResolvedValue([...inStadium(1, 2), ...inStadium(2, 3, 'KNVB Beker')])

    const cup = cardOf(await render({ competitie: 'beker' }), 'stadions')

    expect(cup).toContain('Stadion 2, Plaats 2')
    expect(cup).not.toContain('Stadion 1,')
    // The link has the number of the page with every competition, not of the choice.
    expect(cup.replaceAll(/<[^>]*>/g, '')).toContain('Alle 2 stadions')
  })

  it('has only the referees in Europe with the choice Europa', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([...matches, european])

    const html = await render({ competitie: 'europa' })
    const ids = [...html.matchAll(/<h2[^>]*? id="([^"]+)"/g)].map(([, id]) => id)

    expect(ids).toEqual(['toeschouwers', 'scheidsrechters-in-europa'])
  })

  it('has no card of Europe with a choice without European matches', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([...matches, european])

    expect(await render({ competitie: 'beker' })).not.toContain('scheidsrechters-in-europa')
  })

  it('counts every season in the key figures, since the first season, with every referee', async () => {
    expect(keyFiguresOf(await render())).toEqual([
      '2 scheidsrechters, in alle competities sinds 2001/02',
      '35.001 toeschouwers, gemiddeld thuis in alle competities sinds 2001/02',
      '40.004 het meest thuis, tegen Ouwe Bekende 5, in alle competities sinds 2001/02',
    ])
  })

  /**
   * Home matches of one season of the Eredivisie, each with its number of visitors, or `null`
   * without one.
   */
  const homeIn = (season: string, crowds: (null | number)[]): AllMatch[] =>
    crowds.map((attendance, index) => ({
      ...themeMatches[0]!,
      attendance,
      matchDate: `${season.slice(0, 4)}-09-0${index + 1}`,
      season,
    }))
  const crowdSeasons = [
    ...homeIn('1990/91', [9000, null]),
    ...homeIn('1991/92', [null]),
    ...homeIn('1992/93', [null, null]),
    ...homeIn('1993/94', [12_000, 14_000, 13_000, null]),
    ...homeIn('1994/95', [null]),
    ...homeIn('1995/96', [20_000]),
  ]
  const textOf = (html: string) => html.replaceAll(/<[^>]*>/g, '')
  const rowsOf = (card: string) =>
    [
      ...(/<tbody>(.*?)<\/tbody>/s.exec(card)?.[1] ?? '')
        .replaceAll(/<span class="hf-visually-hidden">Toeschouwers van <\/span>/g, '')
        .matchAll(/<tr[^>]*>(.*?)<\/tr>/gs),
    ].map(([, row]) => [...row!.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)].map(([, cell]) => textOf(cell!)))

  it('draws the chart, then the sentence, the fold and what is missing, with a gap for a thin one', async () => {
    vi.mocked(getAllMatches).mockResolvedValue(crowdSeasons)

    const card = cardOf(await render(), 'toeschouwers')

    expect(card.indexOf('hf-bar-chart-trend')).toBeGreaterThan(-1)
    const order = ['hf-bar-chart-trend', 'Gemiddeld <strong>', 'Per seizoen', 'kennen we te weinig'].map((part) =>
      card.indexOf(part),
    )

    expect(order.every((index) => index >= 0)).toBe(true)
    expect(order).toEqual(order.toSorted((a, b) => a - b))
    // Six places, and a dot of its own for 1993/94 and 1995/96, with a gap on both sides.
    expect(card).toContain('--hf-bar-chart-slots:6')
    expect(card.match(/class="hf-bar-chart-trend-dot"/g)).toHaveLength(2)
    expect(card).toContain('Per seizoen')
    expect(card).toMatch(
      /<caption[^>]*>Het gemiddelde aantal toeschouwers bij de thuiswedstrijden van sc Heerenveen per seizoen</,
    )
    expect(rowsOf(card)).toEqual([
      ['1995/96', '20.000'],
      ['1994/95', 'Te weinig bekend'],
      ['1993/94', '13.000'],
      ['1992/93', 'Te weinig bekend'],
      ['1991/92', 'Te weinig bekend'],
      ['1990/91', 'Te weinig bekend'],
    ])
  })

  it('names the seasons without a point at the end, each stretch as one', async () => {
    vi.mocked(getAllMatches).mockResolvedValue(crowdSeasons)

    expect(textOf(cardOf(await render(), 'toeschouwers'))).toContain(
      'niet. Van 1990/91 tot en met 1992/93 en van 1994/95 kennen we te weinig toeschouwersaantallen.',
    )
  })

  it('names no season when it knows enough of each', async () => {
    vi.mocked(getAllMatches).mockResolvedValue(homeIn('1995/96', [20_000]))

    const card = cardOf(await render(), 'toeschouwers')

    expect(card).toContain('hf-bar-chart-trend')
    expect(card).not.toContain('te weinig')
  })

  it('says of a season with only matches without an audience that there was none, and not that we know too few', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([...homeIn('1995/96', [20_000]), ...homeIn('1996/97', [0, 0, 0, 0])])

    const card = cardOf(await render(), 'toeschouwers')

    expect(rowsOf(card)).toEqual([
      ['1996/97', 'Zonder publiek'],
      ['1995/96', '20.000'],
    ])
    expect(card).not.toContain('te weinig')
  })

  it('says at the end how many home matches had no audience, and what the average counts', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([
      ...homeIn('2019/20', [20_000]),
      ...homeIn('2020/21', [0, 0, 0, 4000, 4500]),
    ])

    expect(textOf(cardOf(await render(), 'toeschouwers'))).toContain(
      'Door de coronamaatregelen speelden we thuis zonder publiek: 3 van de 5 wedstrijden in 2020/21. In het gemiddelde tellen alleen de wedstrijden met publiek.',
    )
  })

  it('names every season with a match without an audience, also one without a point', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([
      ...homeIn('2020/21', [0, 0, 4000]),
      ...homeIn('2021/22', [0, 0]),
      ...homeIn('2022/23', [20_000]),
    ])

    expect(textOf(cardOf(await render(), 'toeschouwers'))).toContain(
      'Door de coronamaatregelen speelden we thuis zonder publiek: 2 van de 3 wedstrijden in 2020/21 en 2 van de 2 in 2021/22.',
    )
  })

  it.each([
    {
      counts: 'de enige wedstrijd in 2020/21',
      crowdless: [homeIn('2020/21', [0])],
      place: 'the only one named',
    },
    {
      counts: 'de enige wedstrijd in 2020/21 en 2 van de 3 wedstrijden in 2021/22',
      crowdless: [homeIn('2020/21', [0]), homeIn('2021/22', [0, 0, 4000])],
      place: 'the first',
    },
    {
      counts: '2 van de 3 wedstrijden in 2019/20, de enige wedstrijd in 2020/21 en 2 van de 2 in 2021/22',
      crowdless: [homeIn('2019/20', [0, 0, 4000]), homeIn('2020/21', [0]), homeIn('2021/22', [0, 0])],
      place: 'a middle one',
    },
    {
      counts: '2 van de 3 wedstrijden in 2020/21 en de enige wedstrijd in 2021/22',
      crowdless: [homeIn('2020/21', [0, 0, 4000]), homeIn('2021/22', [0])],
      place: 'the last',
    },
  ])('names the only home match of a season, when that season is $place', async ({ counts, crowdless }) => {
    // A season with a number, or there is no chart and no sentence.
    vi.mocked(getAllMatches).mockResolvedValue([...crowdless.flat(), ...homeIn('2022/23', [20_000])])

    expect(textOf(cardOf(await render(), 'toeschouwers'))).toContain(
      `thuis zonder publiek: ${counts}. In het gemiddelde`,
    )
  })

  it('does not blame the coronavirus for a match without an audience in another season', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([...homeIn('1995/96', [20_000, 0]), ...homeIn('2020/21', [0, 4000])])

    const text = textOf(cardOf(await render(), 'toeschouwers'))

    expect(text).toContain(
      'We speelden thuis zonder publiek: 1 van de 2 wedstrijden in 1995/96 en 1 van de 2 in 2020/21.',
    )
    expect(text).not.toContain('corona')
  })

  it('says nothing of an audience when every match with a number had one', async () => {
    vi.mocked(getAllMatches).mockResolvedValue(homeIn('2020/21', [4000]))

    expect(cardOf(await render(), 'toeschouwers')).not.toContain('zonder publiek')
  })

  it('names every tenth season under the line, and fewer on a narrow chart', async () => {
    vi.mocked(getAllMatches).mockResolvedValue(
      Array.from({ length: 37 }, (_, index) =>
        homeIn(`${1990 + index}/${String(1991 + index).slice(2)}`, [10_000]),
      ).flat(),
    )

    const card = cardOf(await render(), 'toeschouwers')
    // Each number with the width of the chart, in rem, from which it shows: 0 is every width.
    const numbers = [
      ...card.matchAll(/<span class="(hf-bar-chart-number [^"]*|hf-bar-chart-number)"[^>]*>([^<]+)</g),
    ].map(([, classes, text]) => [text, Number(/number-from-(\d+)/.exec(classes!)?.[1] ?? 0)])

    expect(numbers).toEqual([
      ['90/91', 0],
      ['00/01', 15],
      ['10/11', 8],
      ['20/21', 15],
    ])
  })

  it('draws the line of the choice of competition, and names it', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([
      ...homeIn('1995/96', [20_000]),
      { ...homeIn('1996/97', [7000])[0]!, competition: 'KNVB Beker' },
    ])

    const card = cardOf(await render({ competitie: 'beker' }), 'toeschouwers')

    expect(card).toContain('href="/wedstrijden/rondom/1996-97?competitie=beker#toeschouwers"')
    expect(card).toContain('per seizoen, in de KNVB Beker en de Johan Cruijff Schaal.')
    expect(rowsOf(card)).toEqual([['1996/97', '7.000']])
  })

  it('has no chart and no empty axis for a choice without a home match with a number', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([
      ...homeIn('1995/96', [20_000]),
      { ...homeIn('1996/97', [null])[0]!, competition: 'KNVB Beker' },
      // An away match with a number keeps the sentences, and gives the line nothing.
      { ...homeIn('1996/97', [7000])[0]!, competition: 'KNVB Beker', home: false },
    ])

    const card = cardOf(await render({ competitie: 'beker' }), 'toeschouwers')

    expect(card).toContain('Het meest ooit')
    expect(card).not.toContain('hf-bar-chart')
    expect(card).not.toContain('<table')
    expect(card).not.toContain('per seizoen')
  })

  it('has the sentences of Toeschouwers, and the top of the referees', async () => {
    const html = await render()

    // The card names the match with the most visitors, home or away; the key figure above it
    // is the home match with the most.
    expect(cardOf(html, 'toeschouwers')).toMatch(/Het meest ooit: <strong[^>]*>50\.000<\/strong>, bij Uit Testclub/)
    expect(cardOf(html, 'scheidsrechters-in-nederland')).toContain('Jan Voorbeeld')
    expect(cardOf(html, 'scheidsrechters-in-nederland')).toContain('Proefstad')
    expect(html).toContain('<section class="hf-card" aria-labelledby="scheidsrechters-in-nederland">')
  })

  it('says of how many matches it misses the visitors, and counts a match without an audience as known', async () => {
    const played = matches.filter((match) => match.status === 'played')
    const withCrowds = (crowds: (null | number)[]) =>
      vi
        .mocked(getAllMatches)
        .mockResolvedValue(
          played.map((match, index) => ({ ...match, attendance: crowds[index] === undefined ? 100 : crowds[index] })),
        )

    withCrowds([30_000, 0, null])

    expect(cardOf(await render(), 'toeschouwers')).toContain(
      `Van 1 van de ${played.length} wedstrijden kennen we het aantal toeschouwers niet.`,
    )

    withCrowds([30_000, 0])

    expect(cardOf(await render(), 'toeschouwers')).not.toContain('kennen we')
  })

  it('follows the choice of competition, and keeps it in the picker and the switch', async () => {
    const html = await render({ competitie: 'beker' })

    expect(keyFiguresOf(html)).toEqual([
      '1 scheidsrechter, in de Beker sinds 2001/02',
      '25.000 toeschouwers, gemiddeld thuis in de Beker sinds 2001/02',
      '25.000 het meest thuis, tegen Voorbeeld United, in de Beker sinds 2001/02',
    ])
    expect(html).toMatch(/<input[^>]*name="competitie"[^>]*value="beker"/)
    expect(html).toContain('href="/wedstrijden/rondom/alle?competitie=eredivisie"')
  })

  it('shows the first 20 places of the referees, with the number of the page whatever the choice', async () => {
    const link = 'href="/wedstrijden/rondom/scheidsrechters/nederland"'
    // Each referee has one match less than the one before, so the places differ.
    const under = (count: number) =>
      Array.from({ length: count }, (_, place) =>
        Array.from({ length: count - place }, (_, index) => ({
          ...older[0]!,
          matchDate: `2001-09-${String(index + 1).padStart(2, '0')}`,
          referee: `Fluiter ${place + 1}`,
        })),
      ).flat()

    vi.mocked(getAllMatches).mockResolvedValue(under(20))

    expect(cardOf(await render(), 'scheidsrechters-in-nederland')).not.toContain(link)

    const cup = { ...older[0]!, competition: 'KNVB Beker' as const, referee: 'Beker Fluit' }
    vi.mocked(getAllMatches).mockResolvedValue([...under(25), cup])

    for (const query of [{}, { competitie: 'eredivisie' }, { competitie: 'beker' }] as Record<string, string>[]) {
      const card = cardOf(await render(query), 'scheidsrechters-in-nederland')

      expect(card).toContain(link)
      expect(textOf(card)).toContain('Alle 26 scheidsrechters in Nederland')
    }

    expect(cardOf(await render(), 'scheidsrechters-in-nederland').match(/<th scope="row">/g)).toHaveLength(20)
  })

  it('has no second column without a referee', async () => {
    vi.mocked(getAllMatches).mockResolvedValue(
      matches.map((match) => ({ ...match, referee: null, refereeFamilyName: null })),
    )

    const html = await render()

    expect(html).not.toContain('id="scheidsrechters-in-nederland"')
    expect(html).not.toContain('aria-label="De scheidsrechters in Nederland"')
    expect(keyFiguresOf(html)).toHaveLength(2)
  })

  it('credits Wikipedia', async () => {
    expect(await render()).toContain('Wikipedia')
  })

  it('has a sentence in place of the figures and the cards without any data', async () => {
    vi.mocked(getAllMatches).mockResolvedValue(bareMatches)

    const html = await render()

    expect(html).toContain('We hebben nog geen toeschouwers of scheidsrechters.')
    expect(html).not.toContain('<h2')
    expect(html).not.toContain('Kerngetallen')
  })

  it.each([{ competitie: 'onzin' }, { competitie: ['beker', 'beker'] }])(
    'is "niet gevonden" for the choice %o',
    async (searchParams) => {
      await expect(render(searchParams)).rejects.toMatchObject({ digest: expect.stringContaining('404') })
    },
  )

  it('shows the error page when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getAllMatches).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/rondom/alle"')
    expect(error).toHaveBeenCalledWith('Could not read the matches of all seasons for /wedstrijden/rondom/alle: down')
  })

  it('has a title and a description of its own', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Rondom sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/rondom/alle')
    expect(metadata.description).toContain('sinds 1990/91')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })
})
