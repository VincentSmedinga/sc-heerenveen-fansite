import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { ReportFigures } from '#src/report-figures'

import { ratingFigures, type RatingFigures } from '#src/fans/season-ratings'
import { getMatchData, getMatchSeasons, getReportSeasons } from '#src/matches'
import { getReportAddresses } from '#src/report-data'
import { getSeasonLineUps } from '#src/season-pitch-data'
import { getSeasonReportFigures } from '#src/season-report-figures'
import { matchData } from '#src/test-matches'
import { figuresData, noReports, reportPlayer } from '#src/test-report-figures'
import { lineUps } from '#src/test-season-line-ups'
import { withoutIcons } from '#src/without-icons'

import CurrentPlayerPlayingTimePage, { generateMetadata } from './page'

// Only the queries are replaced: the page, its counting and its cards are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
  getReportSeasons: vi.fn(),
}))
vi.mock('#src/report-data', () => ({ getReportAddresses: vi.fn() }))
vi.mock('#src/season-pitch-data', () => ({ getSeasonLineUps: vi.fn() }))
vi.mock('#src/season-report-figures', () => ({ getSeasonReportFigures: vi.fn(), seasonHasReports: vi.fn() }))
vi.mock('#src/fans/season-ratings', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ratingFigures: vi.fn(),
}))

// The afternoon of Friday 23 October 2026 in the Netherlands, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

// The season before its first match: only a programme.
const programme: PublicMatch[] = [
  { ...matchData.matches[0]!, goalsAgainst: null, goalsFor: null, matchDate: '2026-10-31', status: 'scheduled' },
]

const render = async (searchParams: Record<string, string> = {}) =>
  withoutIcons(
    renderToStaticMarkup(await CurrentPlayerPlayingTimePage({ searchParams: Promise.resolve(searchParams) })),
  )

/** The key figures as a screen reader reads them: the number, its name and the note. */
const figuresOf = (html: string) =>
  [...html.matchAll(/<li class="hf-card hf-key-figure"[^>]*>(.*?)<\/li>/gs)].map(([, item]) =>
    item!
      .replaceAll(/<[^>]*>/g, ' ')
      .replaceAll(/\s+/g, ' ')
      .replaceAll(' ,', ',')
      .trim(),
  )

/** The ids of the headings of level 2, which are the cards, in the order of the page. */
const cardsOf = (html: string) => [...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id)

/** The text of a card, from its heading to the next card, without the markup. */
const cardText = (html: string, id: string) => {
  const start = html.indexOf(`aria-labelledby="${id}"`)
  const next = html.indexOf('aria-labelledby=', start + 1)

  return html
    .slice(start, next === -1 ? undefined : next)
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
}

const rating = (season: string, playerId: number, name: string, average: number) => ({
  counting: 9,
  name,
  old: season < '2007/08',
  playerId,
  ratings: 200,
  season,
  total: average * 200,
})
const ratings: RatingFigures = {
  figures: [rating('2026/27', 1, 'Speler A', 7.25), rating('2005/06', 2, 'Speler D', 6.9)],
  oldRatings: [],
  overSeasons: new Set(),
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockResolvedValue({ ...matchData, season: '2026/27' })
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2024/25'])
  vi.mocked(getReportSeasons).mockReset()
  vi.mocked(getReportSeasons).mockResolvedValue(['1990/91', '1991/92', '2005/06', '2026/27'])
  vi.mocked(getSeasonReportFigures).mockReset()
  vi.mocked(getSeasonReportFigures).mockResolvedValue(figuresData)
  vi.mocked(getReportAddresses).mockReset()
  vi.mocked(getReportAddresses).mockResolvedValue(new Map())
  vi.mocked(getSeasonLineUps).mockReset()
  vi.mocked(getSeasonLineUps).mockResolvedValue({ matches: [], names: new Map() })
  vi.mocked(ratingFigures).mockReset()
  vi.mocked(ratingFigures).mockResolvedValue(ratings)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /spelers/speeltijd', () => {
  it('has the heading as the only h1, then a card of level 2 for each part in the order of the design, and no bar of links', async () => {
    const html = await render()

    expect(html.match(/<h1[^>]*>.*?<\/h1>/g)).toEqual(['<h1 class="hf-heading-1">Speeltijd</h1>'])
    // The wide column has Alle spelers and Cijfers van de fans, the side column the lists, with
    // Kaarten and Doelmannen after Invallers die scoorden and then the three cards of the whole
    // matches and the substitutions.
    expect(cardsOf(html)).toEqual([
      'alle-spelers',
      'cijfers-van-supporters',
      'minuten',
      'minuten-per-doelpunt',
      'assists',
      'invallers-die-scoorden',
      'kaarten',
      'doelmannen',
      'negentig-minuten',
      'starters',
      'finishers',
    ])
    expect(html).not.toContain('Op deze pagina')
    expect(html).not.toContain('hf-page-shortcuts-link')
  })

  it('has Wie stond waar? above Alle spelers, with the pitch, the legend and the table behind a fold', async () => {
    vi.mocked(getSeasonLineUps).mockResolvedValue(lineUps(6))

    const html = await render()
    const card = cardText(html, 'wie-stond-waar')

    expect(cardsOf(html).slice(0, 2)).toEqual(['wie-stond-waar', 'alle-spelers'])
    expect(getSeasonLineUps).toHaveBeenCalledWith('2026/27')
    expect(card).toContain('2026/27: 6 wedstrijden in de Eredivisie.')
    expect(card).toContain('Linksbuiten: Voor Speler8, 4 van 6 wedstrijden, 67%. Ook Voor Speler12, 2 van 6, 33%')
    expect(card).toContain('Alle spelers per plek')
    // The image of the card has the pitch and the legend, not the fold.
    expect(html).toMatch(/<details[^>]*data-hf-card-share-skip/)
    expect(html).toContain('Wie er per plek begon, 6 wedstrijden')
  })

  it('has only the line and the reason on the card for a choice with fewer than five line-ups', async () => {
    const all = lineUps(6)
    const cup = lineUps(2, 'KNVB Beker').matches.map((match) => ({ ...match, id: match.id + 100 }))

    vi.mocked(getSeasonLineUps).mockResolvedValue({ ...all, matches: [...all.matches, ...cup] })
    vi.mocked(getMatchData).mockResolvedValue({
      ...matchData,
      matches: [...matchData.matches, { ...matchData.matches[0]!, competition: 'KNVB Beker', round: 'Eerste ronde' }],
      season: '2026/27',
    })

    const card = cardText(await render({ competitie: 'beker' }), 'wie-stond-waar')

    expect(card).toContain(
      '2026/27, Beker: 2 wedstrijden. Voor percentages zijn dit er te weinig. Vanaf 5 wedstrijden zie je wie waar stond.',
    )
    expect(card).not.toContain('Opstelling sc Heerenveen')
  })

  it('has no card Wie stond waar? for a season with fewer than five line-ups', async () => {
    vi.mocked(getSeasonLineUps).mockResolvedValue(lineUps(4))

    expect(cardsOf(await render())).not.toContain('wie-stond-waar')
  })

  it('leaves the card Wie stond waar? out, and keeps the page, when the line-ups could not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getSeasonLineUps).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(cardsOf(html)).toContain('alle-spelers')
    expect(cardsOf(html)).not.toContain('wie-stond-waar')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the line-ups'))
  })

  describe('the card Invallers die scoorden', () => {
    const scored = (minute: number) => ({ minute, ours: true, penalty: false, scored: true, stoppageMinutes: null })
    const inMatch = (round: string, cameOn: number, ...minutes: number[]) => ({
      cameOn: { minute: cameOn, stoppageMinutes: null },
      competition: 'Eredivisie' as const,
      goals: minutes.map(scored),
      round,
    })
    // Bank and Vos each scored twice after coming on: they share the first place.
    const figures = {
      ...figuresData,
      players: figuresData.players.map((player) =>
        player.name === 'Jan Bank'
          ? { ...player, substituteMatches: [inMatch('Speelronde 7', 46, 60), inMatch('Speelronde 8', 70, 78)] }
          : player.name === 'Sander Vos'
            ? { ...player, substituteGoals: 2, substituteMatches: [inMatch('Speelronde 7', 80, 85, 88)] }
            : player,
      ),
    }
    const card = (html: string) =>
      html.slice(html.indexOf('aria-labelledby="invallers-die-scoorden"'), html.indexOf('aria-labelledby="kaarten"'))
    const panels = (html: string) =>
      [...card(html).matchAll(/<tr class="hf-top-scorers-panel"[^>]*>(.*?)<\/div><\/td><\/tr>/gs)].map(
        ([, panel]) => panel!,
      )
    const words = (html: string) => html.replaceAll(/<[^>]+>|<!-- -->/g, ' ').replaceAll(/\s+/g, ' ')

    beforeEach(() => {
      vi.mocked(getSeasonReportFigures).mockResolvedValue(figures)
      vi.mocked(getReportAddresses).mockResolvedValue(
        new Map([['Eredivisie|Speelronde 7', '/wedstrijden/2026-27/2026-09-20-oud-resultaat']]),
      )
    })

    it('counts the goals of the substitutes under the heading', async () => {
      expect(cardText(await render(), 'invallers-die-scoorden')).toContain('Invallers maakten 4 van de 21 doelpunten.')
    })

    it('gives every player a row of their own on a shared place, without an arrow before JavaScript runs', async () => {
      const html = card(await render())
      const rows = [...html.matchAll(/<th scope="row">(.*?)<\/th>/gs)].map(([, name]) => words(name!).trim())

      expect(rows).toEqual(['Jan Bank', 'Sander Vos'])
      expect(html).toContain('gedeeld 1')
      expect(html).not.toContain('<button')
      expect(panels(await render())).toHaveLength(2)
    })

    it('lists under a player only the matches in which the player scored after coming on, the newest first', async () => {
      const [bank, vos] = panels(await render())

      expect(bank).toContain('aria-label="De wedstrijden waarin Jan Bank als invaller scoorde"')
      expect(bank).toContain('role="list"')
      expect(words(bank!)).toMatch(/Testdorp FC.*Oud Resultaat/u)
      expect(words(vos!)).not.toContain('Testdorp FC')
      expect(bank).toContain('href="/wedstrijden/2026-27/2026-09-20-oud-resultaat"')
    })

    it('says when the player came on, and each goal of the player', async () => {
      const [, vos] = panels(await render())

      expect(words(vos!)).toContain('20 sep 2026')
      expect(words(vos!)).toContain('erin 80’')
      expect(words(vos!)).toContain('ingevallen in minuut 80')
      expect(words(vos!)).toContain('85’')
      expect(words(vos!)).toContain('88’')
    })
  })

  it('has Alle spelers and Cijfers van de fans white in the wide column and the lists soft in the side column', async () => {
    const html = await render()
    const main = html.slice(html.indexOf('style="grid-area:main"'), html.indexOf('style="grid-area:side"'))
    const side = html.slice(html.indexOf('style="grid-area:side"'), html.indexOf('</main>'))

    expect(main).toContain('aria-labelledby="alle-spelers"')
    expect(main).toContain('aria-labelledby="cijfers-van-supporters"')
    expect(side).not.toContain('alle-spelers')
    for (const id of [
      'minuten',
      'assists',
      'invallers-die-scoorden',
      'kaarten',
      'doelmannen',
      'negentig-minuten',
      'starters',
      'finishers',
    ]) {
      expect(side).toMatch(new RegExp(`class="hf-card hf-card-soft[^"]*" aria-labelledby="${id}"`))
    }
  })

  describe('the card Betrokken bij doelpunten (#2289)', () => {
    const scorer = (id: number, family: string, goals: number, assists: number) =>
      reportPlayer(id, `Jan ${family}`, {
        assists,
        goals,
        matches: 10,
        minutes: 900,
        personFamilyName: family,
        personGivenName: 'Jan',
      })
    // 12 goals, 9 of them with an assist: 75%, and 12 of the 14 matches have a report.
    const withAssists: ReportFigures = {
      ...figuresData,
      players: [scorer(1, 'Aal', 6, 0), scorer(2, 'Bok', 3, 3), scorer(3, 'Cel', 3, 6)],
    }
    // 12 goals, 6 with an assist: 50%.
    const fewAssists: ReportFigures = {
      ...figuresData,
      players: [scorer(1, 'Aal', 6, 0), scorer(2, 'Bok', 3, 3), scorer(3, 'Cel', 3, 0)],
    }

    it('is there after Assists, with the goals, the assists and the bold total, when the season has the assists', async () => {
      vi.mocked(getSeasonReportFigures).mockResolvedValue(withAssists)

      const html = await render()
      const card = cardText(html, 'betrokken')

      expect(cardsOf(html).slice(2, 6)).toEqual(['minuten', 'minuten-per-doelpunt', 'assists', 'betrokken'])
      expect(card).toContain('Betrokken bij doelpunten')
      expect(card).toContain('3 spelers waren bij een doelpunt betrokken')
      expect(card).toContain('Een doelpunt telt voor wie scoorde en een assist voor wie hem gaf')
      expect(html).toMatch(/aria-labelledby="betrokken"[^]*?>doelpunten<[^]*?>assists<[^]*?>totaal</)
      // Cel has 9 in all, then Bok and Aal with 6 each, Aal first with the most goals.
      expect(card.indexOf('Cel')).toBeLessThan(card.indexOf('Aal'))
      expect(card.indexOf('Aal')).toBeLessThan(card.indexOf('Bok'))
    })

    it('is not there when the season has too few assists', async () => {
      vi.mocked(getSeasonReportFigures).mockResolvedValue(fewAssists)

      expect(cardsOf(await render())).not.toContain('betrokken')
    })

    it('is not there in the made-up season, which has only eight goals', async () => {
      expect(cardsOf(await render())).not.toContain('betrokken')
    })

    it('follows the choice of competition and not the other way round: the season decides', async () => {
      // The whole season has the assists, the league alone has none and no goal.
      vi.mocked(getSeasonReportFigures).mockImplementation((_season, competition) =>
        Promise.resolve(competition === 'all' ? withAssists : { ...withAssists, players: [] }),
      )

      const html = await render({ competitie: 'eredivisie' })

      expect(getSeasonReportFigures).toHaveBeenCalledWith('2026/27', 'all')
      expect(cardText(html, 'betrokken')).toContain('Er is nog geen doelpunt of assist in de verslagen.')
    })

    it('is not there for a league choice when the whole season has too few assists', async () => {
      vi.mocked(getSeasonReportFigures).mockImplementation((_season, competition) =>
        Promise.resolve(competition === 'all' ? fewAssists : withAssists),
      )

      expect(cardsOf(await render({ competitie: 'eredivisie' }))).not.toContain('betrokken')
    })
  })

  describe('the card Minuten per doelpunt (#2292)', () => {
    const scorer = (id: number, family: string, goals: number, minutes: number) =>
      reportPlayer(id, `Jan ${family}`, {
        goals,
        matches: 10,
        minutes,
        personFamilyName: family,
        personGivenName: 'Jan',
      })
    const players = [scorer(1, 'Aal', 4, 347), scorer(2, 'Bok', 3, 540), scorer(3, 'Cel', 2, 90)]

    it('is there after Minuten and before Assists, with one column, the lowest first, and what it counts', async () => {
      vi.mocked(getSeasonReportFigures).mockResolvedValue({ ...figuresData, goalsFor: 12, players })

      const html = await render()
      const card = cardText(html, 'minuten-per-doelpunt')

      expect(cardsOf(html).slice(2, 5)).toEqual(['minuten', 'minuten-per-doelpunt', 'assists'])
      expect(card).toContain('Minuten per doelpunt')
      expect(card).toContain('2 spelers maakten minstens 3 doelpunten')
      expect(card.indexOf('Aal')).toBeLessThan(card.indexOf('Bok'))
      expect(card).not.toContain('Cel')
      expect(card).toMatch(/Aal 87/)
      expect(card).toMatch(/Bok 180/)
      // The made-up players have 9 goals and the made-up matches 4: the line repeats both.
      expect(card).toContain('Telt 9 van de 4 doelpunten, uit 12 van de 14 wedstrijden.')
      expect(html).toMatch(/aria-labelledby="minuten-per-doelpunt"[^]*?>minuten per doelpunt</)
      expect(
        html.slice(html.indexOf('aria-labelledby="minuten-per-doelpunt"'), html.indexOf('aria-labelledby="assists"')),
      ).not.toContain('hf-bar"')
    })

    it('reads the reports of the choice of competition, for the goals, the matches and the threshold', async () => {
      vi.mocked(getSeasonReportFigures).mockResolvedValue({ ...figuresData, players })

      await render({ competitie: 'eredivisie' })

      expect(getSeasonReportFigures).toHaveBeenCalledWith('2026/27', 'league')
    })

    it('has its sentence when nobody has 3 goals, and no card when the reports cover less than half', async () => {
      vi.mocked(getSeasonReportFigures).mockResolvedValue({ ...figuresData, players: [scorer(3, 'Cel', 2, 90)] })

      expect(cardText(await render(), 'minuten-per-doelpunt')).toContain(
        'Nog niemand maakte 3 doelpunten in de verslagen.',
      )

      vi.mocked(getSeasonReportFigures).mockResolvedValue({ ...figuresData, known: 6, played: 14, players })

      expect(cardsOf(await render())).not.toContain('minuten-per-doelpunt')

      vi.mocked(getSeasonReportFigures).mockResolvedValue({ ...figuresData, known: 7, played: 14, players })

      expect(cardsOf(await render())).toContain('minuten-per-doelpunt')
    })
  })

  it('has the four key figures of the reports of the choice, and says how many of the played matches have one', async () => {
    expect(figuresOf(await render())).toEqual([
      '5 spelers in de verslagen, in alle competities',
      '10 doelpunten met een assist, in alle competities',
      '7 kaarten: 5 geel, 2 rood, in alle competities',
      '12 van 14 wedstrijden met een verslag, in alle competities',
    ])
  })

  it('names the choice of competition in the key figures and asks the figures of that choice', async () => {
    const html = await render({ competitie: 'eredivisie' })

    expect(figuresOf(html)[0]).toMatch(/in de Eredivisie$/)
    expect(getSeasonReportFigures).toHaveBeenCalledWith('2026/27', 'league')
  })

  it('says under the key figures which seasons have line-ups, from the data, and that some are in part', async () => {
    expect(await render()).toContain(
      'Opstellingen kennen we van 1990/91 tot en met 1991/92, in 2005/06 en vanaf 2026/27. Van sommige seizoenen kennen we maar een deel van de wedstrijden.',
    )
  })

  it('leaves the line out, and keeps the page, when the seasons with reports could not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getReportSeasons).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).not.toContain('Opstellingen kennen we')
    expect(cardsOf(html)).toContain('alle-spelers')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the seasons with reports'))
  })

  it('says on every card of a season that is partly covered from how many matches it comes', async () => {
    const html = await render()

    for (const id of [
      'alle-spelers',
      'minuten',
      'assists',
      'invallers-die-scoorden',
      'kaarten',
      'doelmannen',
      'negentig-minuten',
    ]) {
      expect(cardText(html, id)).toContain('Van 2 van de 14 wedstrijden kennen we')
    }
    expect(cardText(html, 'kaarten')).toContain('Van 2 van de 14 wedstrijden kennen we de kaarten niet.')
    expect(cardText(html, 'doelmannen')).toContain('Van 2 van de 14 wedstrijden kennen we de doelmannen niet.')
  })

  it('has the card Doelmannen with a row for each goalkeeper, also the one on the bench, the most minutes first', async () => {
    const html = await render({ competitie: 'eredivisie' })
    const card = html.slice(
      html.indexOf('aria-labelledby="doelmannen"'),
      html.indexOf('aria-labelledby="negentig-minuten"'),
    )

    expect(card).toMatch(/<h2 class="hf-heading-2[^"]*" id="doelmannen">/)
    expect(card).toContain(
      '<caption class="hf-visually-hidden">De doelmannen van sc Heerenveen in het seizoen 2026/27, in de Eredivisie, met hun wedstrijden, minuten en keren de nul gehouden</caption>',
    )
    // The columns are named for a screen reader by the words of tableColumns.
    expect(
      [...card.matchAll(/<th[^>]*scope="col"[^>]*>(.*?)<\/th>/gs)].map(([, cell]) => cell!.replaceAll(/<[^>]*>/g, '')),
    ).toEqual(['Doelman', 'gespeeld', 'minuten', 'nul'])
    // On the narrowest screens the matches go behind Toon meer, so the table fits on 320 px.
    expect(card).toContain('hf-data-table-more')
    expect(card).toMatch(/<th class="[^"]*hf-more-narrowest"[^>]*>.*?gespeeld.*?<\/th>/s)
    const rows = [...card.matchAll(/<tr>(.*?)<\/tr>/gs)]
      .slice(1)
      .map(([, row]) =>
        [...row!.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)].map(([, cell]) => cell!.replaceAll(/<[^>]*>/g, '')),
      )
    expect(rows).toEqual([
      ['Pim Mees', '10', '900', '4'],
      ['Kees Reserve', '0', '0', '0'],
    ])
    expect(cardText(html, 'doelmannen')).toContain('2 doelmannen staan in de verslagen')
    expect(html).toContain('class="hf-card hf-card-soft hf-card-shareable" aria-labelledby="doelmannen"')
  })

  it('says on the card Doelmannen that no goalkeeper is in the reports yet, without a table or an image', async () => {
    vi.mocked(getSeasonReportFigures).mockResolvedValue({
      ...figuresData,
      players: figuresData.players.map((player) => ({ ...player, personLine: null })),
    })
    const html = await render()

    expect(cardText(html, 'doelmannen')).toContain('Nog geen doelman in de verslagen.')
    expect(html).toContain('class="hf-card hf-card-soft" aria-labelledby="doelmannen"')
    expect(
      html.slice(html.indexOf('aria-labelledby="doelmannen"'), html.indexOf('aria-labelledby="negentig-minuten"')),
    ).not.toContain('<table')
  })

  it('has the card Kaarten with the yellow and the red of each player, a yellow-red card as one of each, and the sentence that says so', async () => {
    const html = await render({ competitie: 'eredivisie' })
    const card = html.slice(html.indexOf('aria-labelledby="kaarten"'), html.indexOf('aria-labelledby="doelmannen"'))

    expect(card).toMatch(/<h2 class="hf-heading-2[^"]*" id="kaarten">/)
    expect(card).toContain(
      '<caption class="hf-visually-hidden">De top 5 van de spelers met de meeste kaarten bij sc Heerenveen in het seizoen 2026/27, in de Eredivisie</caption>',
    )
    // Vos has a yellow, a yellow-red and a red card: two of each, four in all, so he is above
    // Oyen with his three yellow cards. A shared place is in the tests of rankedPlaces.
    const rows = [...card.matchAll(/<tr>(.*?)<\/tr>/gs)]
      .slice(1)
      .map(([, row]) =>
        [...row!.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)].map(([, cell]) => cell!.replaceAll(/<[^>]*>/g, '')),
      )
    expect(rows).toEqual([
      ['1', 'Sander Vos', '2', '2'],
      ['2', 'Luca Oyen', '3', '0'],
    ])
    expect(cardText(html, 'kaarten')).toContain('2 spelers kregen een kaart')
    expect(cardText(html, 'kaarten')).toContain('Een geel-rode kaart telt als een gele en een rode.')
    expect(card).toContain('hf-card-shareable')
  })

  it('has the season picker without "Alle seizoenen", which asks /spelers/speeltijd/kies, and the switch of the competition', async () => {
    const html = await render()

    expect(html).toContain('aria-label="Seizoen kiezen"')
    expect(html).toMatch(/<form [^>]*action="\/spelers\/speeltijd\/kies"/)
    expect(html).toContain('<option value="2025-26">2025/26</option>')
    expect(html).not.toContain('Alle seizoenen')
    expect(html).toContain('aria-label="Welke wedstrijden"')
    expect(html).toContain('href="/spelers/speeltijd?competitie=eredivisie"')
  })

  it('has the card Cijfers van de fans with the sentence that it counts all matches, under the table', async () => {
    for (const query of [{}, { competitie: 'eredivisie' }]) {
      const card = cardText(await render(query), 'cijfers-van-supporters')

      expect(card).toContain('Telt alle wedstrijden, ook als je Eredivisie of Beker kiest.')
      expect(card.indexOf('Telt alle wedstrijden')).toBeGreaterThan(card.indexOf('Speler A'))
      expect(card).toContain('Speler A')
      expect(card).not.toContain('Speler D')
    }
  })

  it('says there are no ratings yet in the running season', async () => {
    vi.mocked(ratingFigures).mockResolvedValue({ ...ratings, figures: [] })

    expect(cardText(await render(), 'cijfers-van-supporters')).toContain('Dit seizoen zijn er nog geen cijfers.')
  })

  it('leaves the card Cijfers van de fans out, and keeps the page, when the ratings could not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(ratingFigures).mockRejectedValue(new Error('down'))

    expect(cardsOf(await render())).not.toContain('cijfers-van-supporters')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the ratings of supporters'))
  })

  it('has the sentence and two ways on, which say where they go, for a season without a report', async () => {
    vi.mocked(getSeasonReportFigures).mockResolvedValue(noReports)
    vi.mocked(getReportSeasons).mockResolvedValue(['1990/91', '2005/06'])

    const html = await render({ competitie: 'beker' })

    expect(html).toContain('Van 2026/27 hebben we geen opstellingen, minuten of assists.')
    expect(html).toContain('<a href="/spelers/doelpunten?competitie=beker">Doelpunten van 2026/27</a>')
    expect(html).toContain('href="/spelers/speeltijd/2005-06?competitie=beker"')
    expect(html).toContain('Speeltijd van 2005/06')
    // The heading and the choices stay, the figures and the cards go.
    expect(html).toContain('<h1 class="hf-heading-1">Speeltijd</h1>')
    expect(html).toContain('aria-label="Seizoen kiezen"')
    expect(html).not.toContain('Kerngetallen')
    expect(html).not.toContain('<h2')
  })

  it('has only the link to Doelpunten for a season without a report when no season has line-ups', async () => {
    vi.mocked(getSeasonReportFigures).mockResolvedValue(noReports)
    vi.mocked(getReportSeasons).mockResolvedValue([])

    const html = await render()

    expect(html).toContain('Doelpunten van 2026/27')
    expect(html).not.toContain('Speeltijd van')
  })

  it('has the heading, the choices, the sentence and a link to the season before it before the first match of the season', async () => {
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, matches: programme, season: '2026/27' })

    const html = await render({ competitie: 'beker' })

    expect(html).toContain('Van 2026/27 is nog geen wedstrijd gespeeld.')
    expect(html).toContain('href="/spelers/speeltijd/2025-26?competitie=beker"')
    expect(html).toContain('Speeltijd van 2025/26')
    // There is no page for all seasons to link to.
    expect(html).not.toContain('van alle seizoenen')
    expect(html).not.toContain('<h2')
    expect(getSeasonReportFigures).not.toHaveBeenCalled()
  })

  it('names the theme and the current season in the title, with its own address as the canonical one', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Speeltijd 2026/27')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/speeltijd')
    expect(metadata.description).toContain('minuten')
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
  })

  it('is the page "niet gevonden" for a choice of competition that is not known', async () => {
    await expect(render({ competitie: 'onzin' })).rejects.toMatchObject({ digest: expect.stringContaining('404') })
  })

  it('shows the error page in the HTML, and logs the reason, when the matches cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getMatchSeasons).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/spelers/speeltijd"')
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('Could not read the matches and the table for /spelers/speeltijd'),
    )
    expect(await generateMetadata()).toEqual({ robots: { index: false }, title: 'Er ging iets mis' })
  })

  it('shows the error page when the figures of the reports cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getSeasonReportFigures).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the match reports'))
  })
})
