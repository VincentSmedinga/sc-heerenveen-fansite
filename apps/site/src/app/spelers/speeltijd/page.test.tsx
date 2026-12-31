import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Shortcuts from '#src/app/@shortcuts/spelers/speeltijd/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { ratingFigures, type RatingFigures } from '#src/fans/season-ratings'
import { getMatchData, getMatchSeasons, getRecordSeasons } from '#src/matches'
import { loadSeasonRoster } from '#src/players-without-matches-data'
import { getRecordAddresses } from '#src/record-data'
import { getSeasonLineUps } from '#src/season-pitch-data'
import { getSeasonRecordFigures } from '#src/season-record-figures'
import { matchData } from '#src/test-matches'
import { figuresData, noRecords, onlyCardFigures } from '#src/test-record-figures'
import { lineUps } from '#src/test-season-line-ups'
import { withoutIcons } from '#src/without-icons'

import CurrentPlayerPlayingTimePage, { generateMetadata } from './page'

// Only the queries are replaced: the page, its counting and its cards are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getMatchData: vi.fn(),
  getMatchSeasons: vi.fn(),
  getRecordSeasons: vi.fn(),
}))
vi.mock('#src/record-data', () => ({ getRecordAddresses: vi.fn() }))
vi.mock('#src/season-pitch-data', () => ({ getSeasonLineUps: vi.fn() }))
vi.mock('#src/players-without-matches-data', () => ({ loadSeasonRoster: vi.fn() }))
vi.mock('#src/season-record-figures', () => ({ getSeasonRecordFigures: vi.fn(), seasonHasRecords: vi.fn() }))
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
  vi.mocked(getRecordSeasons).mockReset()
  vi.mocked(getRecordSeasons).mockResolvedValue(['1990/91', '1991/92', '2005/06', '2026/27'])
  vi.mocked(getSeasonRecordFigures).mockReset()
  vi.mocked(getSeasonRecordFigures).mockResolvedValue(figuresData)
  vi.mocked(loadSeasonRoster).mockReset()
  vi.mocked(loadSeasonRoster).mockResolvedValue({ completeness: undefined, players: [] })
  vi.mocked(getRecordAddresses).mockReset()
  vi.mocked(getRecordAddresses).mockResolvedValue(new Map())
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
    // The wide column has Speeltijd per speler and Cijfers van de fans, the side column the
    // lists, with Doelmannen and Kaarten after Minuten, then the three cards of the whole
    // matches and the substitutions. Assists, Betrokken bij doelpunten, Invallers die scoorden
    // and Minuten per doelpunt are on Doelpunten (#2311).
    expect(cardsOf(html)).toEqual([
      'speeltijd-per-speler',
      'cijfers-van-supporters',
      'minuten',
      'doelmannen',
      'kaarten',
      'negentig-minuten',
      'starters',
      'finishers',
    ])
    expect(html).toContain('aria-label="De speeltijd per speler en de cijfers van de fans"')
    expect(html).not.toContain('Op deze pagina')
    expect(html).not.toContain('hf-page-shortcuts-link')
  })

  it('has none of the four cards of the goals, in any season: they are on Doelpunten, and the page reads the records of the choice, and of the whole season for who did not play', async () => {
    const html = await render({ competitie: 'eredivisie' })

    for (const id of ['assists', 'betrokken', 'invallers-die-scoorden', 'minuten-per-doelpunt']) {
      expect(html).not.toContain(`aria-labelledby="${id}"`)
    }
    expect(vi.mocked(getSeasonRecordFigures).mock.calls).toEqual([
      ['2026/27', 'league'],
      ['2026/27', 'all'],
    ])
    expect(html).toContain('aria-label="De minuten, doelmannen, kaarten en wissels"')
  })

  it('has Basisspelers per positie below Speeltijd per speler, with the pitch, the legend and the contenders behind a fold', async () => {
    vi.mocked(getSeasonLineUps).mockResolvedValue(lineUps(6))

    const html = await render()
    const card = cardText(html, 'basisspelers-per-positie')

    expect(cardsOf(html).slice(0, 3)).toEqual([
      'speeltijd-per-speler',
      'basisspelers-per-positie',
      'cijfers-van-supporters',
    ])
    expect(html).toContain(
      'aria-label="De speeltijd per speler, de basisspelers per positie en de cijfers van de fans"',
    )
    expect(getSeasonLineUps).toHaveBeenCalledWith('2026/27')
    expect(card).toContain('2026/27: 6 wedstrijden in de Eredivisie.')
    expect(card).toContain('Linksbuiten: Voor Speler8, 4 van 6 wedstrijden, 67%. Ook Voor Speler12, 2 van 6, 33%')
    expect(card).toContain('Concurrenten')
    expect(card).toContain('Hoe vaak ieder op die plek begon.')
    // The image of the card has the pitch and the legend, not the fold.
    expect(html).toMatch(/<details[^>]*data-hf-card-share-skip/)
    expect(card).toContain('Vast op hun plek')
  })

  it('has no fold on the card when every place has a player who began 75% or more', async () => {
    const all = lineUps(6)
    const [first] = all.matches

    vi.mocked(getSeasonLineUps).mockResolvedValue({
      ...all,
      matches: all.matches.map((match) => ({ ...match, players: first!.players })),
    })

    const card = cardText(await render(), 'basisspelers-per-positie')

    expect(card).toContain('Spits: Voor Speler11, 6 van 6 wedstrijden')
    expect(card).not.toContain('Concurrenten')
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

    const card = cardText(await render({ competitie: 'beker' }), 'basisspelers-per-positie')

    expect(card).toContain(
      '2026/27, Beker: 2 wedstrijden. Voor percentages zijn dit er te weinig. Vanaf 5 wedstrijden zie je wie waar stond.',
    )
    expect(card).not.toContain('Opstelling sc Heerenveen')
  })

  it('has no card Basisspelers per positie for a season with fewer than five line-ups', async () => {
    vi.mocked(getSeasonLineUps).mockResolvedValue(lineUps(4))

    expect(cardsOf(await render())).not.toContain('basisspelers-per-positie')
  })

  it('leaves the card Basisspelers per positie out, and keeps the page, when the line-ups could not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getSeasonLineUps).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(cardsOf(html)).toContain('speeltijd-per-speler')
    expect(cardsOf(html)).not.toContain('basisspelers-per-positie')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the line-ups'))
  })

  it('has Speeltijd per speler and Cijfers van de fans white in the wide column and the lists soft in the side column', async () => {
    const html = await render()
    const main = html.slice(html.indexOf('style="grid-area:main"'), html.indexOf('style="grid-area:side"'))
    const side = html.slice(html.indexOf('style="grid-area:side"'), html.indexOf('</main>'))

    expect(main).toContain('aria-labelledby="speeltijd-per-speler"')
    expect(main).toContain('aria-labelledby="cijfers-van-supporters"')
    expect(side).not.toContain('aria-labelledby="speeltijd-per-speler"')
    for (const id of ['minuten', 'kaarten', 'doelmannen', 'negentig-minuten', 'starters', 'finishers']) {
      expect(side).toMatch(new RegExp(`class="hf-card hf-card-soft[^"]*" aria-labelledby="${id}"`))
    }
  })

  it('has the four key figures of the records of the choice, and says how many of the played matches have one', async () => {
    expect(figuresOf(await render())).toEqual([
      // With the three who scored in a match without a line-up (#2834).
      '7 spelers gespeeld, in alle competities',
      '4 keer de nul gehouden, in alle competities',
      '7 kaarten: 5 geel, 2 rood, in alle competities',
      '12 van 14 wedstrijden met een opstelling, in alle competities',
    ])
  })

  it('names the choice of competition in the key figures and asks the figures of that choice', async () => {
    const html = await render({ competitie: 'eredivisie' })

    expect(figuresOf(html)[0]).toMatch(/in de Eredivisie$/)
    expect(getSeasonRecordFigures).toHaveBeenCalledWith('2026/27', 'league')
  })

  it('says under the key figures which seasons have line-ups, from the data, and that some are in part', async () => {
    expect(await render()).toContain(
      'Opstellingen kennen we van 1990/91 tot en met 1991/92, in 2005/06 en vanaf 2026/27. Van sommige seizoenen kennen we maar een deel van de wedstrijden.',
    )
  })

  it('leaves the line out, and keeps the page, when the seasons with records could not be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getRecordSeasons).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).not.toContain('Opstellingen kennen we')
    expect(cardsOf(html)).toContain('speeltijd-per-speler')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the seasons with records'))
  })

  it('says on every card of a season that is partly covered from how many matches it comes', async () => {
    const html = await render()

    expect(cardText(html, 'speeltijd-per-speler')).toContain(
      'De andere cijfers komen uit 12 van de 14 wedstrijden, die met een opstelling.',
    )
    for (const id of ['minuten', 'kaarten', 'doelmannen', 'negentig-minuten']) {
      expect(cardText(html, id)).toContain('Van 2 van de 14 wedstrijden kennen we')
    }
    expect(cardText(html, 'kaarten')).toContain('Van 2 van de 14 wedstrijden kennen we de kaarten niet.')
    expect(cardText(html, 'doelmannen')).toContain('Van 2 van de 14 wedstrijden kennen we de doelmannen niet.')
  })

  it('has the card Doelmannen with a row for each goalkeeper, the one on the bench named under the table, the most minutes first', async () => {
    const html = await render({ competitie: 'eredivisie' })
    const card = html.slice(html.indexOf('aria-labelledby="doelmannen"'), html.indexOf('aria-labelledby="kaarten"'))

    expect(card).toMatch(/<h2 class="hf-heading-2[^"]*" id="doelmannen">/)
    expect(card).toContain(
      '<caption class="hf-visually-hidden">De doelmannen van sc Heerenveen in het seizoen 2026/27, in de Eredivisie, met hun wedstrijden, minuten en keren de nul gehouden</caption>',
    )
    // The columns are named for a screen reader by the words of tableColumns.
    expect(
      [...card.matchAll(/<th[^>]*scope="col"[^>]*>(.*?)<\/th>/gs)].map(([, cell]) => cell!.replaceAll(/<[^>]*>/g, '')),
    ).toEqual(['Doelman', 'gespeeld', 'minuten', 'de nul'])
    // On the narrowest screens the matches go behind Toon meer, so the table fits on 320 px.
    expect(card).toContain('hf-data-table-more')
    expect(card).toMatch(/<th class="[^"]*hf-more-narrowest"[^>]*>.*?gespeeld.*?<\/th>/s)
    const rows = [...card.matchAll(/<tr>(.*?)<\/tr>/gs)]
      .slice(1)
      .map(([, row]) =>
        [...row!.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)].map(([, cell]) => cell!.replaceAll(/<[^>]*>/g, '')),
      )
    expect(rows).toEqual([['Pim Mees', '10', '900', '4']])
    expect(cardText(html, 'doelmannen')).not.toContain('staan in de wedstrijdgegevens')
    expect(cardText(html, 'doelmannen')).toContain(
      'Van deze spelers kennen we nog geen wedstrijden in de Eredivisie: Kees Reserve .',
    )
    expect(card.indexOf('</table>')).toBeLessThan(card.indexOf('Van deze spelers'))
    expect(card.indexOf('Van deze spelers')).toBeLessThan(card.indexOf('kennen we de doelmannen niet'))
    expect(html).toContain('class="hf-card hf-card-soft hf-card-shareable" aria-labelledby="doelmannen"')
  })

  it('names who did not play under Speeltijd per speler, with the squad, and not in the table', async () => {
    vi.mocked(loadSeasonRoster).mockResolvedValue({
      completeness: { bestSource: 'selectie', level: 'compleet', markedComplete: false },
      players: [
        {
          id: 9,
          name: 'Joost van Aken',
          personFamilyName: 'Aken',
          personFamilyNamePrefix: 'van',
          personGivenName: 'Joost',
          personSlug: 'joost-van-aken',
          position: 'verdediger',
          scored: false,
          source: 'selectie',
          tookPart: true,
        },
      ],
    })
    const html = await render()
    const card = html.slice(
      html.indexOf('aria-labelledby="speeltijd-per-speler"'),
      html.indexOf('aria-labelledby="minuten"'),
    )

    expect(card).not.toContain('staan in de wedstrijdgegevens')
    expect(card).toContain('href="/spelers/joost-van-aken"')
    expect(cardText(html, 'speeltijd-per-speler')).toContain(
      'Van deze spelers kennen we nog geen wedstrijden: Joost van Aken en Kees Reserve .',
    )
  })

  it('says on the card Doelmannen that no goalkeeper is in the records yet, without a table or an image', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue({
      ...figuresData,
      players: figuresData.players.map((player) => ({ ...player, personLine: null })),
    })
    const html = await render()

    expect(cardText(html, 'doelmannen')).toContain('Nog geen doelman in de wedstrijdgegevens.')
    expect(html).toContain('class="hf-card hf-card-soft" aria-labelledby="doelmannen"')
    expect(
      html.slice(html.indexOf('aria-labelledby="doelmannen"'), html.indexOf('aria-labelledby="kaarten"')),
    ).not.toContain('<table')
  })

  it('has the card Kaarten with the yellow and the red of each player, a yellow-red card as one of each, and the sentence that says so', async () => {
    const html = await render({ competitie: 'eredivisie' })
    const card = html.slice(
      html.indexOf('aria-labelledby="kaarten"'),
      html.indexOf('aria-labelledby="negentig-minuten"'),
    )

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
    expect(cardText(html, 'kaarten')).toContain('Twee keer geel in een wedstrijd telt als 1 gele en 1 rode kaart.')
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

      expect(card).toContain('Alle competities, ook bij een andere keuze')
      expect(card.indexOf('Alle competities, ook bij')).toBeGreaterThan(card.indexOf('Speler A'))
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

  it('has the sentence and two ways on, which say where they go, for a season without a record', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue(noRecords)
    vi.mocked(getRecordSeasons).mockResolvedValue(['1990/91', '2005/06'])

    const html = await render({ competitie: 'beker' })

    expect(html).toContain('Van 2026/27 hebben we geen opstellingen of minuten.')
    expect(html).toContain('<a href="/spelers/doelpunten?competitie=beker">Doelpunten van 2026/27</a>')
    expect(html).toContain('href="/spelers/speeltijd/2005-06?competitie=beker"')
    expect(html).toContain('Speeltijd van 2005/06')
    // The heading and the choices stay, the figures and the cards go.
    expect(html).toContain('<h1 class="hf-heading-1">Speeltijd</h1>')
    expect(html).toContain('aria-label="Seizoen kiezen"')
    expect(html).not.toContain('Kerngetallen')
    expect(html).not.toContain('<h2')
  })

  it('has the cards, their figure and the sentence for a season with only cards (#2730)', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue(onlyCardFigures)

    const html = await render()

    expect(html).toContain('Van 2026/27 hebben we geen opstellingen of minuten.')
    expect(figuresOf(html)[0]).toContain('3 kaarten: 2 geel, 1 rood')
    expect(cardsOf(html)).toContain('kaarten')
    expect(cardsOf(html)).not.toContain('speeltijd-per-speler')
    expect(cardText(html, 'kaarten')).toContain('Niet van elke wedstrijd van dit seizoen kennen we de kaarten.')
    expect(cardText(html, 'kaarten')).not.toContain('ontbreekt')
    expect(html).toContain('sorteer=geel')
    // The page of the season on Wikipedia that the cards come from is credited.
    expect(html).toContain('href="https://nl.wikipedia.org/wiki/Sc_Heerenveen_in_het_seizoen_2026/27_(mannen)"')
  })

  it('says under Speeltijd per speler how two yellow cards count (#2950)', async () => {
    const html = await render()

    expect(cardText(html, 'speeltijd-per-speler')).toContain(
      'Twee keer geel in een wedstrijd telt als 1 gele en 1 rode kaart.',
    )
  })

  it('says on the cards of a season with a part of the records that we may miss some (#2730)', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue({
      ...figuresData,
      unrecorded: { carded: new Set(), unattributed: { red: 0, yellow: 0 } },
    })

    const html = await render()
    const note = 'Niet van elke wedstrijd van dit seizoen kennen we de kaarten.'

    expect(cardText(html, 'kaarten')).toContain(note)
    expect(cardText(html, 'speeltijd-per-speler')).toContain(note)
    expect(html).toContain('Sc_Heerenveen_in_het_seizoen_2026/27_(mannen)')
  })

  it('credits no page of Wikipedia when every card comes from a record (#2834)', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue({
      ...figuresData,
      unrecorded: { carded: new Set(), fromRecordsOnly: true, unattributed: { red: 0, yellow: 0 } },
    })

    expect(await render()).not.toContain('Sc_Heerenveen_in_het_seizoen_2026/27_(mannen)')
  })

  it('has no figure of nought cards in a choice of which we know none (#2730)', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue({
      ...onlyCardFigures,
      players: [],
      unrecorded: { carded: new Set(), unattributed: { red: 0, yellow: 0 } },
    })

    expect(figuresOf(await render()).join()).not.toContain('kaarten')
  })

  it('does not say that nobody got a card when the choice has none that we know (#2730)', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue({
      ...onlyCardFigures,
      players: [],
      unrecorded: { carded: new Set(), unattributed: { red: 0, yellow: 0 } },
    })

    expect(cardText(await render(), 'kaarten')).toContain('We kennen geen kaarten van onze spelers.')
  })

  it('has only the link to Doelpunten for a season without a record when no season has line-ups', async () => {
    vi.mocked(getSeasonRecordFigures).mockResolvedValue(noRecords)
    vi.mocked(getRecordSeasons).mockResolvedValue([])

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
    expect(getSeasonRecordFigures).not.toHaveBeenCalled()
  })

  it('names the theme and the current season in the title, with its own address as the canonical one', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Speeltijd 2026/27')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/speeltijd')
    expect(metadata.description).toContain('minuten')
    expect(metadata.description).not.toContain('assists')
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

  it('shows the error page when the figures of the records cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getSeasonRecordFigures).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the match records'))
  })
})

describe('the bar "Op deze pagina:"', () => {
  it('has a link to each card of the page, in its order', async () => {
    expect(
      expectShortcuts(await Shortcuts({ searchParams: Promise.resolve({}) }), await render()),
    ).toBeGreaterThanOrEqual(5)
  })
})
